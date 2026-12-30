import ButtonBase from '@mui/material/ButtonBase';
import { memo } from 'react';
import type { DashboardViewDto } from '../../api/types';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';
import { AdaptiveModal } from '../shared/AdaptiveModal';
import { MethodIcon } from '../shared/MethodIcon';

interface MobilePlanoContasSheetProps {
  open: boolean;
  dashboard: DashboardViewDto;
  selectedAccountId: string | null;
  palette: ClassicPalette;
  onSelectAccount: (id: string | null) => void;
  onClose: () => void;
}

/**
 * Mobile Bottom Sheet for filtering the `Razão` ledger by payment method
 * (`Todos os meios`, Cash Accounts, or Credit Cards).
 */
export const MobilePlanoContasSheet = memo(function MobilePlanoContasSheet({
  open,
  dashboard,
  selectedAccountId,
  palette,
  onSelectAccount,
  onClose,
}: MobilePlanoContasSheetProps) {
  const { maskBrl } = usePrivacyMode();

  const pick = (id: string | null) => {
    triggerHaptic('selection');
    onSelectAccount(id);
    onClose();
  };

  return (
    <AdaptiveModal
      platform="mobile"
      open={open}
      title="Plano de Contas"
      onClose={onClose}
      palette={palette}
    >
      <div className="-m-3">
        <ButtonBase
          type="button"
          onClick={() => pick(null)}
          className={`flex min-h-12 w-full cursor-pointer items-center justify-between border-b border-saldo-grid px-3.5 text-[13px] font-bold text-saldo-ink active:bg-saldo-hover-row ${
            selectedAccountId === null ? 'bg-saldo-blue-bg' : 'bg-saldo-bg'
          }`}
        >
          <span>Todos os meios</span>
          <span className="tabular">{maskBrl(dashboard.availableBalanceCents)}</span>
        </ButtonBase>

        <div className="bg-saldo-head px-3.5 py-1.5 text-[10px] font-bold text-saldo-muted">
          CONTAS (ATIVOS)
        </div>
        {dashboard.accountOverviews.map((ov) => (
          <ButtonBase
            key={ov.account.id}
            type="button"
            onClick={() => pick(ov.account.id)}
            className={`flex min-h-12 w-full cursor-pointer items-center justify-between gap-2.5 border-b border-saldo-grid px-3.5 py-2 text-left text-[13px] text-saldo-ink active:bg-saldo-hover-row ${
              selectedAccountId === ov.account.id ? 'bg-saldo-blue-bg' : 'bg-saldo-bg'
            }`}
          >
            <span className="inline-flex min-w-0 items-center gap-2">
              <MethodIcon kind={ov.account.kind} size={15} color={palette.blue} />
              <strong className="leading-snug">{ov.account.name}</strong>
            </span>
            <span className="tabular whitespace-nowrap font-bold">
              {maskBrl(ov.currentBalanceCents)}
            </span>
          </ButtonBase>
        ))}

        <div className="bg-saldo-head px-3.5 py-1.5 text-[10px] font-bold text-saldo-muted">
          CARTÕES DE CRÉDITO (PASSIVOS)
        </div>
        {dashboard.cardSummaries.map((cs) => (
          <ButtonBase
            key={cs.card.id}
            type="button"
            onClick={() => pick(cs.card.id)}
            className={`flex min-h-12 w-full cursor-pointer items-center justify-between gap-2.5 border-b border-saldo-grid px-3.5 py-2 text-left text-[13px] text-saldo-ink active:bg-saldo-hover-row ${
              selectedAccountId === cs.card.id ? 'bg-saldo-blue-bg' : 'bg-saldo-bg'
            }`}
          >
            <span className="inline-flex min-w-0 items-center gap-2">
              <MethodIcon kind="card" size={15} color={palette.blue} />
              <strong className="leading-snug">{cs.card.name}</strong>
            </span>
            <span
              className={`tabular whitespace-nowrap font-bold ${
                cs.remainingCents > 0 ? 'text-saldo-red' : 'text-saldo-green'
              }`}
            >
              {cs.remainingCents > 0 ? maskBrl(-cs.remainingCents) : maskBrl(0)}
            </span>
          </ButtonBase>
        ))}
      </div>
    </AdaptiveModal>
  );
});
