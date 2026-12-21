import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  InMemoryDatabaseAdapter,
  SaldoStore,
  SyncCipher,
  SyncSnapshotStore,
  computeBudgetStatuses,
  computeCardInvoiceSummary,
  computeCashAccountBalanceCents,
  computeCashAccountOverview,
  computeCashFlowProjection,
  computeRunningLedger,
  computeSpendingConcentration,
  expandTransactionsThroughMonth,
  expandTransactionsWithRecurrences,
  formatBRL,
  formatCentsDigitsInput,
  parseBRLToCents,
  resolveCardInvoiceDueDate,
  type CryptoAdapter,
} from '../src/index';

const nodeTestCrypto: CryptoAdapter = {
  randomBytes: (len) => new Uint8Array(randomBytes(len)),
  async deriveArgon2id({ password, salt, hashLength }) {
    return new Uint8Array(scryptSync(password, salt, hashLength));
  },
  async encryptAes256Gcm({ key, nonce, plaintext }) {
    const cipher = createCipheriv('aes-256-gcm', key, nonce);
    const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    return { ciphertext: new Uint8Array(ciphertext), mac: new Uint8Array(cipher.getAuthTag()) };
  },
  async decryptAes256Gcm({ key, nonce, ciphertext, mac }) {
    const decipher = createDecipheriv('aes-256-gcm', key, nonce);
    decipher.setAuthTag(mac);
    return new Uint8Array(Buffer.concat([decipher.update(ciphertext), decipher.final()]));
  },
};

describe('@saldo/core — money & formatting', () => {
  it('formats large and negative BRL values with exact pt-BR grouping', () => {
    expect(formatBRL(155555510)).toBe('R$ 1.555.555,10');
    expect(formatBRL(-1232333)).toBe('-R$ 12.323,33');
    expect(parseBRLToCents('1.555.555,10')).toBe(155555510);
  });

  it('masks numeric digits live as Brazilian currency and strips non-digits', () => {
    expect(formatCentsDigitsInput('111111')).toEqual({ display: '1.111,11', cents: 111111 });
    expect(formatCentsDigitsInput('abc12!@#34')).toEqual({ display: '12,34', cents: 1234 });
    expect(formatCentsDigitsInput('5')).toEqual({ display: '0,05', cents: 5 });
    expect(formatCentsDigitsInput('xyz')).toEqual({ display: '', cents: 0 });
  });
});

describe('@saldo/core — true infinite monthly recurrences', () => {
  it('stores 1 rule + 1 row, projects infinitely to any future year, and supports materialization + stop', async () => {
    const db = new InMemoryDatabaseAdapter();
    const store = new SaldoStore(db, 'dev-a');
    const acc = await store.finance.saveAccount({ name: 'Itaú', kind: 'account', openingBalanceCents: 500000 });

    await store.finance.createTransactions({
      name: 'Aluguel',
      category: 'Moradia',
      amountCents: 250000,
      date: '2026-12-10',
      type: 'expense',
      accountId: acc.id,
      mode: 'recurring',
    });

    await store.hydrate();
    const snap = store.getSnapshot();
    // Only 1 materialized row + 1 recurrence rule — never bloated static copies!
    expect(snap.transactions).toHaveLength(1);
    expect(snap.recurrences).toHaveLength(1);

    // Projects seamlessly 5 years in the future (2031-08)
    const future2031 = expandTransactionsWithRecurrences({
      transactions: snap.transactions,
      recurrences: snap.recurrences,
      startMonthKey: '2031-08',
      months: 1,
    });
    const projectedAug = future2031.find((t) => t.dueDate.startsWith('2031-08'));
    expect(projectedAug?.projected).toBe(true);
    expect(projectedAug?.amountCents).toBe(250000);

    // Paying that projected month materializes it without duplicating
    await store.finance.toggleTransactionPaid(projectedAug!);
    await store.hydrate();
    expect(store.getSnapshot().transactions).toHaveLength(2);

    // Stopping recurrence from 2027-03 onward hides 2027-03+ while keeping 2027-02
    const feb2027 = expandTransactionsWithRecurrences({
      transactions: store.getSnapshot().transactions,
      recurrences: store.getSnapshot().recurrences,
      startMonthKey: '2027-03',
      months: 1,
    }).find((t) => t.dueDate.startsWith('2027-03'))!;
    await store.finance.deleteTransaction(feb2027, 'thisAndFuture');
    await store.hydrate();

    const afterStopMar = expandTransactionsWithRecurrences({
      transactions: store.getSnapshot().transactions,
      recurrences: store.getSnapshot().recurrences,
      startMonthKey: '2027-03',
      months: 1,
    }).filter((t) => t.dueDate.startsWith('2027-03'));
    expect(afterStopMar).toHaveLength(0);
  });

  it('accumulates projected cash balances and unpaid card invoices accurately when stepping forward across months', async () => {
    const db = new InMemoryDatabaseAdapter();
    const store = new SaldoStore(db, 'dev-a');
    const cashAcc = await store.finance.saveAccount({ name: 'Itaú', kind: 'account', openingBalanceCents: 100002 });
    const card = await store.finance.saveAccount({
      name: 'Itaú Black',
      kind: 'card',
      creditLimitCents: 500000,
      closingDay: 4,
      dueDay: 10,
    });

    // Monthly R$ 2.000 card expense starting in March 2027 (due April 2027 -> repeats May, June...)
    await store.finance.createTransactions({
      name: 'Assinatura',
      category: 'Alimentação',
      amountCents: 200000,
      date: '2027-03-20',
      type: 'expense',
      accountId: card.id,
      status: 'pending',
      mode: 'recurring',
    });

    // Monthly R$ 500 cash income starting Jan 2027
    await store.finance.createTransactions({
      name: 'Renda Extra',
      category: 'Salário',
      amountCents: 50000,
      date: '2027-01-05',
      type: 'income',
      accountId: cashAcc.id,
      status: 'planned',
      mode: 'recurring',
    });

    await store.hydrate();
    const snap = store.getSnapshot();

    // Stepping to April 2027 (4 months of +500 income = +2000; 1 open card invoice = -2000)
    const expApr = expandTransactionsThroughMonth({
      transactions: snap.transactions,
      recurrences: snap.recurrences,
      throughMonthKey: '2027-04',
    });
    const ovApr = computeCashAccountOverview(cashAcc, expApr, '2027-04', '2026-12');
    const cardApr = computeCardInvoiceSummary(card, expApr, '2027-04');
    expect(ovApr.projectedBalanceCents).toBe(300002); // 1000.02 + 4*500
    expect(cardApr.cumulativeUnpaidThroughPeriodCents).toBe(200000);
    const freeApr = ovApr.projectedBalanceCents - cardApr.cumulativeUnpaidThroughPeriodCents;
    expect(freeApr).toBe(100002);

    // Stepping to May 2027 (5 months of +500 = +2500; 2 cumulative open card invoices = -4000)
    const expMay = expandTransactionsThroughMonth({
      transactions: snap.transactions,
      recurrences: snap.recurrences,
      throughMonthKey: '2027-05',
    });
    const ovMay = computeCashAccountOverview(cashAcc, expMay, '2027-05', '2026-12');
    const cardMay = computeCardInvoiceSummary(card, expMay, '2027-05');
    expect(ovMay.projectedBalanceCents).toBe(350002); // 1000.02 + 5*500
    expect(cardMay.cumulativeUnpaidThroughPeriodCents).toBe(400000);
    const freeMay = ovMay.projectedBalanceCents - cardMay.cumulativeUnpaidThroughPeriodCents;
    expect(freeMay).toBe(-49998);

    // Projection from April for May MUST match navigating directly to May!
    const expRange = expandTransactionsThroughMonth({
      transactions: snap.transactions,
      recurrences: snap.recurrences,
      throughMonthKey: '2027-06',
    });
    const projFromApr = computeCashFlowProjection({
      transactions: expRange,
      startMonthKey: '2027-04',
      months: 3,
      projectedMonth0BalanceCents: freeApr,
    });
    expect(projFromApr[1]!.endBalanceCents).toBe(freeMay);
  });
});

describe('@saldo/core — accounts, cards, invoices & installments', () => {
  it('computes cash balances, transfers, card invoice cycles, and invoice payments', async () => {
    const db = new InMemoryDatabaseAdapter();
    const store = new SaldoStore(db, 'dev-a');

    const wallet = await store.finance.saveAccount({
      name: 'Carteira',
      kind: 'carteira',
      openingBalanceCents: 100000,
    });
    const bank = await store.finance.saveAccount({
      name: 'Itaú',
      kind: 'conta corrente',
      openingBalanceCents: 50000,
    });
    const card = await store.finance.saveAccount({
      name: 'Itaú Black',
      kind: 'cartao',
      creditLimitCents: 500000,
      closingDay: 4,
      dueDay: 10,
      lastFourDigits: '1234',
    });

    await store.finance.createTransactions({
      name: 'Transferência reserva',
      category: 'Outros',
      amountCents: 20000,
      date: '2026-12-02',
      type: 'transfer',
      accountId: wallet.id,
      targetAccountId: bank.id,
    });

    // Purchase on Dec 5 (after closingDay 4) -> rolls to Jan 2027 invoice (due 2027-01-10)
    expect(resolveCardInvoiceDueDate('2026-12-05', 4, 10)).toBe('2027-01-10');

    await store.finance.createTransactions({
      name: 'Notebook',
      category: 'Compras',
      amountCents: 100000,
      date: '2026-12-05',
      type: 'expense',
      accountId: card.id,
      mode: 'installment',
      installmentCount: 3,
    });

    await store.hydrate();
    const snap = store.getSnapshot();

    expect(computeCashAccountBalanceCents(wallet, snap.transactions)).toBe(80000);
    expect(computeCashAccountBalanceCents(bank, snap.transactions)).toBe(70000);

    const janInvoice = computeCardInvoiceSummary(card, snap.transactions, '2027-01');
    expect(janInvoice.totalChargesCents).toBe(100000);
    expect(janInvoice.remainingCents).toBe(100000);
    expect(janInvoice.availableLimitCents).toBe(200000); // 5000 - 3x1000

    // Paying 1000 from bank (700 balance) requires negative balance confirmation
    await expect(
      store.finance.payCardInvoice({
        cardId: card.id,
        sourceAccountId: bank.id,
        amountCents: 100000,
        paymentDate: '2027-01-10',
        invoiceDueDate: '2027-01-10',
      }),
    ).rejects.toThrow('NEGATIVE_BALANCE_CONFIRMATION_REQUIRED');

    await store.finance.payCardInvoice({
      cardId: card.id,
      sourceAccountId: bank.id,
      amountCents: 100000,
      paymentDate: '2027-01-10',
      invoiceDueDate: '2027-01-10',
      negativeBalanceConfirmed: true,
    });

    await store.hydrate();
    const afterPay = store.getSnapshot();
    const paidJan = computeCardInvoiceSummary(card, afterPay.transactions, '2027-01');
    expect(paidJan.remainingCents).toBe(0);
    expect(paidJan.invoiceStatus).toBe('paid');
    expect(paidJan.payments).toHaveLength(1);
    expect(computeCashAccountBalanceCents(bank, afterPay.transactions)).toBe(-30000);

    // Partial payment on Feb 2027 invoice (even when paid early in Dec 2026!) keeps status 'partial' & shows payment
    const febBefore = computeCardInvoiceSummary(card, afterPay.transactions, '2027-02');
    expect(febBefore.invoiceStatus).toBe('open');
    await store.finance.payCardInvoice({
      cardId: card.id,
      sourceAccountId: wallet.id,
      amountCents: 40000,
      paymentDate: '2026-12-21',
      invoiceDueDate: '2027-02-10',
    });
    await store.hydrate();
    const febAfterPartial = computeCardInvoiceSummary(card, store.getSnapshot().transactions, '2027-02');
    expect(febAfterPartial.invoiceStatus).toBe('partial');
    expect(febAfterPartial.paidCents).toBe(40000);
    expect(febAfterPartial.remainingCents).toBe(60000);
    expect(febAfterPartial.payments).toHaveLength(1);
    expect(febAfterPartial.payments[0]?.date).toBe('2026-12-21');
  });

  it('removes future/unpaid transactions and recurrences when deleting an account/card while preserving past and paid current-month history', async () => {
    const db = new InMemoryDatabaseAdapter();
    const store = new SaldoStore(db, 'dev-a');
    const card = await store.finance.saveAccount({
      name: 'Cartão Antigo',
      kind: 'card',
      creditLimitCents: 300000,
      closingDay: 25,
      dueDay: 28,
    });

    // Past month transaction (2026-11) -> MUST be preserved
    await store.finance.createTransactions({
      name: 'Jantar Nov',
      category: 'Alimentação',
      amountCents: 15000,
      date: '2026-11-10',
      dueDate: '2026-11-28',
      type: 'expense',
      accountId: card.id,
      status: 'paid',
    });

    // Current month PAID transaction (2026-12) -> MUST be preserved
    await store.finance.createTransactions({
      name: 'Mercado Dez Pago',
      category: 'Alimentação',
      amountCents: 32000,
      date: '2026-12-05',
      dueDate: '2026-12-28',
      type: 'expense',
      accountId: card.id,
      status: 'paid',
    });

    // Current month PENDING transaction (2026-12) -> MUST be removed
    await store.finance.createTransactions({
      name: 'Conta Pendente Dez',
      category: 'Outros',
      amountCents: 10000,
      date: '2026-12-18',
      dueDate: '2026-12-28',
      type: 'expense',
      accountId: card.id,
      status: 'pending',
    });

    // Future installment + recurring rule (2027-01+) -> MUST be removed
    await store.finance.createTransactions({
      name: 'Assinatura Mensal',
      category: 'Assinaturas',
      amountCents: 5000,
      date: '2027-01-10',
      dueDate: '2027-01-28',
      type: 'expense',
      accountId: card.id,
      status: 'planned',
      mode: 'recurring',
    });

    await store.finance.deleteAccount(card.id, '2026-12');
    await store.hydrate();

    const snap = store.getSnapshot();
    expect(snap.accounts).toHaveLength(0);
    expect(snap.recurrences).toHaveLength(0);
    expect(snap.transactions.map((t) => t.name).sort()).toEqual([
      'Jantar Nov',
      'Mercado Dez Pago',
    ]);

    // No projected recurrences leak into future months
    const expandedFuture = expandTransactionsThroughMonth({
      transactions: snap.transactions,
      recurrences: snap.recurrences,
      throughMonthKey: '2027-06',
    });
    expect(expandedFuture.filter((t) => t.dueDate.startsWith('2027'))).toHaveLength(0);
  });

  it('supports scope-aware deletion, budgets, concentration, and running ledger', async () => {
    const db = new InMemoryDatabaseAdapter();
    const store = new SaldoStore(db, 'dev-a');
    const wallet = await store.finance.saveAccount({
      name: 'Carteira',
      kind: 'cash',
      openingBalanceCents: 100000,
    });

    const created = await store.finance.createTransactions({
      name: 'Academia',
      category: 'Saúde',
      amountCents: 15000,
      date: '2026-12-05',
      type: 'expense',
      accountId: wallet.id,
      mode: 'installment',
      installmentCount: 4,
    });

    // Delete installment 2 and future (2, 3, 4) -> only installment 1 remains
    await store.finance.deleteTransaction(created[1]!.id, 'thisAndFuture');
    await store.finance.saveBudget({ category: 'Saúde', limitCents: 16000 });
    await store.hydrate();

    const snap = store.getSnapshot();
    expect(snap.transactions).toHaveLength(1);

    const budgets = computeBudgetStatuses(snap.budgets, snap.transactions, '2026-12');
    expect(budgets[0]!.usagePercent).toBe(94);
    expect(budgets[0]!.status).toBe('warning');

    const conc = computeSpendingConcentration(snap.transactions);
    expect(conc.buckets[0].count).toBe(1);
    expect(conc.buckets[0].percent).toBe(100);

    const ledger = computeRunningLedger({
      transactions: snap.transactions,
      openingBaseCents: 100000,
    });
    expect(ledger[0]!.runningBalanceCents).toBe(85000);

    const proj = computeCashFlowProjection({
      transactions: snap.transactions,
      startMonthKey: '2026-12',
      months: 4,
      projectedMonth0BalanceCents: 85000,
    });
    expect(proj).toHaveLength(4);
    expect(proj[0]!.endBalanceCents).toBe(85000);
  });
});

describe('@saldo/core — E2EE sync cipher & CRDT snapshot merge', () => {
  it('encrypts/decrypts Envelope v1 and merges snapshots with tombstones across devices', async () => {
    const cipher = new SyncCipher(nodeTestCrypto);
    const material = await cipher.deriveNew('minha-senha-super-segura-2026');
    const payload = new TextEncoder().encode(JSON.stringify({ hello: 'saldo' }));
    const encrypted = await cipher.encrypt(payload, material);
    const derived = await cipher.deriveFromEnvelope('minha-senha-super-segura-2026', encrypted);
    const decrypted = await cipher.decrypt(encrypted, derived);
    expect(new TextDecoder().decode(decrypted)).toBe('{"hello":"saldo"}');

    // Sync between Desktop Classic (dbA) and Mobile Modern (dbB)
    const dbA = new InMemoryDatabaseAdapter();
    const dbB = new InMemoryDatabaseAdapter();
    const storeA = new SaldoStore(dbA, 'desktop-classic');
    const storeB = new SaldoStore(dbB, 'mobile-modern');

    const acc = await storeA.finance.saveAccount({ name: 'Nubank', kind: 'digital', openingBalanceCents: 50000 });
    const snapA = await new SyncSnapshotStore(dbA).exportSnapshot();
    const mergeRes = await new SyncSnapshotStore(dbB).merge(snapA);
    expect(mergeRes.changed).toBe(true);

    await storeB.hydrate();
    expect(storeB.getSnapshot().accounts.map((a) => a.name)).toEqual(['Nubank']);

    // Delete on Mobile Modern -> tombstone propagates back to Desktop Classic
    await storeB.finance.deleteAccount(acc.id);
    const snapB = await new SyncSnapshotStore(dbB).exportSnapshot();
    await new SyncSnapshotStore(dbA).merge(snapB);
    expect(await dbA.listTombstones()).toHaveLength(1);
  });
});
