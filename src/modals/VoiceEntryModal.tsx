import { Mic, MicOff, PenLine, Sparkles } from 'lucide-react';
import { memo, useEffect, useState } from 'react';
import { saldoApi } from '../api/bridge';
import {
  formatBrl,
  formatShortDate,
  type AiVoicePlanResponse,
  type CreateTransactionInput,
  type FinanceAccount,
  type VoiceEntryDraft,
} from '../api/types';
import { AdaptiveModal } from '../components/shared/AdaptiveModal';
import { CategoryIcon } from '../components/shared/CategoryIcon';
import { LedgerButton } from '../components/shared/LedgerButton';
import { MethodIcon } from '../components/shared/MethodIcon';
import { StatusBadge } from '../components/shared/StatusBadge';
import { useModalPresence } from '../hooks/useModalPresence';
import type { PlatformKind } from '../hooks/usePlatform';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type { ClassicPalette } from '../theme/classicTokens';

interface VoiceEntryModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  accounts: FinanceAccount[];
  onClose: () => void;
  onConfirmDirect: (input: CreateTransactionInput) => Promise<void>;
  onOpenInForm: (draft: VoiceEntryDraft) => void;
  onReviewAiPlan?: (plan: AiVoicePlanResponse) => void;
}

/**
 * Voice / Microphone quick entry modal:
 * captures spoken Portuguese (with manual typing fallback), parses fields via
 * Rust `parse_voice_entry`, and previews the structured ledger record before saving.
 */
export const VoiceEntryModal = memo(function VoiceEntryModal(props: VoiceEntryModalProps) {
  const present = useModalPresence(props.open);
  if (!present) return null;
  return <VoiceEntryModalContent {...props} />;
});

function VoiceEntryModalContent({
  open,
  platform,
  palette,
  accounts,
  onClose,
  onConfirmDirect,
  onOpenInForm,
  onReviewAiPlan,
}: VoiceEntryModalProps) {
  const isMobile = platform === 'mobile';
  const voice = useVoiceInput();
  const [saving, setSaving] = useState(false);
  const [processingAi, setProcessingAi] = useState(false);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      voice.reset();
      setSaveErr(null);
    }
  }, [open]);

  const matchedAccount = accounts.find((a) => a.id === voice.draft?.accountId);
  const matchedTarget = accounts.find((a) => a.id === voice.draft?.targetAccountId);

  const handleConfirm = async () => {
    if (!voice.draft) return;
    if (voice.draft.amountCents <= 0) {
      setSaveErr('Não foi possível identificar o valor. Ajuste no formulário ou diga o valor.');
      return;
    }
    if (!voice.draft.accountId) {
      setSaveErr('Cadastre ou selecione uma conta/cartão antes de salvar.');
      return;
    }
    setSaving(true);
    setSaveErr(null);
    try {
      await onConfirmDirect({
        name: voice.draft.name,
        category: voice.draft.category,
        amountCents: voice.draft.amountCents,
        date: voice.draft.date,
        type: voice.draft.type,
        accountId: voice.draft.accountId,
        targetAccountId: voice.draft.targetAccountId,
        status: voice.draft.status,
        mode: voice.draft.mode,
        installmentCount: voice.draft.mode === 'installment' ? voice.draft.installmentCount : undefined,
      });
      onClose();
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const body = (
    <>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          padding: '14px 12px',
          background: palette.toolbar,
          border: `1px solid ${palette.border}`,
          borderRadius: 4,
        }}
      >
        <button
          type="button"
          onClick={voice.listening ? voice.stopListening : voice.startListening}
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            border: `2px solid ${voice.listening ? palette.dangerBg : palette.accentBg}`,
            background: voice.listening ? palette.dangerBg : palette.accentBg,
            color: voice.listening ? palette.dangerInk : palette.accentInk,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          {voice.listening ? <MicOff size={26} /> : <Mic size={26} />}
        </button>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: palette.ink }}>
            {voice.listening ? 'Ouvindo... fale o lançamento' : 'Toque no microfone para falar'}
          </div>
          <div style={{ fontSize: 11.5, color: palette.muted, marginTop: 2 }}>
            Ex.: &ldquo;Gastei 85 reais no almoço no Itaú Black&rdquo; ou &ldquo;Aluguel 2400 mensal no Itaú&rdquo;
          </div>
        </div>
      </div>

      <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: palette.muted, textTransform: 'uppercase' }}>
          Transcrição (você pode editar o texto)
        </span>
        <textarea
          rows={2}
          value={voice.transcript}
          onChange={(e) => voice.setTranscript(e.target.value)}
          placeholder="Ex.: Gastei 85,50 no almoço no Itaú Black"
          style={{
            padding: 10,
            borderRadius: 3,
            border: `1px solid ${palette.border}`,
            background: palette.bg,
            color: palette.ink,
            fontSize: 13,
            resize: 'none',
            outline: 'none',
          }}
        />
      </label>

      {voice.draft && (
        <div
          style={{
            padding: 12,
            borderRadius: 4,
            border: `1px solid ${palette.border}`,
            background: palette.head,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: palette.muted }}>PRÉVIA DO LANÇAMENTO</span>
            <StatusBadge
              label={
                voice.draft.type === 'income'
                  ? 'RECEITA'
                  : voice.draft.type === 'transfer'
                    ? 'TRANSFERÊNCIA'
                    : 'DESPESA'
              }
              tone={
                voice.draft.type === 'income'
                  ? 'green'
                  : voice.draft.type === 'transfer'
                    ? 'blue'
                    : 'red'
              }
              palette={palette}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: palette.ink }}>{voice.draft.name}</span>
            <span
              className="tabular"
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: voice.draft.type === 'income' ? palette.green : palette.red,
              }}
            >
              {formatBrl(voice.draft.amountCents)}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 11.5, color: palette.muted }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <CategoryIcon category={voice.draft.category} size={13} color={palette.muted} />
              {voice.draft.category}
            </span>
            {matchedAccount && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <MethodIcon kind={matchedAccount.kind} size={13} color={palette.muted} />
                {matchedAccount.name}
                {matchedTarget ? ` → ${matchedTarget.name}` : ''}
              </span>
            )}
            <span className="tabular">{formatShortDate(voice.draft.date)}</span>
            {voice.draft.mode === 'recurring' && <StatusBadge label="FIXA MENSAL" tone="blue" palette={palette} />}
            {voice.draft.mode === 'installment' && (
              <StatusBadge label={`${voice.draft.installmentCount}x`} tone="amber" palette={palette} />
            )}
          </div>
        </div>
      )}

      {(voice.error || saveErr) && (
        <div style={{ fontSize: 12, fontWeight: 600, color: palette.amber }}>{saveErr ?? voice.error}</div>
      )}
    </>
  );

  const handleProcessWithAi = async () => {
    const text = voice.transcript.trim();
    if (!text || !onReviewAiPlan) return;
    setProcessingAi(true);
    setSaveErr(null);
    try {
      const plan = await saldoApi.processVoiceActions(text);
      onClose();
      onReviewAiPlan(plan);
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : String(e));
    } finally {
      setProcessingAi(false);
    }
  };

  const footer = (
    <>
      {onReviewAiPlan ? (
        <LedgerButton
          palette={palette}
          variant="primary"
          loading={processingAi}
          disabled={!voice.transcript.trim() || saving}
          onClick={() => void handleProcessWithAi()}
          fullWidth={isMobile}
          className={isMobile ? 'min-h-[42px]' : undefined}
        >
          {!processingAi && <Sparkles size={13} />}
          {processingAi ? 'Processando...' : 'Processar com IA'}
        </LedgerButton>
      ) : null}
      <LedgerButton
        palette={palette}
        disabled={!voice.draft || processingAi}
        onClick={() => {
          if (voice.draft) {
            onClose();
            onOpenInForm(voice.draft);
          }
        }}
        fullWidth={isMobile}
        className={isMobile ? 'min-h-[42px]' : undefined}
      >
        <PenLine size={13} /> Ajustar
      </LedgerButton>
      {!onReviewAiPlan && (
        <LedgerButton
          palette={palette}
          variant="primary"
          disabled={!voice.draft || saving}
          onClick={handleConfirm}
          fullWidth={isMobile}
        >
          {saving ? 'Salvando...' : 'Confirmar'}
        </LedgerButton>
      )}
    </>
  );

  return (
    <AdaptiveModal
      platform={platform}
      open={open}
      title="Entrada por voz"
      onClose={onClose}
      palette={palette}
      width={480}
      footer={footer}
    >
      {body}
    </AdaptiveModal>
  );
}
