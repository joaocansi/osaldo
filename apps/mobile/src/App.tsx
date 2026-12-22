import { useEffect, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SaldoStore } from '@saldo/core';
import {
  classicDarkPalette,
  classicLightPalette,
  modernDarkPalette,
  modernLightPalette,
} from '@saldo/design-tokens';
import { SaldoProvider, useSaldo } from '@saldo/shared-hooks';
import { MobileDriveAuthAdapter } from './adapters/mobile-drive-auth';
import { SecureMobileSecretStoreAdapter } from './adapters/mobile-secret-store';
import { PersistentMobileDatabaseAdapter } from './adapters/mobile-storage';
import { ClassicMobileShell } from './shells/classic/ClassicMobileShell';
import { ModernMobileShell } from './shells/modern/ModernMobileShell';
import { MOBILE_UI_VARIANT } from './uiVariant';

function MobileShellRouter() {
  const { snapshot } = useSaldo();
  const isDark = snapshot.appearance.themeMode === 'dark';
  const effectiveStyle =
    MOBILE_UI_VARIANT === 'both'
      ? snapshot.appearance.mobileUiStyle
      : MOBILE_UI_VARIANT;

  // Keep native Android/iOS root window background aligned with active theme & shell.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const rootBg =
      effectiveStyle === 'modern'
        ? isDark
          ? modernDarkPalette.bg
          : modernLightPalette.bg
        : isDark
          ? classicDarkPalette.canvas
          : classicLightPalette.canvas;
    void SystemUI.setBackgroundColorAsync(rootBg).catch(() => {});
  }, [effectiveStyle, isDark]);

  const content =
    effectiveStyle === 'modern' ? <ModernMobileShell /> : <ClassicMobileShell />;

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webBackdrop}>
        <View style={styles.phoneFrame}>{content}</View>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {content}
    </>
  );
}

/**
 * Root React Native entry point:
 * - SafeAreaProvider for Android edge-to-edge & iOS notch insets
 * - Native SQLite persistence (`expo-sqlite`) + Keystore/Keychain (`expo-secure-store`)
 * - Dynamic StatusBar & SystemUI root color sync
 */
export default function App() {
  const store = useMemo(() => {
    const db = new PersistentMobileDatabaseAdapter();
    const secretStore = new SecureMobileSecretStoreAdapter();
    const driveAuth = new MobileDriveAuthAdapter(secretStore);
    return new SaldoStore(db, 'mobile-rn', { driveAuth, secretStore });
  }, []);

  return (
    <SafeAreaProvider>
      <SaldoProvider store={store}>
        <MobileShellRouter />
      </SaldoProvider>
    </SafeAreaProvider>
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
