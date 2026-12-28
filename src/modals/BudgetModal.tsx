import { memo, useRef, useState } from 'react';
import { FINANCE_CATEGORIES, type FinanceBudget } from '../api/types';
import { MobileCategorySheet } from '../components/mobile/MobileCategorySheet';
import { AdaptiveModal } from '../components/shared/AdaptiveModal';
import { AdaptiveSelect } from '../components/shared/AdaptiveSelect';
import { LedgerButton } from '../components/shared/LedgerButton';
import { LedgerCurrencyInput } from '../components/shared/LedgerCurrencyInput';
import { useModalPresence } from '../hooks/useModalPresence';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';

const BUDGET_CATEGORY_OPTIONS = FINANCE_CATEGORIES.map((c) => ({
  value: c,
  label: c,
  categoryIcon: c,
}));

interface BudgetModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  editing?: FinanceBudget | null;
  onClose: () => void;
  onSave: (category: string, limitCents: number, id?: string) => Promise<void>;
}

/** Monthly category budget creation / editing modal. */
export const BudgetModal = memo(function BudgetModal(props: BudgetModalProps) {
  const present = useModalPresence(props.open);
  const sessionRef = useRef(0);
  const prevOpenRef = useRef(false);
  if (props.open && !prevOpenRef.current) {
    sessionRef.current += 1;
  }
  prevOpenRef.current = props.open;

  if (!present) return null;
  return <BudgetModalContent key={sessionRef.current} {...props} />;
});

function BudgetModalContent({ open, platform, palette, editing, onClose, onSave }: BudgetModalProps) {
  const isMobile = platform === 'mobile';
  const [category, setCategory] = useState<string>(() => editing?.category ?? 'Alimentação');
  const [limitCents, setLimitCents] = useState(() => editing?.limitCents ?? 0);
  const [err, setErr] = useState<string | null>(null);

  const handleSave = async () => {
    if (limitCents <= 0) {
      setErr('Informe um teto mensal maior que zero.');
      return;
    }
    try {
      await onSave(category, limitCents, editing?.id);
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  };

  const body = (
    <>
      {isMobile ? (
        <MobileCategorySheet label="Categoria" value={category} onChange={setCategory} palette={palette} />
      ) : (
        <AdaptiveSelect
          platform="desktop"
          label="Categoria"
          value={category}
          options={BUDGET_CATEGORY_OPTIONS}
          onChange={setCategory}
          palette={palette}
        />
      )}
      <LedgerCurrencyInput
        label="Limite mensal (R$) *"
        valueCents={limitCents}
        onChangeCents={setLimitCents}
        palette={palette}
        large={isMobile}
        enterKeyHint="done"
      />
      {err && <div style={{ fontSize: 12, fontWeight: 600, color: palette.red }}>{err}</div>}
    </>
  );

  const footer = (
    <>
      <LedgerButton
        palette={palette}
        onClick={onClose}
        fullWidth={isMobile}
        style={isMobile ? { minHeight: 42 } : undefined}
      >
        Cancelar
      </LedgerButton>
      <LedgerButton
        type="submit"
        palette={palette}
        variant="primary"
        fullWidth={isMobile}
        style={isMobile ? { minHeight: 42 } : undefined}
      >
        Salvar meta
      </LedgerButton>
    </>
  );

  return (
    <AdaptiveModal
      platform={platform}
      open={open}
      title={editing ? 'Editar meta' : 'Nova meta mensal'}
      onClose={onClose}
      onSubmit={() => void handleSave()}
      palette={palette}
      width={400}
      footer={footer}
    >
      {body}
    </AdaptiveModal>
  );
}
