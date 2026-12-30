import CssBaseline from '@mui/material/CssBaseline';
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import 'dayjs/locale/pt-br';
import { useEffect, useMemo } from 'react';
import { SaldoSplashScreen } from './components/shared/SaldoSplashScreen';
import { useAndroidOAuthBridge } from './hooks/useAndroidOAuthBridge';
import { usePlatform } from './hooks/usePlatform';
import { PrivacyModeProvider } from './hooks/usePrivacyMode';
import { useSaldoApp } from './hooks/useSaldoApp';
import { DesktopClassicShell } from './shells/desktop/DesktopClassicShell';
import { MobileClassicShell } from './shells/mobile/MobileClassicShell';
import { applyPaletteCssVars, getClassicPalette } from './theme/classicTokens';
import { createClassicMuiTheme } from './theme/muiTheme';

const THEME_CACHE_KEY = 'saldo.themeMode';

function getInitialThemeMode(): 'light' | 'dark' {
  try {
    const cached = localStorage.getItem(THEME_CACHE_KEY);
    if (cached === 'dark' || cached === 'light') return cached;
  } catch {
    // Ignore storage access restrictions.
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

/**
 * Root Saldo application router.
 * Provides the global Material UI Classic Ledger ThemeProvider (Light & Calm Dark),
 * `pt-BR` LocalizationProvider for adaptive Date & Month pickers, and a seamless
 * Mid-Century Modern "S Modular" boot splash screen.
 */
export function App() {
  useAndroidOAuthBridge();
  const platform = usePlatform();
  const app = useSaldoApp();
  const themeMode = app.hydration?.appearance.themeMode ?? getInitialThemeMode();
  const palette = getClassicPalette(themeMode);
  const muiTheme = useMemo(() => createClassicMuiTheme(themeMode), [themeMode]);

  useEffect(() => {
    applyPaletteCssVars(palette);
  }, [palette]);

  useEffect(() => {
    const persisted = app.hydration?.appearance.themeMode;
    if (!persisted) return;
    try {
      localStorage.setItem(THEME_CACHE_KEY, persisted);
    } catch {
      // Ignore storage access restrictions.
    }
  }, [app.hydration?.appearance.themeMode]);

  return (
    <StyledEngineProvider enableCssLayer>
      <ThemeProvider theme={muiTheme}>
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="pt-br">
          <PrivacyModeProvider>
            <CssBaseline />
            {app.loading || !app.hydration || !app.dashboard ? (
              <SaldoSplashScreen palette={palette} />
            ) : (
              <div className="anim-view flex h-full w-full flex-col">
                {platform === 'mobile' ? (
                  <MobileClassicShell app={app} palette={palette} />
                ) : (
                  <DesktopClassicShell app={app} palette={palette} />
                )}
              </div>
            )}
          </PrivacyModeProvider>
        </LocalizationProvider>
      </ThemeProvider>
    </StyledEngineProvider>
  );
}
