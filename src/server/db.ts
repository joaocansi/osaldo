import fs from 'node:fs';
import path from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { getServerEnv } from './env';

const globalForDb = globalThis as unknown as {
  __verdaLibsqlClient?: Client;
  __verdaLibsqlReady?: Promise<void>;
  __verdaLibsqlUrl?: string;
};

const SCHEMA_STATEMENTS = [
  'PRAGMA foreign_keys = ON;',
  `CREATE TABLE IF NOT EXISTS provider_connections (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    external_connection_id TEXT NOT NULL,
    institution_name TEXT NOT NULL,
    institution_logo_url TEXT,
    status TEXT NOT NULL,
    raw_status TEXT,
    error_message TEXT,
    last_synced_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(provider, external_connection_id)
  );`,
  `CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    source_type TEXT NOT NULL CHECK(source_type IN ('LOCAL', 'PROVIDER')),
    provider TEXT,
    connection_id TEXT REFERENCES provider_connections(id) ON DELETE CASCADE,
    external_id TEXT,
    institution_name TEXT NOT NULL,
    name TEXT NOT NULL,
    kind TEXT NOT NULL,
    currency_code TEXT NOT NULL DEFAULT 'BRL',
    balance REAL NOT NULL DEFAULT 0,
    masked_number TEXT,
    color TEXT,
    last_synced_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(provider, external_id)
  );`,
  `CREATE TABLE IF NOT EXISTS credit_cards (
    id TEXT PRIMARY KEY,
    source_type TEXT NOT NULL CHECK(source_type IN ('LOCAL', 'PROVIDER')),
    provider TEXT,
    connection_id TEXT REFERENCES provider_connections(id) ON DELETE CASCADE,
    external_id TEXT,
    institution_name TEXT NOT NULL,
    name TEXT NOT NULL,
    brand TEXT NOT NULL,
    level TEXT,
    last_four_digits TEXT,
    currency_code TEXT NOT NULL DEFAULT 'BRL',
    credit_limit REAL NOT NULL DEFAULT 0,
    available_limit REAL NOT NULL DEFAULT 0,
    current_balance REAL NOT NULL DEFAULT 0,
    closing_day INTEGER,
    due_day INTEGER,
    balance_close_date TEXT,
    balance_due_date TEXT,
    minimum_payment REAL,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    last_synced_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(provider, external_id)
  );`,
  `CREATE TABLE IF NOT EXISTS credit_card_bills (
    id TEXT PRIMARY KEY,
    card_id TEXT NOT NULL REFERENCES credit_cards(id) ON DELETE CASCADE,
    external_id TEXT,
    closing_date TEXT,
    due_date TEXT NOT NULL,
    total_amount REAL NOT NULL DEFAULT 0,
    minimum_payment_amount REAL,
    currency_code TEXT NOT NULL DEFAULT 'BRL',
    allows_installments INTEGER NOT NULL DEFAULT 0,
    UNIQUE(card_id, external_id)
  );`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    source_type TEXT NOT NULL CHECK(source_type IN ('LOCAL', 'PROVIDER')),
    provider TEXT,
    external_id TEXT,
    target_type TEXT NOT NULL CHECK(target_type IN ('ACCOUNT', 'CARD')),
    target_id TEXT NOT NULL,
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    direction TEXT NOT NULL CHECK(direction IN ('INCOME', 'EXPENSE')),
    currency_code TEXT NOT NULL DEFAULT 'BRL',
    category TEXT NOT NULL DEFAULT 'Outros',
    status TEXT NOT NULL DEFAULT 'POSTED',
    payment_method TEXT,
    installment_number INTEGER,
    total_installments INTEGER,
    bill_id TEXT,
    notes TEXT,
    created_at TEXT NOT NULL,
    UNIQUE(provider, external_id)
  );`,
  'CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date DESC);',
  'CREATE INDEX IF NOT EXISTS idx_transactions_target ON transactions(target_type, target_id);',
  'CREATE INDEX IF NOT EXISTS idx_accounts_connection ON accounts(connection_id);',
  'CREATE INDEX IF NOT EXISTS idx_cards_connection ON credit_cards(connection_id);',
];

function ensureLocalSqliteDir(url: string): string {
  if (!url.startsWith('file:')) return url;
  const rawPath = url.slice('file:'.length);
  if (!rawPath || rawPath === ':memory:') return url;
  const absolute = path.isAbsolute(rawPath) ? rawPath : path.resolve(process.cwd(), rawPath);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  return `file:${absolute}`;
}

export async function getDb(): Promise<Client> {
  const { databaseUrl, databaseAuthToken } = getServerEnv();
  const normalizedUrl = ensureLocalSqliteDir(databaseUrl);

  if (!globalForDb.__verdaLibsqlClient || globalForDb.__verdaLibsqlUrl !== normalizedUrl) {
    globalForDb.__verdaLibsqlUrl = normalizedUrl;
    globalForDb.__verdaLibsqlClient = createClient({
      url: normalizedUrl,
      authToken: databaseAuthToken,
    });
    globalForDb.__verdaLibsqlReady = (async () => {
      const client = globalForDb.__verdaLibsqlClient!;
      for (const sql of SCHEMA_STATEMENTS) {
        await client.execute(sql);
      }
    })();
  }

  await globalForDb.__verdaLibsqlReady;
  return globalForDb.__verdaLibsqlClient;
}
