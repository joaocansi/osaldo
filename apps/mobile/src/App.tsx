import { useMemo } from 'react';
import { InMemoryDatabaseAdapter, SaldoStore } from '@saldo/core';
import { SaldoProvider, useSaldo } from '@saldo/shared-hooks';
import { ClassicMobileShell } from './shells/classic/ClassicMobileShell';
import { ModernMobileShell } from './shells/modern/ModernMobileShell';

function MobileShellRouter() {
  const { snapshot } = useSaldo();
  return snapshot.appearance.mobileUiStyle === 'modern'
    ? <ModernMobileShell />
    : <ClassicMobileShell />;
}

/** Root React Native application entry point sharing `@saldo/core`. */
export default function App() {
  const store = useMemo(() => {
    const db = new InMemoryDatabaseAdapter();
    return new SaldoStore(db, 'mobile-rn');
  }, []);

  return (
    <SaldoProvider store={store}>
      <MobileShellRouter />
    </SaldoProvider>
  );
}
