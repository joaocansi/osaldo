import { useMemo } from 'react';
import { SaldoStore } from '@saldo/core';
import { SaldoProvider, useSaldo } from '@saldo/shared-hooks';
import { ElectronDriveAuthAdapter } from './adapters/desktop-drive-auth';
import { ElectronSecretStoreAdapter } from './adapters/desktop-secret-store';
import { PersistentDesktopDatabaseAdapter } from './adapters/desktop-storage';
import { ClassicDesktopShell } from './shells/classic/ClassicDesktopShell';
import { ModernDesktopShell } from './shells/modern/ModernDesktopShell';
import { resolveEffectiveDesktopShell } from './uiVariant';

function DesktopShellRouter() {
  const { snapshot } = useSaldo();
  const shell = resolveEffectiveDesktopShell(snapshot.appearance.desktopUiStyle);
  return shell === 'modern' ? <ModernDesktopShell /> : <ClassicDesktopShell />;
}

/** Root Electron + React application entry point with E2EE Google Drive Sync wired. */
export function App() {
  const store = useMemo(() => {
    const db = new PersistentDesktopDatabaseAdapter();
    const driveAuth = new ElectronDriveAuthAdapter();
    const secretStore = new ElectronSecretStoreAdapter();
    return new SaldoStore(db, 'desktop-electron', { driveAuth, secretStore });
  }, []);

  return (
    <SaldoProvider store={store}>
      <DesktopShellRouter />
    </SaldoProvider>
  );
}
