import { useCallback, useSyncExternalStore } from 'react';
import type { DriveSyncState } from '@saldo/core';
import { useSaldo } from './context';

const DISCONNECTED_STATE: DriveSyncState = {
  enabled: false,
  configured: false,
  status: 'disconnected',
  accountEmail: null,
  lastSyncAt: null,
  errorMessage: null,
  needsReconnect: false,
};

const NOOP_SUBSCRIBE = () => () => {};
const GET_FALLBACK = () => DISCONNECTED_STATE;

/**
 * Shared React hook exposing live Google Drive E2EE synchronization state
 * and actions across Classic/Modern Desktop and Classic/Modern Mobile shells.
 */
export function useDriveSync() {
  const { store } = useSaldo();
  const controller = store.sync;

  const state = useSyncExternalStore(
    controller ? controller.subscribe : NOOP_SUBSCRIBE,
    controller ? controller.getState : GET_FALLBACK,
  );

  const connect = useCallback(
    async (passphrase: string, allowAccountChange = false) => {
      if (!controller) {
        throw new Error('Sincronização com Google Drive não inicializada neste ambiente.');
      }
      await controller.connect(passphrase, { allowAccountChange });
    },
    [controller],
  );

  const reconnect = useCallback(async () => {
    if (!controller) return;
    await controller.reconnect();
  }, [controller]);

  const syncNow = useCallback(async () => {
    if (!controller) return;
    await controller.syncNow();
  }, [controller]);

  const disconnect = useCallback(async () => {
    if (!controller) return;
    await controller.disconnect();
  }, [controller]);

  const markLocalChange = useCallback(() => {
    controller?.markLocalChange();
  }, [controller]);

  return {
    ...state,
    available: Boolean(controller),
    connect,
    reconnect,
    syncNow,
    disconnect,
    markLocalChange,
  };
}
