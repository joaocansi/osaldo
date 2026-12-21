import { useMemo } from 'react';
import { InMemoryDatabaseAdapter, SaldoStore } from '@saldo/core';
import { SaldoProvider, useSaldo } from '@saldo/shared-hooks';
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
