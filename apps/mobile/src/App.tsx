import { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { InMemorySecretStore, SaldoStore } from '@saldo/core';
import { SaldoProvider, useSaldo } from '@saldo/shared-hooks';
import { MobileDriveAuthAdapter } from './adapters/mobile-drive-auth';
import { PersistentMobileDatabaseAdapter } from './adapters/mobile-storage';
import { ClassicMobileShell } from './shells/classic/ClassicMobileShell';
import { ModernMobileShell } from './shells/modern/ModernMobileShell';
import { MOBILE_UI_VARIANT } from './uiVariant';

function MobileShellRouter() {
  const { snapshot } = useSaldo();
  const effectiveStyle =
    MOBILE_UI_VARIANT === 'both'
      ? snapshot.appearance.mobileUiStyle
      : MOBILE_UI_VARIANT;

  const content =
    effectiveStyle === 'modern' ? <ModernMobileShell /> : <ClassicMobileShell />;

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webBackdrop}>
        <View style={styles.phoneFrame}>{content}</View>
      </View>
    );
  }
  return content;
}

/** Root React Native application entry point sharing `@saldo/core` and E2EE Google Drive Sync. */
export default function App() {
  const store = useMemo(() => {
    const db = new PersistentMobileDatabaseAdapter();
    const secretStore = new InMemorySecretStore();
    const driveAuth = new MobileDriveAuthAdapter(secretStore);
    return new SaldoStore(db, 'mobile-rn', { driveAuth, secretStore });
  }, []);

  return (
    <SaldoProvider store={store}>
      <MobileShellRouter />
    </SaldoProvider>
  );
}

const styles = StyleSheet.create({
  webBackdrop: {
    flex: 1,
    minHeight: '100%' as unknown as number,
    backgroundColor: '#0A0C10',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  phoneFrame: {
    width: '100%',
    maxWidth: 420,
    flex: 1,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#232A36',
  },
});
