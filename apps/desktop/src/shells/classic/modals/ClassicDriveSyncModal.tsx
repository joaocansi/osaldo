import { useState } from 'react';
import { AccountChangeConfirmationError } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicModal } from '../ui/ClassicModal';
import { LedgerButton } from '../ui/LedgerButton';
import { LedgerTextField } from '../ui/LedgerTextField';

/** Sharp Ledger Classic Desktop modal for Google Drive E2EE passphrase & account-change guard. */
export function ClassicDriveSyncModal({
  p,
  onClose,
  onConnect,
}: {
  p: ClassicPalette;
  onClose: () => void;
  onConnect: (passphrase: string, allowAccountChange?: boolean) => Promise<void>;
}) {
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [accountChange, setAccountChange] = useState<{ prev: string; next: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    <ClassicModal
      p={p}
      title={accountChange ? 'Confirmar troca de conta Google' : 'Conectar Google Drive (E2EE)'}
      maxWidth={480}
      onClose={onClose}
      footer={
        accountChange ? (
          <>
            <LedgerButton p={p} label="Cancelar" onClick={onClose} disabled={busy} />
            <LedgerButton p={p} label={busy ? 'Conectando...' : 'Confirmar troca e mesclar'} primary disabled={busy} onClick={() => void runConnect(true)} />
          </>
        ) : (
          <>
            <LedgerButton p={p} label="Cancelar" onClick={onClose} disabled={busy} />
            <LedgerButton p={p} label={busy ? 'Aguardando Google...' : 'Autorizar e sincronizar'} primary disabled={busy} onClick={() => void runConnect(false)} />
          </>
        )
      }
    >
      {accountChange ? (
        <div style={{ fontSize: 12.5, lineHeight: 1.5, color: p.ink }}>
          Este dispositivo estava vinculado a <strong>{accountChange.prev}</strong>, mas você autenticou com{' '}
          <strong>{accountChange.next}</strong>. Deseja prosseguir e mesclar os dados com esta conta?
        </div>
      ) : (
        <>
          <div style={{ fontSize: 12, lineHeight: 1.5, color: p.muted }}>
            Seus dados são criptografados localmente com <strong>Argon2id + AES-256-GCM</strong> antes do envio para a pasta privada <code>appDataFolder</code> (arquivo <code>osaldo-sync-v1.bin</code>). Use a mesma senha em todos os seus dispositivos.
          </div>
          <LedgerTextField
            p={p}
            label="Senha de sincronização (mín. 12 caracteres)"
            type="password"
            value={passphrase}
            onChange={setPassphrase}
            placeholder="Digite uma senha forte..."
          />
          <LedgerTextField
            p={p}
            label="Confirmar senha (opcional se já sincronizado)"
            type="password"
            value={confirmPassphrase}
            onChange={setConfirmPassphrase}
            placeholder="Repita a senha..."
          />
        </>
      )}
      {error && <div style={{ fontSize: 12, color: p.red, fontWeight: 600 }}>{error}</div>}
    </ClassicModal>
  );
}
