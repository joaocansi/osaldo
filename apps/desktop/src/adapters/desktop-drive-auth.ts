import {
  DriveAuthError,
  mapDesktopOAuthError,
  type DriveAuthAdapter,
  type DriveAuthSession,
} from '@saldo/core';

/**
 * Electron renderer `DriveAuthAdapter` delegating loopback OAuth 2.0 + PKCE
 * to the Electron main process via `window.saldoDesktop.driveAuth`.
 */
export class ElectronDriveAuthAdapter implements DriveAuthAdapter {
  async isConfigured(): Promise<boolean> {
    if (!window.saldoDesktop?.driveAuth) return false;
    return window.saldoDesktop.driveAuth.isConfigured();
  }

  async connect(): Promise<DriveAuthSession> {
    if (!window.saldoDesktop?.driveAuth) {
      throw new DriveAuthError(
        'O fluxo OAuth loopback requer o aplicativo desktop Electron (não disponível em navegador isolado).',
      );
    }
    try {
      return await window.saldoDesktop.driveAuth.connect();
    } catch (error) {
      throw mapDesktopOAuthError(error);
    }
  }

  async restore(): Promise<DriveAuthSession | null> {
    if (!window.saldoDesktop?.driveAuth) return null;
    try {
      return await window.saldoDesktop.driveAuth.restore();
    } catch {
      return null;
    }
  }

  async invalidateCachedSession(): Promise<void> {
    await window.saldoDesktop?.driveAuth?.invalidateCachedSession();
  }

  async disconnect(): Promise<void> {
    await window.saldoDesktop?.driveAuth?.disconnect();
  }
}
