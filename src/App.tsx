import { usePlatform } from './hooks/usePlatform';
import { useSaldoApp } from './hooks/useSaldoApp';
import { DesktopClassicShell } from './shells/desktop/DesktopClassicShell';
import { MobileClassicShell } from './shells/mobile/MobileClassicShell';
import { getClassicPalette } from './theme/classicTokens';

/**
 * Root Saldo application router.
 * Dispatches cleanly between the Desktop Classic Shell and the Mobile Classic Shell
 * while sharing the exact same Rust core via Tauri 2 IPC commands.
 */
export function App() {
  const platform = usePlatform();
  const app = useSaldoApp();
  const palette = getClassicPalette(app.hydration?.appearance.themeMode ?? 'light');

  if (app.loading || !app.hydration || !app.dashboard) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: palette.canvas,
          color: palette.ink,
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        Carregando Saldo...
      </div>
    );
  }

  return platform === 'mobile' ? (
    <MobileClassicShell app={app} palette={palette} />
  ) : (
    <DesktopClassicShell app={app} palette={palette} />
  );
}
