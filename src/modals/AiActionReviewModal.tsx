import LinearProgress from '@mui/material/LinearProgress';
import { Check, CreditCard, Landmark, Sparkles, Target, X } from 'lucide-react';
import { memo, useMemo, useRef, useState } from 'react';
import {
  accountKindLabel,
  formatBrl,
  formatShortDate,
  type AiProposedAction,
  type AiVoicePlanResponse,
  type CreateAccountInput,
  type CreateTransactionInput,
  type FinanceAccount,
} from '../api/types';
import { AdaptiveModal } from '../components/shared/AdaptiveModal';
import { CategoryIcon } from '../components/shared/CategoryIcon';
import { LedgerButton } from '../components/shared/LedgerButton';
import { MethodIcon } from '../components/shared/MethodIcon';
import { StatusBadge, type BadgeTone } from '../components/shared/StatusBadge';
import { useModalPresence } from '../hooks/useModalPresence';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';
import { triggerHaptic } from '../utils/haptics';

interface AiActionReviewModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  plan: AiVoicePlanResponse | null;
  accounts: FinanceAccount[];
  onClose: () => void;
  onCreateTransaction: (input: CreateTransactionInput) => Promise<void>;
  onSaveAccount: (input: CreateAccountInput) => Promise<void>;
  onSaveBudget: (category: string, limitCents: number) => Promise<void>;
  onFinished?: (summary: { confirmed: number; denied: number }) => void;
}

function normalizeName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function resolveAccountIdLive(
  accounts: FinanceAccount[],
  preferredId?: string | null,
  preferredName?: string | null,
  cashOnly = false,
): FinanceAccount | undefined {
  const pool = cashOnly ? accounts.filter((a) => a.kind !== 'card') : accounts;
  if (preferredId) {
    const byId = pool.find((a) => a.id === preferredId);
    if (byId) return byId;
  }
  if (preferredName) {
    const needle = normalizeName(preferredName);
    const exact = pool.find((a) => normalizeName(a.name) === needle);
    if (exact) return exact;
    const partial = pool.find((a) => {
      const candidate = normalizeName(a.name);
      return candidate.includes(needle) || needle.includes(candidate);
    });
    if (partial) return partial;
  }
  return pool[0];
}

function actionBadgeMeta(action: AiProposedAction): { label: string; tone: BadgeTone } {
  switch (action.kind) {
    case 'createAccount':
      return { label: 'NOVA CONTA', tone: 'blue' };
    case 'createCard':
      return { label: 'NOVO CARTÃO', tone: 'blue' };
    case 'createBudget':
      return { label: 'NOVA META', tone: 'amber' };
    case 'createTransaction':
      if (action.type === 'income') return { label: 'RECEITA', tone: 'green' };
      if (action.type === 'transfer') return { label: 'TRANSFERÊNCIA', tone: 'blue' };
      return { label: 'DESPESA', tone: 'red' };
  }
}

/**
 * Sequential `1/N` confirmation queue for AI-interpreted voice actions.
 * Renders as a slide-up `SwipeableDrawer` on Mobile and a centered `Dialog` on Desktop
 * via `AdaptiveModal`. Confirming or denying each item advances smoothly to the next.
 */
export const AiActionReviewModal = memo(function AiActionReviewModal(
  props: AiActionReviewModalProps,
) {
  const present = useModalPresence(props.open);
  const sessionRef = useRef(0);
  const prevOpenRef = useRef(false);
  if (props.open && !prevOpenRef.current) {
    sessionRef.current += 1;
  }
  prevOpenRef.current = props.open;

  if (!present || !props.plan) return null;
  return <AiActionReviewContent key={sessionRef.current} {...props} plan={props.plan} />;
});

function AiActionReviewContent({
  open,
  platform,
  palette,
  plan,
  accounts,
  onClose,
  onCreateTransaction,
  onSaveAccount,
  onSaveBudget,
  onFinished,
}: AiActionReviewModalProps & { plan: AiVoicePlanResponse }) {
  const isMobile = platform === 'mobile';
  const [index, setIndex] = useState(0);
  const [confirmedCount, setConfirmedCount] = useState(0);
  const [deniedCount, setDeniedCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const total = plan.actions.length;
  const current = plan.actions[index] ?? null;

  const advance = (nextConfirmed: number, nextDenied: number) => {
    setErr(null);
    if (index + 1 >= total) {
      onFinished?.({ confirmed: nextConfirmed, denied: nextDenied });
      onClose();
      return;
    }
    setIndex((i) => i + 1);
  };

  const handleDeny = () => {
    if (busy) return;
    triggerHaptic('selection');
    const nextDenied = deniedCount + 1;
    setDeniedCount(nextDenied);
    advance(confirmedCount, nextDenied);
  };

  const handleConfirm = async () => {
    if (!current || busy) return;
    setBusy(true);
    setErr(null);
    try {
      switch (current.kind) {
        case 'createAccount':
          await onSaveAccount({
            name: current.name,
            kind: current.accountKind,
            openingBalanceCents: current.openingBalanceCents,
          });
          break;
        case 'createCard':
          await onSaveAccount({
            name: current.name,
            kind: 'card',
            creditLimitCents: current.creditLimitCents,
            closingDay: current.closingDay,
            dueDay: current.dueDay,
            lastFourDigits: current.lastFourDigits ?? null,
          });
          break;
        case 'createBudget':
          await onSaveBudget(current.category, current.limitCents);
          break;
        case 'createTransaction': {
          const cashOnly = current.type !== 'expense';
          const source = resolveAccountIdLive(
            accounts,
            current.accountId,
            current.accountName,
            cashOnly,
          );
          if (!source) {
            throw new Error(
              current.accountName
                ? `A conta/cartão "${current.accountName}" não está cadastrada. Crie-a primeiro ou negue este item.`
                : 'Nenhuma conta ou cartão cadastrado para registrar este lançamento.',
            );
          }
          let targetId: string | null = null;
          if (current.type === 'transfer') {
            const target = resolveAccountIdLive(
              accounts.filter((a) => a.id !== source.id),
              current.targetAccountId,
              current.targetAccountName,
              true,
            );
            if (!target) {
              throw new Error('Cadastre pelo menos duas contas diferentes para transferir.');
            }
            targetId = target.id;
          }
          await onCreateTransaction({
            name: current.name,
            category: current.type === 'transfer' ? 'Outros' : current.category,
            amountCents: current.amountCents,
            date: current.date,
            type: current.type,
            accountId: source.id,
            targetAccountId: targetId,
            status: current.status,
            notes: current.notes,
            mode: current.mode,
            installmentCount:
              current.mode === 'installment' ? Math.max(2, current.installmentCount) : undefined,
          });
          break;
        }
      }
      triggerHaptic('confirm');
      const nextConfirmed = confirmedCount + 1;
      setConfirmedCount(nextConfirmed);
      advance(nextConfirmed, deniedCount);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const detailRows = useMemo(() => {
    if (!current) return [];
    switch (current.kind) {
      case 'createAccount':
        return [
          { label: 'Nome da conta', value: current.name },
          { label: 'Tipo', value: accountKindLabel(current.accountKind) },
          { label: 'Saldo inicial', value: formatBrl(current.openingBalanceCents), tabular: true },
        ];
      case 'createCard':
        return [
          { label: 'Nome do cartão', value: current.name },
          { label: 'Limite total', value: formatBrl(current.creditLimitCents), tabular: true },
          { label: 'Fechamento', value: `Dia ${current.closingDay}`, tabular: true },
          { label: 'Vencimento', value: `Dia ${current.dueDay}`, tabular: true },
          ...(current.lastFourDigits
            ? [{ label: 'Final', value: `••${current.lastFourDigits}`, tabular: true }]
            : []),
        ];
      case 'createBudget':
        return [
          { label: 'Categoria', value: current.category, cat: current.category },
          { label: 'Teto mensal', value: formatBrl(current.limitCents), tabular: true },
        ];
      case 'createTransaction': {
        const cashOnly = current.type !== 'expense';
        const resolvedAcc = resolveAccountIdLive(
          accounts,
          current.accountId,
          current.accountName,
          cashOnly,
        );
        const resolvedTarget =
          current.type === 'transfer'
            ? resolveAccountIdLive(
                accounts.filter((a) => a.id !== resolvedAcc?.id),
                current.targetAccountId,
                current.targetAccountName,
                true,
              )
            : undefined;

        const statusLabel =
          current.status === 'paid'
            ? current.type === 'income'
              ? 'Recebido'
              : 'Pago'
            : current.status === 'planned'
              ? 'Previsto'
              : 'Pendente';
        const modeLabel =
          current.mode === 'recurring'
            ? 'Fixa mensal (contínua)'
            : current.mode === 'installment'
              ? `Parcelada em ${current.installmentCount}x`
              : 'Única';

        return [
          { label: 'Data', value: formatShortDate(current.date), tabular: true },
          {
            label: current.type === 'transfer' ? 'Conta de origem' : 'Meio de pagamento',
            value: resolvedAcc?.name ?? current.accountName ?? 'Conta padrão',
            methodKind: resolvedAcc?.kind,
          },
          ...(current.type === 'transfer'
            ? [
                {
                  label: 'Conta de destino',
                  value: resolvedTarget?.name ?? current.targetAccountName ?? 'Selecionar conta',
                  methodKind: resolvedTarget?.kind,
                },
              ]
            : [{ label: 'Categoria', value: current.category, cat: current.category }]),
          { label: 'Situação', value: statusLabel },
          { label: 'Repetição', value: modeLabel },
          ...(current.notes ? [{ label: 'Observações', value: current.notes }] : []),
        ];
      }
    }
  }, [current, accounts]);

  if (total === 0 || !current) {
    return (
      <AdaptiveModal
        open={open}
        platform={platform}
        title="Comando por áudio"
        onClose={onClose}
        palette={palette}
        width={460}
        footer={
          <LedgerButton
            palette={palette}
            variant="primary"
            onClick={onClose}
            fullWidth={isMobile}
            className={isMobile ? 'min-h-[42px]' : undefined}
          >
            Fechar
          </LedgerButton>
        }
      >
        <div className="flex flex-col gap-2 rounded border border-saldo-border bg-saldo-toolbar p-3">
          <div className="text-xs font-bold text-saldo-ink">Nenhuma ação identificada</div>
          <div className="text-xs text-saldo-muted">{plan.summary}</div>
          {plan.transcript && (
            <div className="rounded border border-saldo-grid bg-saldo-bg px-2.5 py-2 text-xs italic text-saldo-muted">
              &ldquo;{plan.transcript}&rdquo;
            </div>
          )}
        </div>
      </AdaptiveModal>
    );
  }

  const badge = actionBadgeMeta(current);
  const progressPct = Math.round(((index + 1) / total) * 100);

  const heroTitle =
    current.kind === 'createBudget'
      ? `Meta · ${current.category}`
      : current.name;

  const heroAmount =
    current.kind === 'createAccount'
      ? formatBrl(current.openingBalanceCents)
      : current.kind === 'createCard'
        ? formatBrl(current.creditLimitCents)
        : current.kind === 'createBudget'
          ? formatBrl(current.limitCents)
          : formatBrl(
              current.type === 'income' || current.type === 'transfer'
                ? current.amountCents
                : -current.amountCents,
              current.type === 'income',
            );

  const heroAmountColor =
    current.kind === 'createTransaction'
      ? current.type === 'income'
        ? 'text-saldo-green'
        : current.type === 'transfer'
          ? 'text-saldo-blue'
          : 'text-saldo-red'
      : 'text-saldo-ink';

  const HeroIcon =
    current.kind === 'createAccount'
      ? Landmark
      : current.kind === 'createCard'
        ? CreditCard
        : current.kind === 'createBudget'
          ? Target
          : Sparkles;

  const title = total > 1 ? `Confirmar criação (${index + 1}/${total})` : 'Confirmar criação';

  return (
    <AdaptiveModal
      open={open}
      platform={platform}
      title={title}
      onClose={onClose}
      palette={palette}
      width={480}
      footer={
        <>
          <LedgerButton
            palette={palette}
            variant="secondary"
            disabled={busy}
            onClick={handleDeny}
            fullWidth={isMobile}
            className={isMobile ? 'min-h-[44px]' : undefined}
          >
            <X size={14} /> Negar
          </LedgerButton>
          <LedgerButton
            palette={palette}
            variant="primary"
            loading={busy}
            onClick={() => void handleConfirm()}
            fullWidth={isMobile}
            className={isMobile ? 'min-h-[44px]' : undefined}
          >
            {!busy && <Check size={14} />}
            {busy ? 'Salvando...' : index + 1 < total ? 'Confirmar e próximo' : 'Confirmar'}
          </LedgerButton>
        </>
      }
    >
      {/* Progress & Step Counter */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <span className="tabular rounded-[3px] border border-saldo-accent-bg bg-saldo-accent-bg px-2 py-0.5 text-[11px] font-extrabold text-saldo-accent-ink">
              {index + 1}/{total}
            </span>
            <StatusBadge label={badge.label} tone={badge.tone} palette={palette} />
          </div>
          <span className="text-[11px] font-semibold text-saldo-muted">
            {plan.usedAi ? 'Interpretado pela IA' : 'Interpretação local'}
          </span>
        </div>

        {total > 1 && (
          <LinearProgress
            variant="determinate"
            value={progressPct}
            sx={{
              height: 4,
              borderRadius: '2px',
              bgcolor: palette.grid,
              '& .MuiLinearProgress-bar': { bgcolor: palette.accentBg, borderRadius: '2px' },
            }}
          />
        )}
      </div>

      {/* Transcript Context */}
      {plan.transcript && (
        <div className="rounded-[3px] border border-saldo-grid bg-saldo-toolbar px-2.5 py-1.5 text-[11.5px] text-saldo-muted">
          <span className="font-semibold text-saldo-ink">Áudio:</span> &ldquo;{plan.transcript}&rdquo;
        </div>
      )}

      {/* Hero Summary */}
      <div className="flex items-center justify-between gap-3 rounded border border-saldo-border bg-saldo-head px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-saldo-border bg-saldo-bg text-saldo-accent-fg">
            <HeroIcon size={17} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-saldo-ink">{heroTitle}</div>
            <div className="text-[11px] text-saldo-muted">{plan.summary}</div>
          </div>
        </div>
        <div className={`tabular shrink-0 text-lg font-extrabold ${heroAmountColor}`}>
          {heroAmount}
        </div>
      </div>

      {/* Structured Action Fields */}
      <div className="overflow-hidden rounded-[3px] border border-saldo-border">
        {detailRows.map((row, idx) => (
          <div
            key={row.label}
            className={`flex items-center justify-between gap-3 px-3 py-2 text-[12.5px] ${
              idx % 2 === 0 ? 'bg-saldo-bg' : 'bg-saldo-toolbar'
            } ${idx < detailRows.length - 1 ? 'border-b border-saldo-grid' : ''}`}
          >
            <span className="shrink-0 text-saldo-muted">{row.label}</span>
            <span
              className={`inline-flex items-center gap-1.5 text-right font-semibold text-saldo-ink ${
                row.tabular ? 'tabular' : ''
              }`}
            >
              {'methodKind' in row && row.methodKind && (
                <MethodIcon kind={row.methodKind} size={13} color={palette.muted} />
              )}
              {'cat' in row && row.cat && (
                <CategoryIcon category={row.cat} size={13} color={palette.muted} />
              )}
              <span>{row.value}</span>
            </span>
          </div>
        ))}
      </div>

      {err && <div className="text-xs font-semibold text-saldo-red">{err}</div>}
    </AdaptiveModal>
  );
}
