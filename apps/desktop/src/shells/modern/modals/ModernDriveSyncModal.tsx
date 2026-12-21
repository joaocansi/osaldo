import { useState } from 'react';
import { AccountChangeConfirmationError } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernModalFrame, modernFieldStyle } from '../ui/ModernModalFrame';

/** Modern Desktop modal for Google Drive E2EE passphrase & account-change confirmation. */
export function ModernDriveSyncModal({
  p,
  onClose,
  onConnect,
}: {
  p: ModernPalette;
  onClose: () => void;
  onConnect: (passphrase: string, allowAccountChange?: boolean) => Promise<void>;
}) {
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [accountChange, setAccountChange] = useState<{ prev: string; next: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const field = modernFieldStyle(p);

  const runConnect = async (allowChange = false) => {
    if (passphrase.length < 12) {
      setError('A senha de sincronização precisa ter no mínimo 12 caracteres.');
      return;
    }
    if (!allowChange && confirmPassphrase && confirmPassphrase !== passphrase) {
      setError('As senhas informadas não conferem.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onConnect(passphrase, allowChange);
      onClose();
    } catch (err) {
      if (err instanceof AccountChangeConfirmationError) {
        setAccountChange({ prev: err.previousEmail, next: err.nextEmail });
      } else {
        setError(err instanceof Error ? err.message : 'Não foi possível conectar ao Google Drive.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModernModalFrame
      p={p}
      title={accountChange ? 'Confirmar troca de conta Google' : 'Conectar Google Drive (E2EE)'}
      maxWidth={480}
      onClose={onClose}
    >
      {accountChange ? (
        <div style={{ fontSize: 13.5, lineHeight: 1.55, color: p.ink }}>
          Este dispositivo estava conectado a <strong>{accountChange.prev}</strong>, mas você autorizou{' '}
          <strong>{accountChange.next}</strong>. Confirme para vincular e mesclar os dados com esta conta.
        </div>
      ) : (
        <>
          <div style={{ fontSize: 13, lineHeight: 1.5, color: p.muted }}>
            Criptografia ponta a ponta (<strong>Argon2id + AES-256-GCM</strong>) na pasta privada <code>appDataFolder</code>. Compatível com Desktop, Mobile e backups existentes do Flutter.
          </div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Senha de sincronização (mín. 12 caracteres)</span>
            <input
              type="password"
              style={field}
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Escolha ou informe sua senha..."
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Confirmar senha (opcional ao restaurar)</span>
            <input
              type="password"
              style={field}
              value={confirmPassphrase}
              onChange={(e) => setConfirmPassphrase(e.target.value)}
              placeholder="Repita a senha..."
            />
          </label>
        </>
      )}
      {error && <div style={{ fontSize: 12.5, color: p.red, fontWeight: 600 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <ModernButton p={p} label="Cancelar" onClick={onClose} disabled={busy} />
        <ModernButton
          p={p}
          label={
            accountChange
              ? busy ? 'Conectando...' : 'Confirmar e mesclar'
              : busy ? 'Aguardando Google...' : 'Autorizar e sincronizar'
          }
          primary
          disabled={busy}
          onClick={() => void runConnect(Boolean(accountChange))}
        />
      </div>
    </ModernModalFrame>
  );
}
