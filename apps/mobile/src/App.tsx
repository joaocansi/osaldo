import { useMemo } from 'react';
import {
  InMemoryDatabaseAdapter,
  InMemorySecretStore,
  SaldoStore,
} from '@saldo/core';
import { SaldoProvider, useSaldo } from '@saldo/shared-hooks';
import { MobileDriveAuthAdapter } from './adapters/mobile-drive-auth';
import { ClassicMobileShell } from './shells/classic/ClassicMobileShell';
import { ModernMobileShell } from './shells/modern/ModernMobileShell';
import { MOBILE_UI_VARIANT } from './uiVariant';

function MobileShellRouter() {
  const { snapshot } = useSaldo();
  const effectiveStyle =
    MOBILE_UI_VARIANT === 'both'
      ? snapshot.appearance.mobileUiStyle
      : MOBILE_UI_VARIANT;

  return effectiveStyle === 'modern'
    ? <ModernMobileShell />
    : <ClassicMobileShell />;
}

/** Root React Native application entry point sharing `@saldo/core` and E2EE Google Drive Sync. */
export default function App() {
  const store = useMemo(() => {
    const db = new InMemoryDatabaseAdapter();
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
