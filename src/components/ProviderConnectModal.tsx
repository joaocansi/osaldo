'use client';

import { useEffect, useRef, useState } from 'react';
import { ExternalLink, ShieldCheck, X } from 'lucide-react';
import type { ConnectSession } from '@/lib/types';

interface ProviderConnectModalProps {
  session: ConnectSession;
  providerDisplayName: string;
  onSuccess: (externalConnectionId: string) => void;
  onError: (message: string) => void;
  onClose: () => void;
}

/**
 * Modal de iframe genérico para provedores que operam via embed direto + postMessage.
 */
export function ProviderConnectModal({
  session,
  providerDisplayName,
  onSuccess,
  onError,
  onClose,
}: ProviderConnectModalProps) {
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const onCloseRef = useRef(onClose);
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;
  onCloseRef.current = onClose;

  const [statusNote, setStatusNote] = useState(
    'Escolha sua instituição financeira abaixo e siga as etapas de autorização segura.'
  );

  useEffect(() => {
    const allowedOrigin = new URL(session.iframeUrl).origin;

    function handleMessage(event: MessageEvent) {
      if (event.origin !== allowedOrigin) return;

      const raw = event.data;
      if (!raw || typeof raw !== 'object') return;

      const payload = raw as Record<string, unknown>;
      const eventName = String(payload.event ?? payload.type ?? '').toLowerCase();
      const nestedData = (payload.data ?? payload.payload ?? payload) as Record<string, unknown>;
      const itemObj = (nestedData.item ?? payload.item) as { id?: string } | undefined;
      const itemId =
        itemObj?.id ||
        (typeof nestedData.itemId === 'string' ? nestedData.itemId : undefined) ||
        (typeof payload.itemId === 'string' ? payload.itemId : undefined);

      if (eventName.includes('success') && itemId) {
        setStatusNote('Conexão autorizada! Sincronizando suas contas e cartões...');
        onSuccessRef.current(itemId);
        return;
      }

      if (eventName === 'error' || eventName === 'onerror') {
        const message = String(
          (nestedData.message as string | undefined) ||
            (payload.message as string | undefined) ||
            'Não foi possível concluir a conexão com o banco.'
        );
        onErrorRef.current(message);
        return;
      }

      if (eventName === 'close' || eventName === 'onclose') {
        onCloseRef.current();
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [session.iframeUrl]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Conectar banco">
      <div className="modal-card wide">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Conectar banco via {providerDisplayName}</h2>
            <p className="card-subtitle">{statusNote}</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Fechar janela de conexão"
          >
            <X size={22} />
          </button>
        </div>

        <div className="notice notice-info">
          <ShieldCheck size={22} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Conexão segura via Open Finance.</strong> Suas credenciais são inseridas
            diretamente no ambiente oficial do provedor.
          </div>
        </div>

        <div className="connect-iframe-wrap">
          <iframe
            src={session.iframeUrl}
            title={`Widget de conexão ${providerDisplayName}`}
            className="connect-iframe"
            allow="clipboard-write"
          />
        </div>

        <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
          <a
            href={session.iframeUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <ExternalLink size={18} />
            Abrir em nova aba
          </a>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
