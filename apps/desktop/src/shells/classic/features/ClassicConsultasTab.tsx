import { useState } from 'react';
import { formatBRL } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useCashAccounts } from '@saldo/shared-hooks';
import { LedgerButton } from '../ui/LedgerButton';

/** `Consultas` direct non-AI-chat command console in Ledger Classic Desktop. */
export function ClassicConsultasTab({ p }: { p: ClassicPalette }) {
  const { totals } = useCashAccounts();
  const [query, setQuery] = useState('');
  const [log, setLog] = useState<Array<{ q: string; a: string }>>([]);

  const run = () => {
    const q = query.trim();
    if (!q) return;
    setLog((prev) => [
      {
        q,
        a: `Consulta local: Saldo disponível atual é ${formatBRL(totals.balanceCents)} (Entradas ${formatBRL(totals.monthIncomeCents)}, Saídas ${formatBRL(totals.monthExpenseCents)}). Configure sua chave de IA em Configurações para linguagem natural completa.`,
      },
      ...prev,
    ]);
    setQuery('');
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: p.bg }}>
      <div style={{ padding: '10px 14px', background: p.toolbar, borderBottom: `1px solid ${p.border}`, display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') run(); }}
          placeholder="Pergunte sobre seus dados ou digite um lançamento…"
          style={{ flex: 1, height: 30, padding: '0 10px', background: p.bg, color: p.ink, border: `1px solid ${p.border}`, borderRadius: 3, fontSize: 12.5, outline: 'none' }}
        />
        <LedgerButton p={p} label="Executar" primary onClick={run} />
        {log.length > 0 && <LedgerButton p={p} label="Limpar" onClick={() => setLog([])} />}
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {log.length === 0 ? (
          <div style={{ color: p.muted, fontSize: 13 }}>Consultas diretas sobre seus dados locais — sem chat visual.</div>
        ) : (
          log.map((item, i) => (
            <div key={i} style={{ padding: 12, border: `1px solid ${p.border}`, borderRadius: 3, background: p.rowOdd }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: p.blue }}>&gt; {item.q}</div>
              <div style={{ fontSize: 12.5, color: p.ink, marginTop: 4 }}>{item.a}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
