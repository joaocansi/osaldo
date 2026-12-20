import { useState } from 'react';
import {
  CASH_ACCOUNT_KIND_OPTIONS,
  accountKindLabel,
  formatBRL,
  formatShortDate,
} from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import {
  useAgendaView,
  useAnalytics,
  useBudgets,
  useCashAccounts,
  useCreditCards,
  useFixedAndInstallments,
  useLedgerRegister,
  useSaldo,
} from '@saldo/shared-hooks';
import { ALLOWS_UI_SWITCH } from '../../../uiVariant';
import { ModernButton, ModernCard, ModernMonthStepper } from '../ui/ModernPrimitives';

/** Modern `Contas` view with category filters (icons) and full `Transferir` label. */
export function ModernAccountsTab({
  p,
  onNewAccount,
  onTransfer,
}: {
  p: ModernPalette;
  onNewAccount: () => void;
  onTransfer: () => void;
}) {
  const { month, setMonth } = useSaldo();
  const { overviews, filteredOverviews, filterKind, setFilterKind } = useCashAccounts();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, flex: 1, fontSize: 22, color: p.ink }}>Contas</h2>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <ModernButton p={p} label="⇄ Transferir" disabled={overviews.length < 2} onClick={onTransfer} />
        <ModernButton p={p} label="+ Nova conta" primary onClick={onNewAccount} />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <ModernButton p={p} label={`Todas (${overviews.length})`} primary={filterKind === 'all'} onClick={() => setFilterKind('all')} />
        {Object.entries(CASH_ACCOUNT_KIND_OPTIONS).map(([k, lbl]) => (
          <ModernButton key={k} p={p} label={lbl} primary={filterKind === k} onClick={() => setFilterKind(k)} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
        {filteredOverviews.map((o) => (
          <ModernCard key={o.account.id} p={p}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: p.muted }}>{accountKindLabel(o.account.kind)}</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: p.ink, marginTop: 2 }}>{o.account.name}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: p.ink, marginTop: 10, fontVariantNumeric: 'tabular-nums' }}>
              {formatBRL(o.currentBalanceCents)}
            </div>
            <div style={{ fontSize: 12, color: p.blue, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
              Projetado no mês: {formatBRL(o.projectedBalanceCents)}
            </div>
          </ModernCard>
        ))}
      </div>
    </div>
  );
}

/** Modern `Cartões` view using Option 2 rich cards (limit, open invoice, usage bar visible at a glance). */
export function ModernCardsTab({ p, onNewCard }: { p: ModernPalette; onNewCard: () => void }) {
  const { month, setMonth } = useSaldo();
  const { summaries } = useCreditCards();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <h2 style={{ margin: 0, flex: 1, fontSize: 22, color: p.ink }}>Cartões de crédito</h2>
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <ModernButton p={p} label="+ Novo cartão" primary onClick={onNewCard} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 14 }}>
        {summaries.map((s) => {
          const pct = Math.min(100, Math.round(s.usageRatio * 100));
          return (
            <ModernCard key={s.card.id} p={p}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 16, color: p.ink }}>{s.card.name}</strong>
                <span style={{ fontSize: 12, color: p.muted }}>
                  {s.card.lastFourDigits ? `•••• ${s.card.lastFourDigits}` : 'Cartão'}
                </span>
              </div>
              <div style={{ fontSize: 12, color: p.muted, marginTop: 4 }}>
                Fecha dia {s.card.closingDay} · Vence dia {s.card.dueDay}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontVariantNumeric: 'tabular-nums' }}>
                <div>
                  <div style={{ fontSize: 11, color: p.muted }}>Fatura atual</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: p.red }}>{formatBRL(s.remainingCents)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11, color: p.muted }}>Disponível</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: p.green }}>{formatBRL(s.availableLimitCents)}</div>
                </div>
              </div>
              <div style={{ height: 7, borderRadius: 4, background: p.surfaceAlt, marginTop: 12, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: pct >= 80 ? p.red : p.blue }} />
              </div>
              <div style={{ fontSize: 11.5, color: p.muted, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
                Limite {formatBRL(s.card.creditLimitCents)} · {pct}% utilizado
              </div>
            </ModernCard>
          );
        })}
      </div>
    </div>
  );
}

/** Modern `Extrato` with persistent `Lista | Agenda` switcher & click-day date pre-fill. */
export function ModernExtratoTab({
  p,
  onNewTxAtDate,
}: {
  p: ModernPalette;
  onNewTxAtDate: (isoDate?: string) => void;
}) {
  const { month, setMonth } = useSaldo();
  const ledger = useLedgerRegister();
  const agenda = useAgendaView(ledger.monthTransactions);

  const [yearStr, monthStr] = month.split('-');
  const daysInMonth = new Date(Number(yearStr), Number(monthStr), 0).getDate();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, flex: 1, fontSize: 22, color: p.ink }}>Extrato</h2>
        <ModernButton p={p} label="Lista" primary={agenda.viewMode === 'list'} onClick={() => agenda.setViewMode('list')} />
        <ModernButton p={p} label="Agenda" primary={agenda.viewMode === 'agenda'} onClick={() => agenda.setViewMode('agenda')} />
        <ModernMonthStepper p={p} month={month} onChange={setMonth} />
        <ModernButton p={p} label="+ Lançamento" primary onClick={() => onNewTxAtDate(agenda.selectedDate ?? undefined)} />
      </div>

      {agenda.viewMode === 'agenda' ? (
        <ModernCard p={p}>
          <div style={{ fontSize: 12.5, color: p.muted, marginBottom: 12 }}>
            {agenda.selectedDate
              ? `Dia selecionado: ${formatShortDate(agenda.selectedDate)} (novos lançamentos usarão esta data)`
              : 'Clique em um dia para inspecionar lançamentos ou pré-preencher a data'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = String(i + 1).padStart(2, '0');
              const iso = `${month}-${day}`;
              const txs = agenda.byDate.get(iso) ?? [];
              const selected = agenda.selectedDate === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => agenda.setSelectedDate(iso)}
                  style={{
                    minHeight: 72,
                    padding: 8,
                    borderRadius: 10,
                    background: selected ? `${p.blue}1A` : p.surfaceAlt,
                    border: `1px solid ${selected ? p.blue : p.border}`,
                    color: p.ink,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 4,
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 700 }}>{day}</span>
                  {txs.length > 0 && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: p.blue }}>
                      {txs.length} {txs.length === 1 ? 'item' : 'itens'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </ModernCard>
      ) : (
        <ModernCard p={p}>
          {ledger.filtered.length === 0 ? (
            <div style={{ color: p.muted, fontSize: 13 }}>Nenhum lançamento neste mês.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {ledger.filtered.map((tx) => (
                <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: `1px solid ${p.border}` }}>
                  <div>
                    <div style={{ fontWeight: 600, color: p.ink }}>{tx.name}</div>
                    <div style={{ fontSize: 12, color: p.muted }}>{tx.category} · {formatShortDate(tx.date)}</div>
                  </div>
                  <strong style={{ color: tx.type === 'income' ? p.green : p.red, fontVariantNumeric: 'tabular-nums' }}>
                    {tx.type === 'income' ? '+' : '-'}{formatBRL(tx.amountCents)}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </ModernCard>
      )}
    </div>
  );
}

/** Modern `Fixos`, `Orçamentos`, `Análises`, `Assistente`, and `Configurações` views. */
export function ModernPlanningAndSettingsTab({
  p,
  tab,
  onNewBudget,
}: {
  p: ModernPalette;
  tab: 'fixed' | 'budgets' | 'analytics' | 'assistant' | 'settings';
  onNewBudget: () => void;
}) {
  const { snapshot, store } = useSaldo();
  const fixed = useFixedAndInstallments();
  const budgets = useBudgets();
  const analytics = useAnalytics(6);
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([]);

  if (tab === 'fixed') {
    return (
      <ModernCard p={p}>
        <h2 style={{ margin: '0 0 12px', color: p.ink }}>Fixos & Parcelados · {formatBRL(fixed.totalCommittedCents)}</h2>
        {fixed.items.map((tx) => (
          <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: `1px solid ${p.border}` }}>
            <span style={{ color: p.ink, fontWeight: 600 }}>{tx.name}</span>
            <span style={{ color: p.red, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>-{formatBRL(tx.amountCents)}</span>
          </div>
        ))}
      </ModernCard>
    );
  }

  if (tab === 'budgets') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, color: p.ink }}>Orçamentos</h2>
          <ModernButton p={p} label="+ Nova meta" primary onClick={onNewBudget} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {budgets.statuses.map((s) => (
            <ModernCard key={s.budget.id} p={p}>
              <strong style={{ color: p.ink }}>{s.budget.category}</strong>
              <div style={{ fontSize: 13, color: p.muted, marginTop: 6 }}>
                {formatBRL(s.spentCents)} de {formatBRL(s.budget.limitCents)} ({s.usagePercent}%)
              </div>
              <div style={{ height: 7, borderRadius: 4, background: p.surfaceAlt, marginTop: 10, overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, s.usagePercent)}%`, height: '100%', background: s.status === 'exceeded' ? p.red : s.status === 'warning' ? p.amber : p.green }} />
              </div>
            </ModernCard>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'analytics') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <ModernCard p={p}>
          <strong style={{ color: p.ink }}>Raio-X dos gastos</strong>
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
            <div style={{ color: p.ink }}>Fixos: <strong>{formatBRL(analytics.expenseXRay.fixedCents)}</strong></div>
            <div style={{ color: p.ink }}>Parcelados: <strong>{formatBRL(analytics.expenseXRay.installmentCents)}</strong></div>
            <div style={{ color: p.ink }}>Variáveis: <strong>{formatBRL(analytics.expenseXRay.variableCents)}</strong></div>
          </div>
        </ModernCard>
        <ModernCard p={p}>
          <strong style={{ color: p.ink }}>Concentração de gastos no mês</strong>
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
            {analytics.concentration.buckets.map((b) => (
              <div key={b.label} style={{ display: 'flex', justifyContent: 'space-between', color: p.ink }}>
                <span>{b.label}</span>
                <strong>{b.percent.toFixed(1)}%</strong>
              </div>
            ))}
          </div>
        </ModernCard>
      </div>
    );
  }

  if (tab === 'assistant') {
    return (
      <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, color: p.ink }}>Assistente financeiro</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 220 }}>
          {messages.map((m, i) => (
            <div key={i} style={{ padding: 12, borderRadius: 12, background: p.surfaceAlt, color: p.ink, fontSize: 13.5 }}>
              <strong>{m.role === 'user' ? 'Você: ' : 'Saldo: '}</strong>{m.text}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Pergunte sobre seus gastos ou digite um lançamento..."
            style={{ flex: 1, height: 36, borderRadius: 10, padding: '0 12px', background: p.surfaceAlt, color: p.ink, border: `1px solid ${p.border}` }}
          />
          <ModernButton
            p={p}
            label="Enviar"
            primary
            onClick={() => {
              if (!prompt.trim()) return;
              setMessages((prev) => [
                ...prev,
                { role: 'user', text: prompt.trim() },
                { role: 'ai', text: 'Rascunhos e consultas rodam sobre @saldo/core sempre exigindo sua confirmação.' },
              ]);
              setPrompt('');
            }}
          />
        </div>
      </ModernCard>
    );
  }

  return (
    <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 680 }}>
      <h2 style={{ margin: 0, color: p.ink }}>Configurações</h2>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: p.ink }}>Tema de cores</span>
        <ModernButton p={p} label={p.dark ? 'Mudar para Claro' : 'Mudar para Escuro'} onClick={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })} />
      </div>
      {ALLOWS_UI_SWITCH && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: p.ink }}>Interface Desktop</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <ModernButton p={p} label="Classic" primary={snapshot.appearance.desktopUiStyle === 'classic'} onClick={() => void store.updateAppearance({ desktopUiStyle: 'classic' })} />
            <ModernButton p={p} label="Moderna" primary={snapshot.appearance.desktopUiStyle === 'modern'} onClick={() => void store.updateAppearance({ desktopUiStyle: 'modern' })} />
          </div>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: `1px solid ${p.border}` }}>
        <span style={{ color: p.red, fontWeight: 600 }}>Reset de fábrica</span>
        <ModernButton p={p} label="Resetar app" danger onClick={() => void store.factoryReset()} />
      </div>
    </ModernCard>
  );
}
