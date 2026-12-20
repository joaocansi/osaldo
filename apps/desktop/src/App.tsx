import { useMemo } from 'react';
import { SaldoStore } from '@saldo/core';
import { SaldoProvider, useSaldo } from '@saldo/shared-hooks';
import { PersistentDesktopDatabaseAdapter } from './adapters/desktop-storage';
import { ClassicDesktopShell } from './shells/classic/ClassicDesktopShell';
import { ModernDesktopShell } from './shells/modern/ModernDesktopShell';
import { resolveEffectiveDesktopShell } from './uiVariant';

function DesktopShellRouter() {
  const { snapshot } = useSaldo();
  const shell = resolveEffectiveDesktopShell(snapshot.appearance.desktopUiStyle);
  return shell === 'modern' ? <ModernDesktopShell /> : <ClassicDesktopShell />;
}

/** Root Electron + React application entry point. */
export function App() {
  const store = useMemo(() => {
    const db = new PersistentDesktopDatabaseAdapter();
    return new SaldoStore(db, 'desktop-electron');
  }, []);

  return (
    <SaldoProvider store={store}>
      <DesktopShellRouter />
    </SaldoProvider>
  );
}
