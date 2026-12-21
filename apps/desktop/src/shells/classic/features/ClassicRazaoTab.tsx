import { useEffect, useState } from 'react';
import { ExternalLink, Pencil, Search, Trash2 } from 'lucide-react';
import {
  formatBRL,
  formatMonthLabel,
  formatNumericBRL,
  formatShortDate,
  formatShortMonthLabel,
  type FinanceAccount,
  type FinanceTransaction,
} from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import {
  useAnalytics,
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ClassicMonthStepper } from '../ui/ClassicMonthStepper';
import { LedgerButton } from '../ui/LedgerButton';

/**
 * Ledger Classic `Razão` home tab with wrapping 30px toolbar, 6-KPI strip,
 * responsive slide-over `Plano de Contas` (< 1260px), running-balance register,
 * and docked/slide-over bottom `Projeção Trimestral` + `Concentração` split.
 */
export function ClassicRazaoTab({
  p,
  onNewTx,
  onTransfer,
  onNewAccount,
  onOpenCommand,
  onOpenAccount,
  onEditTx,
  onDeleteTx,
}: {
  p: ClassicPalette;
  onNewTx: () => void;
  onTransfer: () => void;
  onNewAccount: () => void;
  onOpenCommand: () => void;
  onOpenAccount: (acc: FinanceAccount) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}) {
  const { month, setMonth } = useSaldo();
  const { overviews, totals: cash } = useCashAccounts();
  const { summaries: cards, totals: cardTotals } = useCreditCards();
  const ledger = useLedgerRegister();
  const { projections, concentration, availableBalanceForMonthCents, projectedAfterCardsCents } = useAnalytics(4);

  const [winWidth, setWinWidth] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1440));
  const [treeOpen, setTreeOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [bottomTab, setBottomTab] = useState<0 | 1>(0);

  useEffect(() => {
    const onResize = () => setWinWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const docked = winWidth >= 1260;
  const marginPct =
    cash.totalMonthIncomeCents > 0
      ? ((cash.totalMonthNetDeltaCents / cash.totalMonthIncomeCents) * 100).toFixed(1).replace('.', ',')
      : '0,0';

  const exportCsv = () => {
    const csv = ledger.buildCsv();
    void navigator.clipboard?.writeText(csv);
  };

  const accountTree = (
    <div style={{ width: 270, height: '100%', background: p.rowOdd, borderRight: `1px solid ${p.border}`, overflowY: 'auto' }}>
      <div style={{ padding: '7px 12px', background: p.head, borderBottom: `1px solid ${p.border}`, display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, color: p.ink }}>
        <span>PLANO DE CONTAS</span>
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{formatBRL(cash.isFutureMonth ? cash.projectedCents : cash.balanceCents)}</span>
      </div>
      <button
        type="button"
        onClick={() => {
          ledger.setSelectedAccountId(null);
          setTreeOpen(false);
        }}
        style={{
          width: '100%',
          padding: '8px 12px',
          background: ledger.selectedAccountId === null ? `${p.blue}18` : 'transparent',
          border: 'none',
          borderBottom: `1px solid ${p.grid}`,
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 12,
          fontWeight: 700,
          color: p.ink,
          cursor: 'pointer',
        }}
      >
        <span>Todas as contas</span>
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumericBRL(cash.balanceCents)}</span>
      </button>
      <div style={{ padding: '6px 12px', background: p.subHead, fontSize: 10.5, fontWeight: 700, color: p.muted }}>
        ▾ ATIVOS (CONTAS)
      </div>
      {overviews.map((o) => (
        <div
          key={o.account.id}
          onDoubleClick={() => {
            setTreeOpen(false);
            onOpenAccount(o.account);
          }}
          style={{
            width: '100%',
            background: ledger.selectedAccountId === o.account.id ? `${p.blue}18` : 'transparent',
            borderBottom: `1px solid ${p.grid}`,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <button
            type="button"
            onClick={() => {
              ledger.setSelectedAccountId(o.account.id);
              setTreeOpen(false);
            }}
            style={{
              flex: 1,
              padding: '7px 6px 7px 20px',
              background: 'transparent',
              border: 'none',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12,
              color: p.ink,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <span>{o.account.name}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
              {formatNumericBRL(cash.isFutureMonth ? o.projectedBalanceCents : o.currentBalanceCents)}
            </span>
          </button>
          <button
            type="button"
            title={`Abrir detalhes de ${o.account.name}`}
            onClick={() => {
              setTreeOpen(false);
              onOpenAccount(o.account);
            }}
            style={{ padding: '4px 8px 4px 4px', background: 'transparent', border: 'none', color: p.muted, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
          >
            <ExternalLink size={12} />
          </button>
        </div>
      ))}
      <div style={{ padding: '6px 12px', background: p.subHead, fontSize: 10.5, fontWeight: 700, color: p.muted }}>
        ▾ PASSIVOS (CARTÕES)
      </div>
      {cards.map((c) => (
        <div
          key={c.card.id}
          onDoubleClick={() => {
            setTreeOpen(false);
            onOpenAccount(c.card);
          }}
          style={{
            width: '100%',
            background: ledger.selectedAccountId === c.card.id ? `${p.blue}18` : 'transparent',
            borderBottom: `1px solid ${p.grid}`,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <button
            type="button"
            onClick={() => {
              ledger.setSelectedAccountId(c.card.id);
              setTreeOpen(false);
            }}
            style={{
              flex: 1,
              padding: '7px 6px 7px 20px',
              background: 'transparent',
              border: 'none',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12,
              color: p.ink,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <span>{c.card.name}{c.card.lastFourDigits ? ` ••${c.card.lastFourDigits}` : ''}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums', color: p.red, fontWeight: 600 }}>
              -{formatNumericBRL(c.remainingCents)}
            </span>
          </button>
          <button
            type="button"
            title={`Abrir fatura de ${c.card.name}`}
            onClick={() => {
              setTreeOpen(false);
              onOpenAccount(c.card);
            }}
            style={{ padding: '4px 8px 4px 4px', background: 'transparent', border: 'none', color: p.muted, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
          >
            <ExternalLink size={12} />
          </button>
        </div>
      ))}
    </div>
  );

  const bottomAnalytics = (
    <div style={{ height: 224, background: p.bg, borderTop: `2px solid ${p.border}`, display: 'flex', flexDirection: 'column' }}>
      {winWidth < 960 && (
        <div style={{ height: 30, padding: '0 10px', background: p.subHead, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 6 }}>
          <LedgerButton p={p} label="Projeção (4M)" height={22} primary={bottomTab === 0} onClick={() => setBottomTab(0)} />
          <LedgerButton p={p} label="Concentração" height={22} primary={bottomTab === 1} onClick={() => setBottomTab(1)} />
          <div style={{ flex: 1 }} />
          {!docked && <LedgerButton p={p} label="✕" height={22} onClick={() => setSummaryOpen(false)} />}
        </div>
      )}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: winWidth >= 960 ? '12fr 10fr' : '1fr', overflow: 'hidden' }}>
        {(winWidth >= 960 || bottomTab === 0) && (
          <div style={{ borderRight: winWidth >= 960 ? `1px solid ${p.border}` : undefined, overflowY: 'auto' }}>
            <div style={{ padding: '5px 10px', background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, fontWeight: 700, color: p.muted }}>
              PROJEÇÃO TRIMESTRAL (4 MESES)
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
              <thead>
                <tr style={{ background: p.subHead, color: p.muted, fontSize: 10.5 }}>
                  <th style={{ textAlign: 'left', padding: '5px 8px' }}>MÊS</th>
                  <th style={{ textAlign: 'right', padding: '5px 8px' }}>ENTRADAS</th>
                  <th style={{ textAlign: 'right', padding: '5px 8px' }}>SAÍDAS</th>
                  <th style={{ textAlign: 'right', padding: '5px 8px' }}>LÍQUIDO</th>
                  <th style={{ textAlign: 'right', padding: '5px 8px' }}>SALDO FINAL</th>
                </tr>
              </thead>
              <tbody>
                {projections.map((r) => (
                  <tr key={r.monthKey} style={{ borderBottom: `1px solid ${p.grid}` }}>
                    <td style={{ padding: '6px 8px', fontWeight: 700, color: p.ink }}>{formatShortMonthLabel(r.monthKey)}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', color: p.green }}>{formatNumericBRL(r.incomeCents)}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', color: p.red }}>{formatNumericBRL(r.expenseCents)}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', color: r.netCents >= 0 ? p.green : p.red }}>{formatNumericBRL(r.netCents)}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700, color: p.blue }}>{formatNumericBRL(r.endBalanceCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {(winWidth >= 960 || bottomTab === 1) && (
          <div style={{ overflowY: 'auto' }}>
            <div style={{ padding: '5px 10px', background: p.head, borderBottom: `1px solid ${p.border}`, display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 700, color: p.muted }}>
              <span>CONCENTRAÇÃO & CATEGORIAS</span>
              <span>Total: {formatBRL(concentration.totalExpenseCents)}</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
              <tbody>
                {concentration.buckets.map((b) => (
                  <tr key={b.label} style={{ borderBottom: `1px solid ${p.grid}` }}>
                    <td style={{ padding: '6px 8px', color: p.ink }}>{b.label}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', color: p.muted }}>{b.count}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', color: p.ink }}>{formatNumericBRL(b.totalCents)}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700, color: p.ink }}>{b.percent.toFixed(1)}%</td>
                  </tr>
                ))}
                {concentration.topCategories.slice(0, 2).map((c, i) => (
                  <tr key={c.category} style={{ borderBottom: `1px solid ${p.grid}` }}>
                    <td style={{ padding: '6px 8px', color: p.ink, fontWeight: 600 }}>Top {i + 1}: {c.category}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', color: p.muted }}>{c.count}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', color: p.ink }}>{formatNumericBRL(c.totalCents)}</td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700, color: p.blue }}>{c.percent.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Responsive wrapping 30px toolbar */}
      <div style={{ padding: '7px 12px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        {!docked && (
          <>
            <LedgerButton p={p} label={treeOpen ? '◂ Contas' : '▸ Contas'} primary={treeOpen} onClick={() => { setTreeOpen((v) => !v); setSummaryOpen(false); }} />
            <LedgerButton p={p} label={summaryOpen ? '▾ Resumo' : '▴ Resumo'} primary={summaryOpen} onClick={() => { setSummaryOpen((v) => !v); setTreeOpen(false); }} />
          </>
        )}
        <LedgerButton p={p} label="+ Novo (F2)" primary onClick={onNewTx} />
        <LedgerButton p={p} label="Comando (Ctrl+K)" onClick={onOpenCommand} />
        <LedgerButton p={p} label="⇄ Transferir (F3)" disabled={overviews.length < 2} onClick={onTransfer} />
        <LedgerButton p={p} label="+ Conta" onClick={onNewAccount} />
        <ClassicMonthStepper p={p} month={month} onChange={setMonth} />
        <LedgerButton
          p={p}
          label={ledger.statusFilter === 'all' ? 'Status: Todos ▾' : ledger.statusFilter === 'pending' ? 'Status: Pendentes ▾' : 'Status: Pagos ▾'}
          onClick={() => ledger.setStatusFilter(ledger.statusFilter === 'all' ? 'pending' : ledger.statusFilter === 'pending' ? 'paid' : 'all')}
        />
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: docked ? 'auto' : 0 }}>
          <div style={{ height: 30, width: 230, background: p.bg, border: `1px solid ${p.border}`, borderRadius: 3, display: 'flex', alignItems: 'center', padding: '0 8px', gap: 6 }}>
            <Search size={14} color={p.muted} />
            <input
              value={ledger.query}
              onChange={(e) => ledger.setQuery(e.target.value)}
              placeholder="Filtrar descrição, categoria…"
              style={{ border: 'none', outline: 'none', background: 'transparent', color: p.ink, fontSize: 12.5, width: '100%' }}
            />
          </div>
          <LedgerButton p={p} label="CSV" disabled={ledger.filtered.length === 0} onClick={exportCsv} />
        </div>
      </div>

      {/* 6-KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: winWidth >= 960 ? 'repeat(6, 1fr)' : 'repeat(3, 1fr)', background: p.rowEven, borderBottom: `1px solid ${p.border}` }}>
        {[
          [
            cash.isFutureMonth ? 'SALDO PREVISTO MÊS' : 'SALDO DISPONÍVEL',
            formatBRL(availableBalanceForMonthCents),
            `${overviews.length} contas ativas`,
            availableBalanceForMonthCents < 0 ? p.red : p.ink,
          ],
          ['ENTRADAS', `+${formatBRL(cash.totalMonthIncomeCents)}`, 'Receitas do mês', p.green],
          ['SAÍDAS', `-${formatBRL(cash.totalMonthExpenseCents)}`, cash.plannedOutflowCents > 0 ? `${formatBRL(cash.plannedOutflowCents)} a pagar` : 'Contas + cartões', p.red],
          ['FATURAS ABERTAS', formatBRL(cardTotals.totalOpenInvoicesCents), `${cards.length} cartões · ${Math.round(cardTotals.usageRatio * 100)}% limite`, cardTotals.totalOpenInvoicesCents > 0 ? p.red : p.ink],
          ['RESULTADO LÍQUIDO', `${cash.totalMonthNetDeltaCents >= 0 ? '+' : ''}${formatBRL(cash.totalMonthNetDeltaCents)}`, `Margem ${marginPct}% no mês`, cash.totalMonthNetDeltaCents >= 0 ? p.green : p.red],
          ['PROJETADO FIM MÊS', formatBRL(projectedAfterCardsCents), 'Após pendentes + faturas', projectedAfterCardsCents < 0 ? p.red : p.blue],
        ].map(([lbl, val, sub, col]) => (
          <div key={lbl} style={{ padding: '9px 12px', borderRight: `1px solid ${p.grid}`, borderBottom: `1px solid ${p.grid}` }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: p.muted, letterSpacing: '0.04em' }}>{lbl}</div>
            <div style={{ fontSize: 15.5, fontWeight: 800, color: col, fontVariantNumeric: 'tabular-nums', marginTop: 2 }}>{val}</div>
            <div style={{ fontSize: 11, color: p.muted }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Main workspace + slide-over drawers when < 1260px */}
      <div style={{ flex: 1, position: 'relative', display: 'flex', overflow: 'hidden' }}>
        {docked && accountTree}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '6px 12px', background: p.head, borderBottom: `1px solid ${p.border}`, display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, color: p.ink }}>
            <span>RAZÃO DE LANÇAMENTOS — {formatMonthLabel(month).toUpperCase()} ({ledger.runningRows.length} REGISTROS)</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>Saldo Base: {formatBRL(ledger.openingBaseCents)}</span>
          </div>
          <div style={{ flex: 1, overflow: 'auto', background: p.bg }}>
            <table style={{ width: '100%', minWidth: 820, borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
              <thead>
                <tr style={{ background: p.subHead, borderBottom: `1px solid ${p.border}`, fontSize: 10.5, color: p.muted }}>
                  <th onClick={() => ledger.setSortAscending(!ledger.sortAscending)} style={{ padding: '7px 10px', textAlign: 'left', cursor: 'pointer' }}>
                    DATA {ledger.sortAscending ? '▲' : '▼'}
                  </th>
                  <th style={{ padding: '7px 10px', textAlign: 'left' }}>VENC.</th>
                  <th style={{ padding: '7px 10px', textAlign: 'left' }}>STATUS</th>
                  <th style={{ padding: '7px 10px', textAlign: 'left' }}>DESCRIÇÃO</th>
                  <th style={{ padding: '7px 10px', textAlign: 'left' }}>CATEGORIA</th>
                  <th style={{ padding: '7px 10px', textAlign: 'left' }}>CONTA</th>
                  <th style={{ padding: '7px 10px', textAlign: 'right' }}>DÉBITO (-)</th>
                  <th style={{ padding: '7px 10px', textAlign: 'right' }}>CRÉDITO (+)</th>
                  <th style={{ padding: '7px 10px', textAlign: 'right' }}>SALDO ACUM.</th>
                  <th style={{ padding: '7px 10px', textAlign: 'right' }} />
                </tr>
              </thead>
              <tbody>
                {ledger.runningRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ padding: 28, textAlign: 'center', color: p.muted }}>
                      Nenhum lançamento neste mês. Pressione F2 ou clique em &quot;+ Novo&quot;.
                    </td>
                  </tr>
                ) : (
                  ledger.runningRows.map(({ tx, runningBalanceCents }, idx) => {
                    const paid = tx.status === 'paid';
                    const acc = ledger.accountById.get(tx.accountId);
                    return (
                      <tr
                        key={tx.id}
                        onDoubleClick={() => onEditTx(tx)}
                        style={{ background: idx % 2 === 1 ? p.rowOdd : p.rowEven, borderBottom: `1px solid ${p.grid}` }}
                      >
                        <td style={{ padding: '7px 10px', color: p.muted }}>{formatShortDate(tx.date, true)}</td>
                        <td style={{ padding: '7px 10px', color: p.muted }}>{formatShortDate(tx.dueDate).slice(0, 5)}</td>
                        <td style={{ padding: '7px 10px' }}>
                          <button
                            type="button"
                            onClick={() => void ledger.togglePaid(tx)}
                            style={{
                              padding: '2px 7px',
                              borderRadius: 2,
                              border: `1px solid ${paid ? p.green : p.amber}`,
                              background: paid ? `${p.green}18` : `${p.amber}18`,
                              color: paid ? p.green : p.amber,
                              fontSize: 10.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {paid ? 'PAGO' : tx.projected ? 'PREV' : 'PEND'}
                          </button>
                        </td>
                        <td style={{ padding: '7px 10px', fontWeight: 600, color: p.ink }}>
                          {tx.name}
                          {tx.installmentCount > 1 ? ` [${tx.installmentNumber}/${tx.installmentCount}]` : ''}
                          {tx.seriesId ? ' · Mensal' : ''}
                        </td>
                        <td style={{ padding: '7px 10px', color: p.muted }}>{tx.category}</td>
                        <td style={{ padding: '7px 10px', color: p.muted }}>{acc?.name ?? 'Conta removida'}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'right', color: p.red, fontWeight: 600 }}>
                          {tx.type === 'expense' || tx.type === 'cardPayment' ? formatNumericBRL(tx.amountCents) : '—'}
                        </td>
                        <td style={{ padding: '7px 10px', textAlign: 'right', color: p.green, fontWeight: 600 }}>
                          {tx.type === 'income' ? formatNumericBRL(tx.amountCents) : '—'}
                        </td>
                        <td style={{ padding: '7px 10px', textAlign: 'right', fontWeight: 700, color: p.ink }}>
                          {formatNumericBRL(runningBalanceCents)}
                        </td>
                        <td style={{ padding: '7px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            title="Editar"
                            onClick={() => onEditTx(tx)}
                            style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer', marginRight: 6 }}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            title="Excluir"
                            onClick={() => onDeleteTx(tx)}
                            style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {docked && bottomAnalytics}
        </div>

        {/* Slide-over drawers below 1260px */}
        {!docked && (treeOpen || summaryOpen) && (
          <div
            onClick={() => { setTreeOpen(false); setSummaryOpen(false); }}
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.28)', zIndex: 20 }}
          />
        )}
        {!docked && (
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: treeOpen ? 0 : -280, transition: 'left 200ms ease', zIndex: 30, boxShadow: treeOpen ? '6px 0 20px rgba(0,0,0,0.22)' : undefined }}>
            {accountTree}
          </div>
        )}
        {!docked && (
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: summaryOpen ? 0 : -240, transition: 'bottom 200ms ease', zIndex: 30, boxShadow: summaryOpen ? '0 -6px 20px rgba(0,0,0,0.22)' : undefined }}>
            {bottomAnalytics}
          </div>
        )}
      </div>
    </div>
  );
}
