import { useState } from 'react';
import { Text } from 'react-native';
import { AccountChangeConfirmationError } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicModalSheet } from '../ui/ClassicModalSheet';
import { ClassicTextField } from '../ui/ClassicTextField';

/** Classic Mobile modal for Google Drive E2EE passphrase & account-change confirmation. */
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
  const [busy, setBusy] = useState(false);
  const [accountChange, setAccountChange] = useState<{ prev: string; next: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runConnect = async (allowChange = false) => {
    if (passphrase.length < 12) {
      setError('A senha precisa ter no mínimo 12 caracteres.');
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
        setError(err instanceof Error ? err.message : 'Erro ao conectar ao Google Drive.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ClassicModalSheet
      p={p}
      visible
      title={accountChange ? 'Confirmar troca de conta' : 'Google Drive (E2EE)'}
      onClose={onClose}
      footer={
        <>
          <ClassicButton p={p} label="Cancelar" compact disabled={busy} onPress={onClose} />
          <ClassicButton
            p={p}
            label={busy ? 'Conectando...' : accountChange ? 'Confirmar troca' : 'Conectar'}
            primary
            compact
            disabled={busy}
            onPress={() => void runConnect(Boolean(accountChange))}
          />
        </>
      }
    >
      {accountChange ? (
        <Text style={{ color: p.ink, fontSize: 13, lineHeight: 19 }}>
          Conta anterior: {accountChange.prev}. Nova conta: {accountChange.next}. Confirma mesclar os dados?
        </Text>
      ) : (
        <>
          <Text style={{ color: p.muted, fontSize: 12, lineHeight: 18 }}>
            Seus dados são criptografados antes de irem para o Google Drive. Use a mesma conta e senha para sincronizar celular e computador.
          </Text>
          <ClassicTextField
            p={p}
            label="Senha de sincronização (mín. 12)"
            value={passphrase}
            onChangeText={setPassphrase}
            placeholder="Digite sua senha..."
            secureTextEntry
          />
        </>
      )}
      {error ? <Text style={{ color: p.red, fontSize: 12, fontWeight: '700' }}>{error}</Text> : null}
    </ClassicModalSheet>
  );
}
