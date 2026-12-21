import { useState } from 'react';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  formatBRL,
  type CardInvoiceSummary,
  type FinanceAccount,
  type FinanceTransaction,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import {
  useAnalytics,
  useBudgets,
  useCashAccounts,
  useCreditCards,
  useFixedAndInstallments,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ALLOWS_UI_SWITCH } from '../../../uiVariant';
import { ClassicMonthStepper } from '../ui/ClassicMonthStepper';
import { LedgerButton } from '../ui/LedgerButton';
import { LedgerTextField } from '../ui/LedgerTextField';

/** `Contas` spreadsheet tab in Ledger Classic Desktop. */
export function ClassicAccountsTab({
  p,
  onNewAccount,
  onTransfer,
  onOpenAccount,
  onEditAccount,
}: {
  p: ClassicPalette;
  onNewAccount: () => void;
  onTransfer: () => void;
  onOpenAccount: (acc: FinanceAccount) => void;
  onEditAccount: (acc: FinanceAccount) => void;
}) {
  const { month, setMonth } = useSaldo();
  const { overviews, filteredOverviews, filterKind, setFilterKind } = useCashAccounts();

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        <LedgerButton p={p} label="+ Nova conta" primary onClick={onNewAccount} />
        <LedgerButton p={p} label="⇄ Transferir" disabled={overviews.length < 2} onClick={onTransfer} />
        <LedgerButton p={p} label={`Todas (${overviews.length})`} primary={filterKind === 'all'} onClick={() => setFilterKind('all')} />
        {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, lbl]) => (
          <LedgerButton key={k} p={p} label={lbl} primary={filterKind === k} onClick={() => setFilterKind(k)} />
        ))}
        <div style={{ marginLeft: 'auto' }}>
          <ClassicMonthStepper p={p} month={month} onChange={setMonth} />
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', background: p.bg }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CONTA</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CATEGORIA</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>SALDO ATUAL</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>ENTRADAS</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>SAÍDAS</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>PROJETADO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {filteredOverviews.map((o, i) => (
              <tr
                key={o.account.id}
                onClick={() => onOpenAccount(o.account)}
                style={{ background: i % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}`, cursor: 'pointer' }}
              >
                <td style={{ padding: '8px 10px', fontWeight: 700, color: p.ink }}>{o.account.name}</td>
                <td style={{ padding: '8px 10px', color: p.muted }}>{accountKindLabel(o.account.kind)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: o.currentBalanceCents < 0 ? p.red : p.ink }}>{formatBRL(o.currentBalanceCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.green }}>+{formatBRL(o.monthIncomeCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.red }}>-{formatBRL(o.monthExpenseCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.blue, fontWeight: 600 }}>{formatBRL(o.projectedBalanceCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    <LedgerButton p={p} label="Extrato" height={24} onClick={() => onOpenAccount(o.account)} />
                    <LedgerButton p={p} label="Editar" height={24} onClick={() => onEditAccount(o.account)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** `Cartões` spreadsheet tab in Ledger Classic Desktop. */
export function ClassicCardsTab({
  p,
  onNewCard,
  onOpenAccount,
  onEditCard,
  onPayCard,
}: {
  p: ClassicPalette;
  onNewCard: () => void;
  onOpenAccount: (card: FinanceAccount) => void;
  onEditCard: (card: FinanceAccount) => void;
  onPayCard: (summary: CardInvoiceSummary) => void;
}) {
  const { month, setMonth } = useSaldo();
  const { summaries, totals } = useCreditCards();

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
        <LedgerButton p={p} label="+ Novo cartão" primary onClick={onNewCard} />
        <span style={{ fontSize: 12.5, fontWeight: 600, color: p.ink, fontVariantNumeric: 'tabular-nums' }}>
          Faturas abertas: {formatBRL(totals.totalOpenInvoicesCents)} · Disponível: {formatBRL(totals.totalAvailableCents)} · Uso: {Math.round(totals.usageRatio * 100)}%
        </span>
        <div style={{ marginLeft: 'auto' }}>
          <ClassicMonthStepper p={p} month={month} onChange={setMonth} />
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', background: p.bg }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CARTÃO</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CICLO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>LIMITE</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>FATURA MÊS</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>DISPONÍVEL</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>USO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((s, i) => (
              <tr
                key={s.card.id}
                onClick={() => onOpenAccount(s.card)}
                style={{ background: i % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}`, cursor: 'pointer' }}
              >
                <td style={{ padding: '8px 10px', fontWeight: 700, color: p.ink }}>
                  {s.card.name}{s.card.lastFourDigits ? ` ••${s.card.lastFourDigits}` : ''}
                </td>
                <td style={{ padding: '8px 10px', color: p.muted }}>Fecha {s.card.closingDay} · Vence {s.card.dueDay}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.ink }}>{formatBRL(s.card.creditLimitCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.red, fontWeight: 700 }}>{formatBRL(s.remainingCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.green, fontWeight: 600 }}>{formatBRL(s.availableLimitCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.blue, fontWeight: 700 }}>{Math.round(s.usageRatio * 100)}%</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    <LedgerButton p={p} label="Fatura" height={24} onClick={() => onOpenAccount(s.card)} />
                    {s.remainingCents > 0 && (
                      <LedgerButton p={p} label="Pagar" height={24} primary onClick={() => onPayCard(s)} />
                    )}
                    <LedgerButton p={p} label="Editar" height={24} onClick={() => onEditCard(s.card)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** `Fixos & Agenda`, `Orçamento`, `Análises`, `Consultas`, and `Configurações` tabs. */
export function ClassicFixedTab({
  p,
  onNewTx,
  onEditTx,
  onDeleteTx,
}: {
  p: ClassicPalette;
  onNewTx: () => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { month, setMonth } = useSaldo();
  const fixed = useFixedAndInstallments();
  const { togglePaid } = useLedgerRegister();
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 6 }}>
        <LedgerButton p={p} label="+ Novo fixo" primary onClick={onNewTx} />
        <LedgerButton p={p} label={`Todos (${fixed.allFixed.length})`} primary={fixed.filterKind === 'all'} onClick={() => fixed.setFilterKind('all')} />
        <LedgerButton p={p} label="Recorrentes" primary={fixed.filterKind === 'recurring'} onClick={() => fixed.setFilterKind('recurring')} />
        <LedgerButton p={p} label="Parcelados" primary={fixed.filterKind === 'installment'} onClick={() => fixed.setFilterKind('installment')} />
        <span style={{ marginLeft: 8, fontSize: 12.5, fontWeight: 700, color: p.ink }}>Comprometido: {formatBRL(fixed.totalCommittedCents)}</span>
        <div style={{ marginLeft: 'auto' }}><ClassicMonthStepper p={p} month={month} onChange={setMonth} /></div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', background: p.bg }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>VENC.</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>STATUS</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>DESCRIÇÃO</th>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>TIPO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>VALOR</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {fixed.items.map((tx, i) => (
              <tr key={tx.id} style={{ background: i % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}` }}>
                <td style={{ padding: '8px 10px', color: p.muted }}>Dia {tx.dueDate.slice(8, 10)}</td>
                <td style={{ padding: '8px 10px', fontWeight: 700, color: tx.status === 'paid' ? p.green : p.amber }}>
                  {tx.status === 'paid' ? 'PAGO' : tx.projected ? 'PREV' : 'PEND'}
                </td>
                <td style={{ padding: '8px 10px', fontWeight: 600, color: p.ink }}>{tx.name}</td>
                <td style={{ padding: '8px 10px', color: p.muted }}>{tx.installmentCount > 1 ? `Parcela ${tx.installmentNumber}/${tx.installmentCount}` : 'Recorrente (contínua)'}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.red, fontWeight: 700 }}>-{formatBRL(tx.amountCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    <LedgerButton p={p} label={tx.status === 'paid' ? 'Desmarcar' : 'Pagar'} height={24} onClick={() => void togglePaid(tx)} />
                    <LedgerButton p={p} label="Editar" height={24} onClick={() => onEditTx(tx)} />
                    <LedgerButton p={p} label="Excluir" height={24} danger onClick={() => onDeleteTx(tx)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClassicBudgetsTab({ p, onNewBudget }: { p: ClassicPalette; onNewBudget: () => void }) {
  const { month, setMonth } = useSaldo();
  const { statuses, deleteBudget } = useBudgets();
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: p.ink }}>ORÇAMENTO POR CATEGORIA ({statuses.length} METAS)</span>
        <LedgerButton p={p} label="+ Nova meta" primary onClick={onNewBudget} />
        <div style={{ marginLeft: 'auto' }}><ClassicMonthStepper p={p} month={month} onChange={setMonth} /></div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', background: p.bg }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
              <th style={{ padding: '7px 10px', textAlign: 'left' }}>CATEGORIA</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>LIMITE</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>GASTO NO MÊS</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>RESTANTE</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>% USO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>SITUAÇÃO</th>
              <th style={{ padding: '7px 10px', textAlign: 'right' }}>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            {statuses.map((s, i) => (
              <tr key={s.budget.id} style={{ background: i % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}` }}>
                <td style={{ padding: '8px 10px', fontWeight: 700, color: p.ink }}>{s.budget.category}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.ink }}>{formatBRL(s.budget.limitCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.ink }}>{formatBRL(s.spentCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: s.remainingCents < 0 ? p.red : p.green }}>{formatBRL(s.remainingCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: p.blue }}>{s.usagePercent}%</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: s.status === 'exceeded' ? p.red : s.status === 'warning' ? p.amber : p.green }}>
                  {s.status === 'exceeded' ? 'ESTOURADO' : s.status === 'warning' ? 'ATENÇÃO' : 'OK'}
                </td>
                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                  <LedgerButton p={p} label="Excluir" height={24} onClick={() => void deleteBudget(s.budget.id)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClassicAnalyticsTab({ p }: { p: ClassicPalette }) {
  const { concentration, expenseXRay } = useAnalytics(6);
  return (
    <div style={{ flex: 1, overflow: 'auto', padding: 14, background: p.bg, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ border: `1px solid ${p.border}`, borderRadius: 3 }}>
        <div style={{ padding: '7px 10px', background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 11, fontWeight: 700, color: p.muted }}>
          RAIO-X DE GASTOS (FIXO · PARCELADO · VARIÁVEL)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', padding: 12, gap: 12, fontVariantNumeric: 'tabular-nums' }}>
          <div><div style={{ fontSize: 11, color: p.muted }}>Fixos</div><div style={{ fontSize: 16, fontWeight: 700, color: p.ink }}>{formatBRL(expenseXRay.fixedCents)}</div></div>
          <div><div style={{ fontSize: 11, color: p.muted }}>Parcelados</div><div style={{ fontSize: 16, fontWeight: 700, color: p.blue }}>{formatBRL(expenseXRay.installmentCents)}</div></div>
          <div><div style={{ fontSize: 11, color: p.muted }}>Variáveis</div><div style={{ fontSize: 16, fontWeight: 700, color: p.ink }}>{formatBRL(expenseXRay.variableCents)}</div></div>
        </div>
      </div>
      <div style={{ border: `1px solid ${p.border}`, borderRadius: 3 }}>
        <div style={{ padding: '7px 10px', background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 11, fontWeight: 700, color: p.muted }}>
          CONCENTRAÇÃO DE GASTOS NO MÊS
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <tbody>
            {concentration.buckets.map((b) => (
              <tr key={b.label} style={{ borderBottom: `1px solid ${p.grid}` }}>
                <td style={{ padding: '8px 10px', color: p.ink }}>{b.label}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.muted }}>{b.count} lançamentos</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: p.ink }}>{formatBRL(b.totalCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: p.blue }}>{b.percent.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClassicConsultasTab({ p }: { p: ClassicPalette }) {
  const { totals } = useCashAccounts();
  const [query, setQuery] = useState('');
  const [log, setLog] = useState<Array<{ q: string; a: string }>>([]);

  const run = () => {
    const q = query.trim();
    if (!q) return;
    setLog((prev) => [
      {
        q,
        a: `Consulta local: Saldo disponível atual é ${formatBRL(totals.balanceCents)} (Entradas ${formatBRL(totals.monthIncomeCents)}, Saídas ${formatBRL(totals.monthExpenseCents)}). Configure sua chave de IA em Configurações para linguagem natural completa.`,
      },
      ...prev,
    ]);
    setQuery('');
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: p.bg }}>
      <div style={{ padding: '10px 14px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') run(); }}
          placeholder="Pergunte sobre seus dados ou digite um lançamento…"
          style={{ flex: 1, height: 30, padding: '0 10px', background: p.bg, color: p.ink, border: `1px solid ${p.border}`, borderRadius: 3, fontSize: 12.5, outline: 'none' }}
        />
        <LedgerButton p={p} label="Executar" primary onClick={run} />
        {log.length > 0 && <LedgerButton p={p} label="Limpar" onClick={() => setLog([])} />}
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {log.length === 0 ? (
          <div style={{ color: p.muted, fontSize: 13 }}>Consultas diretas sobre seus dados locais — sem chat visual.</div>
        ) : (
          log.map((item, i) => (
            <div key={i} style={{ padding: 12, border: `1px solid ${p.border}`, borderRadius: 3, background: p.rowOdd }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: p.blue }}>&gt; {item.q}</div>
              <div style={{ fontSize: 12.5, color: p.ink, marginTop: 4 }}>{item.a}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function ClassicSettingsTab({ p }: { p: ClassicPalette }) {
  const { snapshot, store } = useSaldo();
  const [name, setName] = useState(snapshot.displayName ?? '');
  const [endpoint, setEndpoint] = useState(snapshot.ai.endpoint);
  const [model, setModel] = useState(snapshot.ai.model);
  const [apiKey, setApiKey] = useState('');

  return (
    <div style={{ flex: 1, overflow: 'auto', padding: 14, background: p.bg, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 12, alignContent: 'start' }}>
      <div style={{ border: `1px solid ${p.border}`, borderRadius: 3 }}>
        <div style={{ padding: '7px 12px', background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 11, fontWeight: 700, color: p.muted }}>APARÊNCIA & INTERFACE</div>
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: p.ink }}>Tema de cores</span>
            <LedgerButton p={p} label={p.dark ? 'Escuro → Claro' : 'Claro → Escuro'} onClick={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })} />
          </div>
          {ALLOWS_UI_SWITCH && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: p.ink }}>Interface Desktop</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <LedgerButton p={p} label="Classic" primary={snapshot.appearance.desktopUiStyle === 'classic'} onClick={() => void store.updateAppearance({ desktopUiStyle: 'classic' })} />
                <LedgerButton p={p} label="Moderna" primary={snapshot.appearance.desktopUiStyle === 'modern'} onClick={() => void store.updateAppearance({ desktopUiStyle: 'modern' })} />
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <LedgerTextField p={p} label="Nome de exibição" value={name} onChange={setName} />
            <LedgerButton p={p} label="Salvar" primary height={34} onClick={() => void store.saveDisplayName(name)} />
          </div>
        </div>
      </div>
      <div style={{ border: `1px solid ${p.border}`, borderRadius: 3 }}>
        <div style={{ padding: '7px 12px', background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 11, fontWeight: 700, color: p.muted }}>PROVEDOR DE CONSULTAS / IA & RESET</div>
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <LedgerTextField p={p} label="Endpoint" value={endpoint} onChange={setEndpoint} mono />
          <LedgerTextField p={p} label="Modelo" value={model} onChange={setModel} mono />
          <LedgerTextField p={p} label="API Key" type="password" value={apiKey} onChange={setApiKey} placeholder="sk-..." mono />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <LedgerButton p={p} label="Salvar IA" primary onClick={() => void store.updateAISettings({ endpoint, model })} />
            <LedgerButton p={p} label="Resetar app" danger onClick={() => void store.factoryReset()} />
          </div>
        </div>
      </div>
    </div>
  );
}
