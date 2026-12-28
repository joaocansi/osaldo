import { AlertTriangle, Lock } from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { saldoApi } from '../api/bridge';
import { AdaptiveModal } from '../components/shared/AdaptiveModal';
import { LedgerButton } from '../components/shared/LedgerButton';
import { LedgerTextField } from '../components/shared/LedgerTextField';
import { useModalPresence } from '../hooks/useModalPresence';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';

interface DriveSyncModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  onClose: () => void;
  onConnect: (passphrase: string, allowAccountChange?: boolean) => Promise<void>;
}

interface AccountChangePrompt {
  previousEmail: string;
  nextEmail: string;
}

function parseAccountChangeError(message: string): AccountChangePrompt | null {
  const prefix = 'ACCOUNT_CHANGE_REQUIRED|';
  const idx = message.indexOf(prefix);
  if (idx < 0) return null;
  const parts = message.slice(idx + prefix.length).split('|');
  if (parts.length < 2) return null;
  return { previousEmail: parts[0], nextEmail: parts[1] };
}

/** Clean passphrase prompt for Google Drive sync (supports safe account-change confirmation). */
export const DriveSyncModal = memo(function DriveSyncModal(props: DriveSyncModalProps) {
  const present = useModalPresence(props.open);
  if (!present) return null;
  return <DriveSyncModalContent {...props} />;
});

function DriveSyncModalContent({ open, platform, palette, onClose, onConnect }: DriveSyncModalProps) {
  const isMobile = platform === 'mobile';
  const [pass, setPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [accountChange, setAccountChange] = useState<AccountChangePrompt | null>(null);
  const [busy, setBusy] = useState(false);
  const attemptRef = useRef(0);

  // Reset transient error/loading state cleanly whenever the modal is closed or reopened.
  useEffect(() => {
    if (!open) {
      setErr(null);
      setAccountChange(null);
      setBusy(false);
    }
  }, [open]);

  const handleClose = useCallback(() => {
    if (busy) {
      attemptRef.current += 1;
      setBusy(false);
      void saldoApi.cancelGoogleDriveConnect().catch(() => {
        // Ignore cancellation errors if OAuth already completed or wasn't running.
      });
    }
    setErr(null);
    setAccountChange(null);
    onClose();
  }, [busy, onClose]);

  const runConnect = async (allowAccountChange: boolean) => {
    if (busy) return;
    setErr(null);
    if (!allowAccountChange) {
      setAccountChange(null);
    }
    if (pass.length < 12) {
      setErr('A frase-secreta deve ter pelo menos 12 caracteres.');
      return;
    }
    if (pass !== confirm) {
      setErr('As frases-secretas não conferem.');
      return;
    }
    const attemptId = ++attemptRef.current;
    setBusy(true);
    try {
      await onConnect(pass, allowAccountChange);
      if (attemptRef.current !== attemptId) return;
      setPass('');
      setConfirm('');
      setAccountChange(null);
      setBusy(false);
      onClose();
    } catch (e) {
      if (attemptRef.current !== attemptId) return;
      const msg = e instanceof Error ? e.message : String(e);
      const changeReq = parseAccountChangeError(msg);
      if (changeReq) {
        setAccountChange(changeReq);
        setErr(null);
      } else {
        setErr(msg);
      }
      setBusy(false);
    }
  };

  const body = (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: 10,
          borderRadius: 3,
          background: palette.greenBg,
          border: `1px solid ${palette.greenBorder}`,
          fontSize: 12,
          color: palette.green,
        }}
      >
        <Lock size={16} style={{ flexShrink: 0 }} />
        <span>
          Seus dados são protegidos com criptografia ponta a ponta (AES-256) antes de sincronizar com o Google Drive.
        </span>
      </div>

      <LedgerTextField
        label="Frase-secreta de criptografia (mínimo 12 caracteres)"
        type="password"
        autoComplete="new-password"
        enterKeyHint="next"
        value={pass}
        onChange={(e) => setPass(e.target.value)}
        palette={palette}
        tall={isMobile}
        disabled={busy}
      />
      <LedgerTextField
        label="Confirmar frase-secreta"
        type="password"
        autoComplete="new-password"
        enterKeyHint="done"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        palette={palette}
        tall={isMobile}
        disabled={busy}
      />

      {accountChange && !busy && (
        <div
          style={{
            padding: 10,
            borderRadius: 3,
            background: palette.amberBg,
            border: `1px solid ${palette.amberBorder}`,
            fontSize: 12,
            color: palette.amber,
            lineHeight: 1.45,
            display: 'flex',
            gap: 8,
            alignItems: 'flex-start',
          }}
        >
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            Este aparelho estava vinculado a <strong>{accountChange.previousEmail}</strong> e você entrou com{' '}
            <strong>{accountChange.nextEmail}</strong>. Confirme abaixo para trocar a conta e mesclar com segurança.
          </div>
        </div>
      )}

      {busy && (
        <div
          style={{
            padding: 10,
            borderRadius: 3,
            background: palette.blueBg,
            border: `1px solid ${palette.blueBorder}`,
            fontSize: 12,
            color: palette.blue,
            lineHeight: 1.45,
          }}
        >
          Conclua o login na tela do Google. Se fechou a janela sem finalizar, clique em <strong>Cancelar conexão</strong> para tentar novamente.
        </div>
      )}

      {err && <div style={{ fontSize: 12, fontWeight: 600, color: palette.red }}>{err}</div>}
    </>
  );

  const footer = (
    <>
      <LedgerButton
        palette={palette}
        onClick={handleClose}
        fullWidth={isMobile}
        style={isMobile ? { minHeight: 42 } : undefined}
      >
        {busy ? 'Cancelar conexão' : 'Cancelar'}
      </LedgerButton>
      <LedgerButton
        type="submit"
        palette={palette}
        variant="primary"
        disabled={busy}
        fullWidth={isMobile}
        style={isMobile ? { minHeight: 42 } : undefined}
      >
        {busy
          ? 'Conectando...'
          : accountChange
            ? 'Confirmar troca de conta'
            : 'Conectar Google Drive'}
      </LedgerButton>
    </>
  );

  return (
    <AdaptiveModal
      platform={platform}
      open={open}
      title="Sincronização criptografada"
      onClose={handleClose}
      onSubmit={() => void runConnect(Boolean(accountChange))}
      palette={palette}
      width={420}
      footer={footer}
    >
      {body}
    </AdaptiveModal>
  );
}
