/// <reference types="vite/client" />

export interface SaldoDesktopBridge {
  platform: string;
  versions: { electron: string; node: string };
  secrets: {
    get(key: string): Promise<string | null>;
    set(key: string, value: string): Promise<void>;
    delete(key: string): Promise<void>;
  };
  driveAuth: {
    isConfigured(): Promise<boolean>;
    connect(): Promise<{ accessToken: string; accountEmail: string | null }>;
    restore(): Promise<{ accessToken: string; accountEmail: string | null } | null>;
    invalidateCachedSession(): Promise<void>;
    disconnect(): Promise<void>;
  };
}

declare global {
  interface Window {
    saldoDesktop?: SaldoDesktopBridge;
  }
}
