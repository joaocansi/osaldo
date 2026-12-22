import { Lock } from 'lucide-react';
import { useState } from 'react';
import { DesktopModal } from '../components/desktop/DesktopModal';
import { MobileBottomSheet } from '../components/mobile/MobileBottomSheet';
import { LedgerButton } from '../components/shared/LedgerButton';
import { LedgerTextField } from '../components/shared/LedgerTextField';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';

interface DriveSyncModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  onClose: () => void;
  onConnect: (passphrase: string) => Promise<void>;
}

/** Clean passphrase prompt for Google Drive sync (simple human copy, mentions AES-256 only). */
export function DriveSyncModal({ open, platform, palette, onClose, onConnect }: DriveSyncModalProps) {
  const isMobile = platform === 'mobile';
  const [pass, setPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    setErr(null);
    if (pass.length < 12) {
      setErr('A frase-secreta deve ter pelo menos 12 caracteres.');
      return;
    }
    if (pass !== confirm) {
      setErr('As frases-secretas não conferem.');
      return;
    }
    setBusy(true);
    try {
      await onConnect(pass);
      setPass('');
      setConfirm('');
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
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
          border: `1px solid ${palette.green}`,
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
        value={pass}
        onChange={(e) => setPass(e.target.value)}
        palette={palette}
        tall={isMobile}
      />
      <LedgerTextField
        label="Confirmar frase-secreta"
        type="password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        palette={palette}
        tall={isMobile}
      />

      {err && <div style={{ fontSize: 12, fontWeight: 600, color: palette.red }}>{err}</div>}
    </>
  );

  const footer = (
    <>
      <LedgerButton palette={palette} onClick={onClose} fullWidth={isMobile}>
        Cancelar
      </LedgerButton>
      <LedgerButton palette={palette} variant="primary" disabled={busy} onClick={handleSubmit} fullWidth={isMobile}>
        {busy ? 'Conectando...' : 'Conectar Google Drive'}
      </LedgerButton>
    </>
  );

  return isMobile ? (
    <MobileBottomSheet open={open} title="Sincronização criptografada" onClose={onClose} palette={palette} footer={footer}>
      {body}
    </MobileBottomSheet>
  ) : (
    <DesktopModal open={open} title="Sincronização criptografada" onClose={onClose} palette={palette} width={420} footer={footer}>
      {body}
    </DesktopModal>
  );
}
