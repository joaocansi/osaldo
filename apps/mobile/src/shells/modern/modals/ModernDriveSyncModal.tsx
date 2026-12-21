import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { AccountChangeConfirmationError } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernModalSheet } from '../ui/ModernModalSheet';

/** Modern Mobile modal sheet for Google Drive E2EE passphrase & account-change confirmation. */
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
    <ModernModalSheet
      p={p}
      visible
      title={accountChange ? 'Troca de conta Google' : 'Conectar Google Drive'}
      onClose={onClose}
    >
      {accountChange ? (
        <Text style={{ color: p.ink, fontSize: 13.5, lineHeight: 20 }}>
          Este dispositivo estava em {accountChange.prev}, mas você autenticou com {accountChange.next}. Deseja continuar e mesclar?
        </Text>
      ) : (
        <>
          <Text style={{ color: p.muted, fontSize: 13, lineHeight: 19 }}>
            Seus dados são criptografados antes de irem para o seu Google Drive. Use a mesma conta Google e a mesma senha para sincronizar entre celular e computador.
          </Text>
          <TextInput
            value={passphrase}
            onChangeText={setPassphrase}
            secureTextEntry
            placeholder="Senha de sincronização (mín. 12 caracteres)"
            placeholderTextColor={p.muted}
            style={[styles.input, { backgroundColor: p.surfaceAlt, borderColor: p.border, color: p.ink }]}
          />
        </>
      )}
      {error ? <Text style={{ color: p.red, fontSize: 12.5, fontWeight: '700' }}>{error}</Text> : null}
      <View style={styles.footer}>
        <ModernButton p={p} label="Cancelar" compact disabled={busy} onPress={onClose} />
        <ModernButton
          p={p}
          label={busy ? 'Conectando...' : accountChange ? 'Confirmar' : 'Autorizar e sincronizar'}
          primary
          compact
          disabled={busy}
          onPress={() => void runConnect(Boolean(accountChange))}
        />
      </View>
    </ModernModalSheet>
  );
}

const styles = StyleSheet.create({
  input: { height: 42, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 13.5 },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
});
