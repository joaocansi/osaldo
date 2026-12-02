import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import {
  createSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../lib/session-token';
import { getDb } from '../server/db';
import { DomainError } from '../server/errors';
import { PluggyProviderAdapter } from '../server/providers/pluggy/pluggy.adapter';
import { getProviderRegistry } from '../server/providers/registry';
import { getFinanceService } from '../server/services/finance.service';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verda-next-test-'));

describe('Verda Finanças Next.js — Regras de Negócio Serverless', () => {
  before(() => {
    process.env.DATABASE_URL = `file:${path.join(tmpDir, 'test.sqlite')}`;
    process.env.PLUGGY_CLIENT_ID = '';
    process.env.PLUGGY_CLIENT_SECRET = '';
  });

  after(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('registra provedores de forma generalizada', () => {
    const providers = getProviderRegistry().listInfo();
    const pluggy = providers.find((p) => p.key === 'pluggy');
    assert.ok(pluggy, 'Provedor pluggy deve estar registrado');
    assert.equal(pluggy.capabilities.supportsConnectWidget, true);
  });

  it('permite contas e cartões locais com atualização e reversão de saldos', async () => {
    const finance = await getFinanceService();
    const acc = await finance.createLocalAccount({
      name: 'Carteira Next',
      kind: 'CASH',
      initialBalance: 1000,
    });
    assert.equal(acc.canAddManualTransactions, true);

    const tx = await finance.createLocalTransaction({
      targetType: 'ACCOUNT',
      targetId: acc.id,
      date: '2026-12-02',
      description: 'Feira',
      amount: 200,
      direction: 'EXPENSE',
      category: 'Alimentação',
    });

    const accAfter = await finance.getAccountById(acc.id);
    assert.equal(accAfter.balance, 800);

    await finance.deleteLocalTransaction(tx.id);
    const accReverted = await finance.getAccountById(acc.id);
    assert.equal(accReverted.balance, 1000);

    const card = await finance.createLocalCard({
      name: 'Cartão Local Next',
      brand: 'MASTERCARD',
      creditLimit: 2500,
    });
    await finance.createLocalTransaction({
      targetType: 'CARD',
      targetId: card.id,
      date: '2026-12-02',
      description: 'Farmácia',
      amount: 400,
      direction: 'EXPENSE',
      category: 'Saúde',
    });
    const cardAfter = await finance.getCardById(card.id);
    assert.equal(cardAfter.currentBalance, 400);
    assert.equal(cardAfter.availableLimit, 2100);
  });

  it('BLOQUEIA (403) transações manuais em cartões e contas de provedores externos', async () => {
    const db = await getDb();
    const finance = await getFinanceService();
    const now = new Date().toISOString();
    const connId = crypto.randomUUID();
    const cardId = crypto.randomUUID();
    const accountId = crypto.randomUUID();

    await db.execute({
      sql: `INSERT INTO provider_connections (
              id, provider, external_connection_id, institution_name,
              status, created_at, updated_at
            ) VALUES (?, 'pluggy', 'item-next-1', 'Banco Next', 'CONNECTED', ?, ?)`,
      args: [connId, now, now],
    });

    await db.execute({
      sql: `INSERT INTO credit_cards (
              id, source_type, provider, connection_id, external_id,
              institution_name, name, brand, currency_code, credit_limit,
              available_limit, current_balance, status, created_at, updated_at
            ) VALUES (?, 'PROVIDER', 'pluggy', ?, 'ext-c-1', 'Banco Next', 'Visa Pluggy', 'VISA', 'BRL', 5000, 4500, 500, 'ACTIVE', ?, ?)`,
      args: [cardId, connId, now, now],
    });

    await db.execute({
      sql: `INSERT INTO accounts (
              id, source_type, provider, connection_id, external_id,
              institution_name, name, kind, currency_code, balance, created_at, updated_at
            ) VALUES (?, 'PROVIDER', 'pluggy', ?, 'ext-a-1', 'Banco Next', 'Conta Pluggy', 'CHECKING', 'BRL', 3000, ?, ?)`,
      args: [accountId, connId, now, now],
    });

    await assert.rejects(
      () =>
        finance.createLocalTransaction({
          targetType: 'CARD',
          targetId: cardId,
          date: '2026-12-02',
          description: 'Proibido no cartão Pluggy',
          amount: 100,
          direction: 'EXPENSE',
          category: 'Outros',
        }),
      (err: unknown) =>
        err instanceof DomainError &&
        err.statusCode === 403 &&
        err.code === 'MANUAL_TRANSACTION_NOT_ALLOWED_ON_PROVIDER_CARD'
    );

    await assert.rejects(
      () =>
        finance.createLocalTransaction({
          targetType: 'ACCOUNT',
          targetId: accountId,
          date: '2026-12-02',
          description: 'Proibido na conta Pluggy',
          amount: 100,
          direction: 'EXPENSE',
          category: 'Outros',
        }),
      (err: unknown) =>
        err instanceof DomainError &&
        err.statusCode === 403 &&
        err.code === 'MANUAL_TRANSACTION_NOT_ALLOWED_ON_PROVIDER_ACCOUNT'
    );
  });

  it('valida senha e tokens de sessão HttpOnly assinados (Edge-compatible)', async () => {
    const secret = 'test-signing-secret-123';
    assert.equal(await verifyPassword('minha-senha', 'minha-senha'), true);
    assert.equal(await verifyPassword('errada', 'minha-senha'), false);

    const token = await createSessionToken(secret, 3600);
    assert.equal(await verifySessionToken(token, secret), true);
    assert.equal(await verifySessionToken(`${token}x`, secret), false);
    assert.equal(await verifySessionToken(token, 'outro-secret'), false);

    const expired = await createSessionToken(secret, -10);
    assert.equal(await verifySessionToken(expired, secret), false);
  });

  it('valida assinatura HMAC (X-Pluggy-Signature) e segredo compartilhado nos webhooks', () => {
    const adapter = new PluggyProviderAdapter();
    const webhookSecret = 'whsec_test_secret_999';
    process.env.PLUGGY_WEBHOOK_SECRET = webhookSecret;

    const rawBody = JSON.stringify({ event: 'item/updated', itemId: 'item-123' });
    const ts = '1796230000';
    const validHmac = crypto
      .createHmac('sha256', webhookSecret)
      .update(`${ts}.${rawBody}`)
      .digest('hex');

    // Assinatura HMAC válida
    assert.equal(
      adapter.verifyWebhook({
        rawBody,
        headers: new Headers({ 'x-pluggy-signature': `t=${ts},v1=${validHmac}` }),
        url: new URL('https://app.vercel.app/api/webhooks/pluggy'),
      }),
      true
    );

    // Assinatura adulterada -> rejeita
    assert.equal(
      adapter.verifyWebhook({
        rawBody,
        headers: new Headers({ 'x-pluggy-signature': `t=${ts},v1=${'0'.repeat(64)}` }),
        url: new URL('https://app.vercel.app/api/webhooks/pluggy'),
      }),
      false
    );

    // Segredo via query param (?secret=...) -> aceita
    assert.equal(
      adapter.verifyWebhook({
        rawBody,
        headers: new Headers(),
        url: new URL(`https://app.vercel.app/api/webhooks/pluggy?secret=${webhookSecret}`),
      }),
      true
    );

    // Sem header nem secret -> rejeita
    assert.equal(
      adapter.verifyWebhook({
        rawBody,
        headers: new Headers(),
        url: new URL('https://app.vercel.app/api/webhooks/pluggy'),
      }),
      false
    );

    delete process.env.PLUGGY_WEBHOOK_SECRET;
  });
});
