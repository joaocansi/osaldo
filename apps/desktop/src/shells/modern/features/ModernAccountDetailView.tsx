import { ArrowLeft, CheckCircle2, Clock, Pencil, Plus, Receipt, Trash2 } from 'lucide-react';
import {
  accountKindLabel,
  formatBRL,
  formatMonthLabel,
  formatShortDate,
  invoiceStatusLabel,
  type CardInvoiceSummary,
  type FinanceAccount,
  type FinanceTransaction,
} from '@saldo/core';
import { resolveCardVisualTheme, type ModernPalette } from '@saldo/design-tokens';
import {
  useCashAccounts,
  useCreditCards,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { AccountKindIcon, CategoryIcon } from '../ui/CategoryIcons';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';
import { ModernMonthStepper } from '../ui/ModernMonthStepper';
import { ModernProgressBar } from '../ui/ModernProgressBar';

/**
 * Full individual Account or Credit Card detail screen for Modern Desktop.
 * Shows invoice status badge (`Aberta`, `Aberta (parcial)`, `Paga`), visible payment history
 * with source account & undo action, bank card banner, 4 KPIs, and monthly movements.
 */
export function ModernAccountDetailView({
  p,
  account,
  onBack,
  onEditAccount,
  onDeleteAccount,
  onNewTxForAccount,
  onEditTx,
  onDeleteTx,
  onPayInvoice,
}: {
  p: ModernPalette;
  account: FinanceAccount;
  onBack: () => void;
  onEditAccount: (acc: FinanceAccount) => void;
  onDeleteAccount: (id: string) => void;
  onNewTxForAccount: (acc: FinanceAccount) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
  onPayInvoice: (summary: CardInvoiceSummary) => void;
}) {
  const { month, setMonth } = useSaldo();
  const { overviews } = useCashAccounts();
  const { summaries } = useCreditCards();
  const { monthTransactions, togglePaid, accountById } = useLedgerRegister();

  const isCard = account.kind === 'card';
  const cashOverview = !isCard ? overviews.find((o) => o.account.id === account.id) : null;
  const cardSummary = isCard ? summaries.find((s) => s.card.id === account.id) : null;
  const theme = resolveCardVisualTheme(account.name, account.cardStyle);

  const movements = isCard && cardSummary
    ? cardSummary.charges
    : monthTransactions.filter((t) => t.accountId === account.id || t.targetAccountId === account.id);

  const badgeColor =
    cardSummary?.invoiceStatus === 'paid'
      ? p.green
      : cardSummary?.invoiceStatus === 'partial'
        ? p.amber
        : cardSummary?.invoiceStatus === 'open'
          ? p.red
          : p.muted;

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <ModernButton p={p} label="Voltar" icon={<ArrowLeft size={15} />} compact onClick={onBack} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
          <div style={{ width: 38, height: 38, borderRadius: 12, background: p.surfaceAlt, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            <AccountKindIcon kind={account.kind} size={18} color={p.muted} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: p.ink }}>{account.name}</h1>
              {cardSummary && (
                <span style={{ padding: '3px 10px', borderRadius: 99, background: `${badgeColor}20`, color: badgeColor, fontSize: 11.5, fontWeight: 700 }}>
                  {invoiceStatusLabel(cardSummary.invoiceStatus)}
                </span>
              )}
            </div>
            <div style={{ fontSize: 12.5, color: p.muted }}>
              {isCard
                ? `Cartão de crédito · Fecha dia ${account.closingDay} · Vence dia ${account.dueDay}`
                : accountKindLabel(account.kind)}
            </div>
          </div>
        </div>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <ModernButton
          p={p}
          label={isCard ? 'Nova compra' : 'Lançamento'}
          icon={<Plus size={15} />}
          primary
          onClick={() => onNewTxForAccount(account)}
        />
        {cardSummary && cardSummary.remainingCents > 0 && (
          <ModernButton
            p={p}
            label={cardSummary.paidCents > 0 ? 'Pagar restante' : 'Pagar fatura'}
            onClick={() => onPayInvoice(cardSummary)}
          />
        )}
        <ModernButton p={p} label="Editar" icon={<Pencil size={14} />} compact onClick={() => onEditAccount(account)} />
        <ModernButton p={p} label="Excluir" icon={<Trash2 size={14} />} compact danger onClick={() => onDeleteAccount(account.id)} />
      </div>

      {/* Physical Card Hero + KPI Strip */}
      {isCard && cardSummary ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 16, alignItems: 'stretch' }}>
            <div
              style={{
                position: 'relative',
                overflow: 'hidden',
                borderRadius: 18,
                padding: 22,
                background: `linear-gradient(135deg, ${theme.gradient[0]}, ${theme.gradient[1]}, ${theme.gradient[2]})`,
                border: '1px solid rgba(255,255,255,0.14)',
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minHeight: 168,
              }}
            >
              <div style={{ position: 'absolute', right: -26, top: -30, width: 140, height: 140, borderRadius: 999, background: 'rgba(255,255,255,0.08)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
                <div style={{ width: 36, height: 24, borderRadius: 6, background: theme.chip, border: '1px solid rgba(255,255,255,0.35)' }} />
                <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.05em', opacity: 0.9 }}>
                  {(account.cardBrand ?? 'CRÉDITO').toUpperCase()}
                </span>
              </div>
              <div style={{ position: 'relative' }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{account.name}</div>
                <div style={{ fontSize: 12.5, opacity: 0.82, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
                  {account.lastFourDigits ? `•••• •••• •••• ${account.lastFourDigits}` : `Fecha ${account.closingDay} · Vence ${account.dueDay}`}
                </div>
              </div>
            </div>

            <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                {[
                  [`Total ${formatMonthLabel(month)}`, formatBRL(cardSummary.totalChargesCents), p.ink],
                  ['Pago na fatura', formatBRL(cardSummary.paidCents), p.green],
                  ['Em aberto', formatBRL(cardSummary.remainingCents), cardSummary.remainingCents > 0 ? p.red : p.green],
                  ['Limite disponível', formatBRL(cardSummary.availableLimitCents), p.blue],
                ].map(([lbl, val, col]) => (
                  <div key={lbl}>
                    <div style={{ fontSize: 12, color: p.muted }}>{lbl}</div>
                    <div style={{ fontSize: 19, fontWeight: 800, color: col, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{val}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <ModernProgressBar
                  p={p}
                  ratio={cardSummary.totalChargesCents > 0 ? cardSummary.paidCents / cardSummary.totalChargesCents : 0}
                  color={p.green}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: p.muted }}>
                  <span>
                    Situação: <strong style={{ color: badgeColor }}>{invoiceStatusLabel(cardSummary.invoiceStatus)}</strong>
                  </span>
                  <span>Limite total: {formatBRL(account.creditLimitCents)} ({Math.round(cardSummary.usageRatio * 100)}% usado)</span>
                </div>
              </div>
            </ModernCard>
          </div>

          {/* Dedicated Invoice Payments History Card */}
          <ModernCard p={p} style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '12px 18px', borderBottom: `1px solid ${p.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14.5, color: p.ink, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Receipt size={15} color={p.green} />
                Pagamentos registrados nesta fatura ({cardSummary.payments.length})
              </strong>
              <strong style={{ fontSize: 13.5, color: p.green, fontVariantNumeric: 'tabular-nums' }}>
                Total pago: {formatBRL(cardSummary.paidCents)}
              </strong>
            </div>
            {cardSummary.payments.length === 0 ? (
              <div style={{ padding: '16px 18px', fontSize: 13, color: p.muted }}>
                Nenhum pagamento registrado para a fatura de {formatMonthLabel(month)}.
              </div>
            ) : (
              cardSummary.payments.map((pay) => (
                <div key={pay.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderBottom: `1px solid ${p.border}` }}>
                  <div style={{ width: 32, height: 32, borderRadius: 10, background: `${p.green}1A`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CheckCircle2 size={15} color={p.green} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: p.ink }}>
                      Pagamento via {accountById.get(pay.accountId)?.name ?? 'Conta'}
                    </div>
                    <div style={{ fontSize: 12, color: p.muted }}>
                      Pago em {formatShortDate(pay.date)}{pay.notes ? ` · ${pay.notes}` : ''}
                    </div>
                  </div>
                  <strong style={{ fontSize: 14, color: p.green, fontVariantNumeric: 'tabular-nums' }}>
                    +{formatBRL(pay.amountCents)}
                  </strong>
                  <button type="button" title="Remover pagamento" onClick={() => onDeleteTx(pay)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </ModernCard>
        </>
      ) : cashOverview ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {[
            ['Saldo atual', formatBRL(cashOverview.currentBalanceCents), cashOverview.currentBalanceCents < 0 ? p.red : p.ink],
            ['Entradas no mês', `+${formatBRL(cashOverview.monthIncomeCents)}`, p.green],
            ['Saídas no mês', `-${formatBRL(cashOverview.monthExpenseCents)}`, p.red],
            ['Projetado fim mês', formatBRL(cashOverview.projectedBalanceCents), p.blue],
          ].map(([lbl, val, col]) => (
            <ModernCard key={lbl} p={p} style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: p.muted }}>{lbl}</div>
              <div style={{ fontSize: 21, fontWeight: 800, color: col, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>{val}</div>
            </ModernCard>
          ))}
        </div>
      ) : null}

      {/* Monthly Movements / Purchases List */}
      <ModernCard p={p} style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: `1px solid ${p.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 15, color: p.ink }}>
            {isCard ? `Compras da fatura — ${formatMonthLabel(month)}` : `Extrato — ${formatMonthLabel(month)}`}
          </strong>
          <span style={{ fontSize: 12.5, color: p.muted }}>{movements.length} movimentações</span>
        </div>
        {movements.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: p.muted, fontSize: 13.5 }}>
            Nenhuma movimentação registrada para {account.name} em {formatMonthLabel(month)}.
          </div>
        ) : (
          movements.map((tx) => {
            const paid = tx.status === 'paid';
            const isCredit =
              tx.type === 'income' ||
              (tx.type === 'transfer' && tx.targetAccountId === account.id);
            return (
              <div key={tx.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderBottom: `1px solid ${p.border}` }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: p.surfaceAlt, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CategoryIcon category={tx.category} size={15} color={p.muted} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: p.ink }}>
                    {tx.name}
                    {tx.installmentCount > 1 ? ` (${tx.installmentNumber}/${tx.installmentCount})` : ''}
                    {tx.seriesId ? ' · Mensal' : ''}
                  </div>
                  <div style={{ fontSize: 12, color: p.muted }}>
                    {formatShortDate(tx.date)} · {tx.category}
                  </div>
                </div>
                {!isCard && (
                  <button
                    type="button"
                    onClick={() => void togglePaid(tx)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 99,
                      border: `1px solid ${paid ? `${p.green}44` : `${p.amber}44`}`,
                      background: paid ? `${p.green}18` : `${p.amber}18`,
                      color: paid ? p.green : p.amber,
                      fontSize: 11.5,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      cursor: 'pointer',
                    }}
                  >
                    {paid ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                    {paid ? 'Pago' : tx.projected ? 'Previsto' : 'Pendente'}
                  </button>
                )}
                <strong style={{ minWidth: 110, textAlign: 'right', fontSize: 14, fontVariantNumeric: 'tabular-nums', color: isCredit ? p.green : p.red }}>
                  {isCredit ? '+' : '-'}{formatBRL(tx.amountCents)}
                </strong>
                <button type="button" title="Editar" onClick={() => onEditTx(tx)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                  <Pencil size={14} />
                </button>
                <button type="button" title="Excluir" onClick={() => onDeleteTx(tx)} style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer' }}>
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })
        )}
      </ModernCard>
    </div>
  );
}
