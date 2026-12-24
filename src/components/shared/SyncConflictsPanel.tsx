import { AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { saldoApi } from '../../api/bridge';
import { formatBrl, formatShortDate, type SyncConflictRecord } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';
import { LedgerButton } from './LedgerButton';
import { StatusBadge } from './StatusBadge';

interface SyncConflictsPanelProps {
  conflictCount: number;
  palette: ClassicPalette;
  compact?: boolean;
  onResolve: (conflictId: string, useRemote: boolean) => Promise<void>;
}

interface ConflictSummary {
  title: string;
  detail: string;
}

function summarizeRecord(entityType: string, rawJson: string): ConflictSummary {
  try {
    const obj = JSON.parse(rawJson) as Record<string, unknown>;
    const name = String(obj.name ?? 'Registro');
    if (entityType === 'transaction') {
      const amount = typeof obj.amountCents === 'number' ? formatBrl(obj.amountCents) : '';
      const date = typeof obj.date === 'string' ? formatShortDate(obj.date) : '';
      const status = obj.status === 'paid' ? 'Pago' : 'Pendente';
      return { title: name, detail: [amount, date, status].filter(Boolean).join(' · ') };
    }
    if (entityType === 'account') {
      const bal =
        typeof obj.openingBalanceCents === 'number'
          ? `Saldo inicial ${formatBrl(obj.openingBalanceCents)}`
          : '';
      return { title: name, detail: bal || 'Conta / Cartão' };
    }
    return { title: name, detail: entityType };
  } catch {
    return { title: 'Registro em conflito', detail: entityType };
  }
}

/**
 * Shared Classic Ledger conflict resolution card rendered in Desktop and Mobile Settings
 * whenever two devices edited the same record offline simultaneously.
 */
export function SyncConflictsPanel({
  conflictCount,
  palette,
  compact = false,
  onResolve,
}: SyncConflictsPanelProps) {
  const [conflicts, setConflicts] = useState<SyncConflictRecord[]>([]);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  useEffect(() => {
    if (conflictCount <= 0) {
      setConflicts([]);
      return;
    }
    let active = true;
    void saldoApi.listSyncConflicts().then((list) => {
      if (active) setConflicts(list);
    });
    return () => {
      active = false;
    };
  }, [conflictCount]);

  if (conflicts.length === 0) return null;

  return (
    <section
      style={{
        background: palette.bg,
        border: `1px solid ${palette.amberBorder}`,
        borderRadius: 3,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: compact ? '7px 12px' : '8px 14px',
          background: palette.amberBg,
          borderBottom: `1px solid ${palette.amberBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: compact ? 10 : 11,
          fontWeight: 700,
          color: palette.amber,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <AlertTriangle size={13} /> CONFLITOS DE SINCRONIZAÇÃO ({conflicts.length})
        </span>
        <StatusBadge label="AÇÃO NECESSÁRIA" tone="amber" palette={palette} />
      </div>

      <div style={{ padding: compact ? 12 : 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: compact ? 11.5 : 12, color: palette.muted, lineHeight: 1.45 }}>
          Estes registros foram editados nos dois dispositivos ao mesmo tempo. Escolha qual versão deseja manter:
        </div>

        {conflicts.map((c) => {
          const local = summarizeRecord(c.entityType, c.localJson);
          const remote = summarizeRecord(c.entityType, c.remoteJson);
          const busy = resolvingId === c.id;
          return (
            <div
              key={c.id}
              style={{
                padding: 10,
                borderRadius: 3,
                background: palette.toolbar,
                border: `1px solid ${palette.grid}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: compact ? '1fr' : '1fr 1fr', gap: 8 }}>
                <div style={{ padding: 8, borderRadius: 3, background: palette.bg, border: `1px solid ${palette.grid}` }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.muted }}>ESTE APARELHO</div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: palette.ink, marginTop: 2 }}>{local.title}</div>
                  <div className="tabular" style={{ fontSize: 11, color: palette.muted, marginTop: 1 }}>{local.detail}</div>
                </div>
                <div style={{ padding: 8, borderRadius: 3, background: palette.bg, border: `1px solid ${palette.grid}` }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: palette.blue }}>GOOGLE DRIVE</div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: palette.ink, marginTop: 2 }}>{remote.title}</div>
                  <div className="tabular" style={{ fontSize: 11, color: palette.muted, marginTop: 1 }}>{remote.detail}</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <LedgerButton
                  palette={palette}
                  compact={compact}
                  fullWidth={compact}
                  disabled={busy}
                  onClick={async () => {
                    setResolvingId(c.id);
                    try {
                      await onResolve(c.id, false);
                    } finally {
                      setResolvingId(null);
                    }
                  }}
                >
                  Manter deste aparelho
                </LedgerButton>
                <LedgerButton
                  palette={palette}
                  variant="primary"
                  compact={compact}
                  fullWidth={compact}
                  disabled={busy}
                  onClick={async () => {
                    setResolvingId(c.id);
                    try {
                      await onResolve(c.id, true);
                    } finally {
                      setResolvingId(null);
                    }
                  }}
                >
                  Usar da nuvem
                </LedgerButton>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
