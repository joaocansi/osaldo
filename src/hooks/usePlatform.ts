import { useEffect, useState } from 'react';
import { isTauriRuntime } from '../api/bridge';

export type PlatformKind = 'desktop' | 'mobile';

/**
 * Resolves whether to render the Desktop Classic shell or the Mobile Classic shell.
 *
 * Design rule:
 * - On native Desktop (Linux/Windows/macOS inside Tauri), the app ALWAYS stays on
 *   Desktop Classic regardless of window resize (desktop-specific responsiveness).
 * - On Android / iOS (or narrow browser viewports), the app renders Mobile Classic
 *   with smartphone-ergonomic bottom sheets, 48dp touch targets, and voice entry.
 * - Supports `?platform=mobile` or `?platform=desktop` query param for QA inspection.
 */
export function usePlatform(): PlatformKind {
  const detect = (): PlatformKind => {
    if (typeof window === 'undefined') return 'desktop';
    const params = new URLSearchParams(window.location.search);
    const forced = params.get('platform');
    if (forced === 'mobile' || forced === 'desktop') return forced;

    const ua = navigator.userAgent.toLowerCase();
    const isMobileUa = /android|iphone|ipad|ipod/.test(ua);
    if (isMobileUa) return 'mobile';

    // Desktop Tauri windows never flip into mobile UI when resized narrow.
    if (isTauriRuntime()) return 'desktop';
    return window.innerWidth < 768 ? 'mobile' : 'desktop';
  };

  const [platform, setPlatform] = useState<PlatformKind>(detect);

  useEffect(() => {
    const onResize = () => setPlatform(detect());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return platform;
}
