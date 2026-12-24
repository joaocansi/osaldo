import Collapse from '@mui/material/Collapse';
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  MessageSquare,
  Mic,
  PanelLeft,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import {
  formatBrl,
  formatDayMonth,
  formatMonthLabel,
  formatPlainNumber,
  formatShortDate,
  type DashboardViewDto,
  type FinanceAccount,
  type FinanceTransaction,
} from '../../api/types';
import { CategoryIcon } from '../../components/shared/CategoryIcon';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MethodIcon } from '../../components/shared/MethodIcon';
import { MonthStepper } from '../../components/shared/MonthStepper';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { ToolbarDivider } from '../../components/shared/ToolbarDivider';
import type { ClassicPalette } from '../../theme/classicTokens';

interface RazaoTabProps {
  dashboard: DashboardViewDto;
  accounts: FinanceAccount[];
  monthKey: string;
  selectedAccountId: string | null;
  palette: ClassicPalette;
  onChangeMonth: (mk: string) => void;
  onSelectAccount: (id: string | null) => void;
  onOpenAccountDetail: (account: FinanceAccount) => void;
  onNewTransaction: () => void;
  onVoiceEntry: () => void;
  onTransfer: () => void;
  onNewAccount: () => void;
  onOpenConsultas: () => void;
  onExportCsv: () => void;
  onTogglePaid: (tx: FinanceTransaction) => void;
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (tx: FinanceTransaction) => void;
}

/**
 * Primary Desktop Classic accounting workbench (`Razão`):
 * - Responsive wrapping toolbar + 6-KPI strip
 * - Collapsible Plano de Contas (Contas vs Cartões with left-side MethodIcon)
 * - Dense Razão table with `MEIO` column + left-side MethodIcon distinguishing Conta vs Cartão
 * - Bottom 4-month Projection + Spending Concentration panels
 */
export const RazaoTab = memo(function RazaoTab({
  dashboard,
  accounts,
  monthKey,
  selectedAccountId,
  palette,
  onChangeMonth,
  onSelectAccount,
  onOpenAccountDetail,
  onNewTransaction,
  onVoiceEntry,
  onTransfer,
  onNewAccount,
  onOpenConsultas,
  onExportCsv,
  onTogglePaid,
  onEditTx,
  onDeleteTx,
}: RazaoTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [showSidebar, setShowSidebar] = useState(true);
  const [showProjections, setShowProjections] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('saldo.desktop.showProjection');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const toggleProjections = () => {
    setShowProjections((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('saldo.desktop.showProjection', String(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  const accountById = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts],
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dashboard.ledgerRows.filter(({ tx }) => {
      if (statusFilter === 'paid' && tx.status !== 'paid') return false;
      if (statusFilter === 'pending' && tx.status === 'paid') return false;
      if (!q) return true;
      const methodName = accountById.get(tx.accountId)?.name.toLowerCase() ?? '';
      return (
        tx.name.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        methodName.includes(q)
      );
    });
  }, [dashboard.ledgerRows, search, statusFilter, accountById]);

  const marginPct =
    dashboard.monthIncomeCents > 0
      ? ((dashboard.netResultCents / dashboard.monthIncomeCents) * 100).toFixed(1)
      : '0.0';
  const cardUsagePct =
    dashboard.cardsLimitTotalCents > 0
      ? Math.round((dashboard.openCardsCents / dashboard.cardsLimitTotalCents) * 100)
      : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.bg }}>
      {/* Responsive wrapping Desktop toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '7px 12px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <LedgerButton palette={palette} variant="primary" compact onClick={onNewTransaction}>
            <Plus size={13} /> Novo (F2)
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={onVoiceEntry} title="Lançar falando">
            <Mic size={13} /> Voz
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={onTransfer}>
            <ArrowLeftRight size={13} /> Transferir (F3)
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={onNewAccount}>
            + Conta
          </LedgerButton>
          <LedgerButton palette={palette} compact onClick={onOpenConsultas}>
            <MessageSquare size={13} /> Consultas IA (Ctrl+K)
          </LedgerButton>

          <ToolbarDivider palette={palette} />

          <MonthStepper monthKey={monthKey} onChangeMonth={onChangeMonth} palette={palette} />
          <LedgerButton
            palette={palette}
            compact
            onClick={() =>
              setStatusFilter((s) => (s === 'all' ? 'pending' : s === 'pending' ? 'paid' : 'all'))
            }
          >
            Status: {statusFilter === 'all' ? 'Todos' : statusFilter === 'paid' ? 'Pagos' : 'Pendentes'} ▾
          </LedgerButton>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div
            className="ledger-input"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 30,
              padding: '0 9px',
              borderRadius: 3,
              border: `1px solid ${palette.border}`,
              background: palette.bg,
              minWidth: 210,
            }}
          >
            <Search size={13} color={palette.muted} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar descrição, categoria, meio..."
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: palette.ink,
                fontSize: 12,
                flex: 1,
              }}
            />
          </div>
          <ToolbarDivider palette={palette} />
          <LedgerButton
            palette={palette}
            compact
            title={showSidebar ? 'Ocultar Plano de Contas' : 'Mostrar Plano de Contas'}
            onClick={() => setShowSidebar((v) => !v)}
          >
            <PanelLeft size={13} />
          </LedgerButton>
          <LedgerButton
            palette={palette}
            compact
            title="Exportar lançamentos do mês em CSV"
            onClick={onExportCsv}
          >
            <Download size={13} /> CSV
          </LedgerButton>
        </div>
      </div>

      {/* 6-KPI Accounting Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
          borderBottom: `1px solid ${palette.border}`,
          background: palette.bg,
          flexShrink: 0,
        }}
      >
        {[
          { label: 'SALDO DISPONÍVEL', value: formatBrl(dashboard.availableBalanceCents), sub: `${dashboard.accountOverviews.length} contas ativas`, color: palette.ink },
          { label: 'ENTRADAS', value: formatBrl(dashboard.monthIncomeCents, true), sub: 'Receitas do mês', color: palette.green },
          { label: 'SAÍDAS', value: formatBrl(-dashboard.monthExpenseCents), sub: `${formatBrl(dashboard.unpaidExpenseCents)} a pagar`, color: palette.red },
          { label: 'FATURAS ABERTAS', value: formatBrl(dashboard.openCardsCents), sub: `${dashboard.cardSummaries.length} cartões · ${cardUsagePct}% limite`, color: dashboard.openCardsCents > 0 ? palette.red : palette.green },
          { label: 'RESULTADO LÍQUIDO', value: formatBrl(dashboard.netResultCents, true), sub: `Margem ${marginPct}% no mês`, color: dashboard.netResultCents >= 0 ? palette.green : palette.red },
          { label: 'PROJETADO FIM MÊS', value: formatBrl(dashboard.projectedEndOfMonthCents), sub: 'Após pendentes + faturas', color: palette.blue },
        ].map((kpi, idx) => (
          <div
            key={kpi.label}
            style={{
              padding: '9px 12px',
              borderRight: idx < 5 ? `1px solid ${palette.grid}` : 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <span style={{ fontSize: 9.5, fontWeight: 700, color: palette.muted, letterSpacing: '0.03em' }}>
              {kpi.label}
            </span>
            <span className="tabular" style={{ fontSize: 15.5, fontWeight: 700, color: kpi.color }}>
              {kpi.value}
            </span>
            <span style={{ fontSize: 10.5, color: palette.muted }}>{kpi.sub}</span>
          </div>
        ))}
      </div>

      {/* Main Split Workspace */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {showSidebar && (
          <aside
            style={{
              width: 262,
              flexShrink: 0,
              borderRight: `1px solid ${palette.border}`,
              background: palette.rowOdd,
              display: 'flex',
              flexDirection: 'column',
              overflowY: 'auto',
            }}
          >
            <div
              style={{
                padding: '7px 12px',
                background: palette.head,
                borderBottom: `1px solid ${palette.border}`,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 10.5,
                fontWeight: 700,
                color: palette.ink,
              }}
            >
              <span>PLANO DE CONTAS</span>
              <span className="tabular">{formatBrl(dashboard.availableBalanceCents)}</span>
            </div>

            <button
              type="button"
              onClick={() => onSelectAccount(null)}
              className="ledger-row"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 12px',
                border: 'none',
                borderBottom: `1px solid ${palette.grid}`,
                background: selectedAccountId === null ? palette.chrome : palette.bg,
                color: palette.ink,
                fontSize: 12,
                fontWeight: selectedAccountId === null ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              <span>Todos os meios</span>
              <span className="tabular">{formatPlainNumber(dashboard.availableBalanceCents)}</span>
            </button>

            <div style={{ padding: '5px 12px', fontSize: 9.5, fontWeight: 700, color: palette.muted, background: palette.subHead }}>
              ▾ CONTAS (ATIVOS)
            </div>
            {dashboard.accountOverviews.map((ov) => {
              const active = selectedAccountId === ov.account.id;
              return (
                <div
                  key={ov.account.id}
                  className="ledger-row"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '7px 10px 7px 12px',
                    borderBottom: `1px solid ${palette.grid}`,
                    background: active ? palette.blueBg : palette.bg,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectAccount(ov.account.id)}
                    style={{
                      flex: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      border: 'none',
                      background: 'transparent',
                      color: palette.ink,
                      fontSize: 12,
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <MethodIcon kind={ov.account.kind} size={13} color={palette.muted} />
                    <span>{ov.account.name}</span>
                  </button>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span className="tabular" style={{ fontSize: 11.5, fontWeight: 700, color: palette.ink }}>
                      {formatPlainNumber(ov.currentBalanceCents)}
                    </span>
                    <button
                      type="button"
                      title="Abrir extrato individual desta conta"
                      onClick={() => onOpenAccountDetail(ov.account)}
                      className="ledger-icon-btn"
                      style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 3, display: 'inline-flex' }}
                    >
                      <ExternalLink size={11} />
                    </button>
                  </div>
                </div>
              );
            })}

            <div style={{ padding: '5px 12px', fontSize: 9.5, fontWeight: 700, color: palette.muted, background: palette.subHead }}>
              ▾ CARTÕES DE CRÉDITO (PASSIVOS)
            </div>
            {dashboard.cardSummaries.map((cs) => {
              const active = selectedAccountId === cs.card.id;
              return (
                <div
                  key={cs.card.id}
                  className="ledger-row"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '7px 10px 7px 12px',
                    borderBottom: `1px solid ${palette.grid}`,
                    background: active ? palette.blueBg : palette.bg,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectAccount(cs.card.id)}
                    style={{
                      flex: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      border: 'none',
                      background: 'transparent',
                      color: palette.ink,
                      fontSize: 11.5,
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <MethodIcon kind="card" size={13} color={palette.muted} />
                    <span>
                      {cs.card.name}
                      {cs.card.lastFourDigits ? ` ••${cs.card.lastFourDigits}` : ''}
                    </span>
                  </button>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span
                      className="tabular"
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: cs.remainingCents > 0 ? palette.red : palette.green,
                      }}
                    >
                      {cs.remainingCents > 0 ? `-${formatPlainNumber(cs.remainingCents)}` : '0,00'}
                    </span>
                    <button
                      type="button"
                      title="Abrir fatura individual deste cartão"
                      onClick={() => onOpenAccountDetail(cs.card)}
                      className="ledger-icon-btn"
                      style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 3, display: 'inline-flex' }}
                    >
                      <ExternalLink size={11} />
                    </button>
                  </div>
                </div>
              );
            })}
          </aside>
        )}

        {/* Right: Razão Table + Bottom Projection & Concentration */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '7px 14px',
              background: palette.head,
              borderBottom: `1px solid ${palette.border}`,
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 10.5,
              fontWeight: 700,
              color: palette.ink,
            }}
          >
            <span>
              RAZÃO DE LANÇAMENTOS — {formatMonthLabel(monthKey).toUpperCase()} ({filteredRows.length} REGISTROS)
            </span>
            <span className="tabular">Saldo Base: {formatBrl(dashboard.openingBaseCents)}</span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: palette.subHead, borderBottom: `1px solid ${palette.border}`, textAlign: 'left', fontSize: 9.5, color: palette.muted }}>
                  <th style={{ padding: '7px 10px' }}>DATA</th>
                  <th style={{ padding: '7px 8px' }}>VENC.</th>
                  <th style={{ padding: '7px 8px' }}>STATUS</th>
                  <th style={{ padding: '7px 10px' }}>DESCRIÇÃO</th>
                  <th style={{ padding: '7px 10px' }}>CATEGORIA</th>
                  <th style={{ padding: '7px 10px' }}>MEIO</th>
                  <th style={{ padding: '7px 10px', textAlign: 'right' }}>DÉBITO (-)</th>
                  <th style={{ padding: '7px 10px', textAlign: 'right' }}>CRÉDITO (+)</th>
                  <th style={{ padding: '7px 10px', textAlign: 'right' }}>SALDO ACUM.</th>
                  <th style={{ padding: '7px 8px', width: 64 }} />
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ padding: 28, textAlign: 'center', color: palette.muted }}>
                      Nenhum lançamento encontrado neste período.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map(({ tx, runningBalanceCents }, idx) => {
                    const method = accountById.get(tx.accountId);
                    const isDebit = tx.type === 'expense' || tx.type === 'cardPayment';
                    const isCredit = tx.type === 'income';
                    return (
                      <tr
                        key={tx.id}
                        className="ledger-row"
                        style={{
                          background: idx % 2 === 0 ? palette.rowEven : palette.rowOdd,
                          borderBottom: `1px solid ${palette.grid}`,
                        }}
                      >
                        <td className="tabular" style={{ padding: '8px 10px', fontSize: 11.5, color: palette.muted }}>
                          {formatShortDate(tx.date)}
                        </td>
                        <td className="tabular" style={{ padding: '8px 8px', fontSize: 11.5, color: palette.muted }}>
                          {formatDayMonth(tx.dueDate)}
                        </td>
                        <td style={{ padding: '8px 8px' }}>
                          <StatusBadge
                            label={tx.status === 'paid' ? 'PAGO' : tx.status === 'planned' ? 'PREV' : 'PEND'}
                            tone={tx.status === 'paid' ? 'green' : 'amber'}
                            palette={palette}
                            onClick={() => onTogglePaid(tx)}
                            title="Clique para alternar Pago / Pendente"
                          />
                        </td>
                        <td style={{ padding: '8px 10px', fontWeight: 600, color: palette.ink }}>
                          {tx.name}
                          {tx.recurrence === 'monthly' && (
                            <span style={{ fontWeight: 500, color: palette.muted }}> · Mensal</span>
                          )}
                          {tx.installmentCount > 1 && (
                            <span className="tabular" style={{ fontWeight: 600, color: palette.muted }}>
                              {' '}
                              [{tx.installmentNumber}/{tx.installmentCount}]
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '8px 10px', color: palette.muted }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <CategoryIcon category={tx.category} size={13} color={palette.muted} />
                            {tx.category}
                          </span>
                        </td>
                        {/* Column MEIO with neutral left-side icon clearly showing Conta vs Cartão */}
                        <td style={{ padding: '8px 10px', color: palette.ink }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <MethodIcon kind={method?.kind} size={13} color={palette.muted} />
                            <span>{method?.name ?? 'Removido'}</span>
                          </span>
                        </td>
                        <td className="tabular" style={{ padding: '8px 10px', textAlign: 'right', fontWeight: isDebit ? 700 : 400, color: isDebit ? palette.red : palette.muted }}>
                          {isDebit ? formatPlainNumber(tx.amountCents) : '—'}
                        </td>
                        <td className="tabular" style={{ padding: '8px 10px', textAlign: 'right', fontWeight: isCredit ? 700 : 400, color: isCredit ? palette.green : palette.muted }}>
                          {isCredit ? formatPlainNumber(tx.amountCents) : '—'}
                        </td>
                        <td className="tabular" style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: palette.ink }}>
                          {formatPlainNumber(runningBalanceCents)}
                        </td>
                        <td style={{ padding: '8px 8px', textAlign: 'right' }}>
                          <span style={{ display: 'inline-flex', gap: 4 }}>
                            <button
                              type="button"
                              title="Editar lançamento"
                              onClick={() => onEditTx(tx)}
                              className="ledger-icon-btn"
                              style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 4, display: 'inline-flex' }}
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              title="Excluir lançamento"
                              onClick={() => onDeleteTx(tx)}
                              className="ledger-icon-btn ledger-icon-btn--danger"
                              style={{ border: 'none', background: 'transparent', color: palette.muted, cursor: 'pointer', padding: 4, display: 'inline-flex' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Collapsible Bottom Split: 4-Month Projection + Concentration */}
          <div style={{ borderTop: `1px solid ${palette.border}`, background: palette.bg, flexShrink: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 12px',
                background: palette.head,
                borderBottom: showProjections ? `1px solid ${palette.border}` : 'none',
              }}
            >
              <button
                type="button"
                onClick={toggleProjections}
                aria-expanded={showProjections}
                className="ledger-icon-btn"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: palette.ink,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '2px 4px',
                  cursor: 'pointer',
                }}
              >
                {showProjections ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                <span>PROJEÇÃO TRIMESTRAL (4 MESES) & CONCENTRAÇÃO</span>
                <span style={{ fontWeight: 500, color: palette.muted, marginLeft: 4 }}>
                  · {showProjections ? 'Ocultar' : 'Mostrar'}
                </span>
              </button>
              <span className="tabular" style={{ fontSize: 10.5, fontWeight: 700, color: palette.muted }}>
                Total saídas: {formatBrl(dashboard.concentration.totalExpenseCents)}
              </span>
            </div>

            <Collapse in={showProjections} timeout={200} unmountOnExit>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1fr',
                  background: palette.bg,
                }}
              >
                <div style={{ borderRight: `1px solid ${palette.border}` }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
                    <thead>
                      <tr style={{ background: palette.subHead, borderBottom: `1px solid ${palette.grid}`, fontSize: 9.5, color: palette.muted }}>
                        <th style={{ padding: '5px 10px', textAlign: 'left' }}>MÊS</th>
                        <th style={{ padding: '5px 10px', textAlign: 'right' }}>ENTRADAS</th>
                        <th style={{ padding: '5px 10px', textAlign: 'right' }}>SAÍDAS</th>
                        <th style={{ padding: '5px 10px', textAlign: 'right' }}>LÍQUIDO</th>
                        <th style={{ padding: '5px 10px', textAlign: 'right' }}>SALDO FINAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboard.projection4m.map((p, i) => (
                        <tr key={p.monthKey} style={{ background: i % 2 === 0 ? palette.rowEven : palette.rowOdd, borderBottom: `1px solid ${palette.grid}` }}>
                          <td style={{ padding: '6px 10px', fontWeight: 700, color: palette.ink }}>{formatMonthLabel(p.monthKey, true)}</td>
                          <td className="tabular" style={{ padding: '6px 10px', textAlign: 'right', color: palette.green }}>{formatPlainNumber(p.incomeCents)}</td>
                          <td className="tabular" style={{ padding: '6px 10px', textAlign: 'right', color: palette.red }}>{formatPlainNumber(p.expenseCents)}</td>
                          <td className="tabular" style={{ padding: '6px 10px', textAlign: 'right', color: p.netCents >= 0 ? palette.green : palette.red }}>{formatPlainNumber(p.netCents)}</td>
                          <td className="tabular" style={{ padding: '6px 10px', textAlign: 'right', fontWeight: 700, color: palette.blue }}>{formatPlainNumber(p.endBalanceCents)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <div style={{ fontSize: 11.5 }}>
                    {dashboard.concentration.buckets.map((b, i) => (
                      <div key={b.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', background: i % 2 === 0 ? palette.rowEven : palette.rowOdd, borderBottom: `1px solid ${palette.grid}` }}>
                        <span style={{ color: palette.ink }}>{b.label}</span>
                        <span className="tabular" style={{ display: 'inline-flex', gap: 16 }}>
                          <span style={{ color: palette.muted }}>{b.count}</span>
                          <span style={{ color: palette.ink }}>{formatPlainNumber(b.totalCents)}</span>
                          <strong style={{ color: palette.ink, width: 46, textAlign: 'right' }}>{b.percent.toFixed(1)}%</strong>
                        </span>
                      </div>
                    ))}
                    {dashboard.concentration.topCategories.slice(0, 2).map((cat, idx) => (
                      <div key={cat.category} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 12px', background: idx % 2 === 0 ? palette.rowOdd : palette.rowEven, borderBottom: `1px solid ${palette.grid}` }}>
                        <span style={{ fontWeight: 700, color: palette.ink }}>Top {idx + 1}: {cat.category}</span>
                        <span className="tabular" style={{ display: 'inline-flex', gap: 16 }}>
                          <span style={{ color: palette.muted }}>{cat.count}</span>
                          <span style={{ color: palette.ink }}>{formatPlainNumber(cat.totalCents)}</span>
                          <strong style={{ color: palette.blue, width: 46, textAlign: 'right' }}>{cat.percent.toFixed(1)}%</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Collapse>
          </div>
        </div>
      </div>
    </div>
  );
});
