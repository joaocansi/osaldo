import { useEffect, useState } from 'react';
import { FINANCE_CATEGORIES, type FinanceBudget } from '../api/types';
import { DesktopModal } from '../components/desktop/DesktopModal';
import { DesktopSelectField } from '../components/desktop/DesktopSelectField';
import { MobileBottomSheet } from '../components/mobile/MobileBottomSheet';
import { MobileCategorySheet } from '../components/mobile/MobileCategorySheet';
import { LedgerButton } from '../components/shared/LedgerButton';
import { LedgerCurrencyInput } from '../components/shared/LedgerCurrencyInput';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';

interface BudgetModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  editing?: FinanceBudget | null;
  onClose: () => void;
  onSave: (category: string, limitCents: number, id?: string) => Promise<void>;
}

/** Monthly category budget creation / editing modal. */
export function BudgetModal({ open, platform, palette, editing, onClose, onSave }: BudgetModalProps) {
  const isMobile = platform === 'mobile';
  const [category, setCategory] = useState<string>('Alimentação');
  const [limitCents, setLimitCents] = useState(0);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErr(null);
    setCategory(editing?.category ?? 'Alimentação');
    setLimitCents(editing?.limitCents ?? 0);
  }, [open, editing]);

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
        <DesktopSelectField
          label="Categoria"
          value={category}
          options={FINANCE_CATEGORIES.map((c) => ({ value: c, label: c, categoryIcon: c }))}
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
      />
      {err && <div style={{ fontSize: 12, fontWeight: 600, color: palette.red }}>{err}</div>}
    </>
  );

  const footer = (
    <>
      <LedgerButton palette={palette} onClick={onClose} fullWidth={isMobile}>
        Cancelar
      </LedgerButton>
      <LedgerButton palette={palette} variant="primary" onClick={handleSave} fullWidth={isMobile}>
        Salvar meta
      </LedgerButton>
    </>
  );

  return isMobile ? (
    <MobileBottomSheet open={open} title={editing ? 'Editar meta' : 'Nova meta mensal'} onClose={onClose} palette={palette} footer={footer}>
      {body}
    </MobileBottomSheet>
  ) : (
    <DesktopModal open={open} title={editing ? 'Editar meta' : 'Nova meta mensal'} onClose={onClose} palette={palette} width={400} footer={footer}>
      {body}
    </DesktopModal>
  );
}
