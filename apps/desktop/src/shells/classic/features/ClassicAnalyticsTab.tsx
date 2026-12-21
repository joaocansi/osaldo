import { formatBRL } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useAnalytics } from '@saldo/shared-hooks';

/** `Análises` numerical breakdown tab in Ledger Classic Desktop. */
export function ClassicAnalyticsTab({ p }: { p: ClassicPalette }) {
  const { concentration, expenseXRay } = useAnalytics(6);

  return (
    <div style={{ flex: 1, overflow: 'auto', padding: 14, background: p.bg, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ border: `1px solid ${p.border}`, borderRadius: 3 }}>
        <div style={{ padding: '7px 10px', background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 11, fontWeight: 700, color: p.muted }}>
          RAIO-X DE GASTOS (FIXO · PARCELADO · VARIÁVEL)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', padding: 12, gap: 12, fontVariantNumeric: 'tabular-nums' }}>
          <div><div style={{ fontSize: 11, color: p.muted }}>Fixos</div><div style={{ fontSize: 16, fontWeight: 700, color: p.ink }}>{formatBRL(expenseXRay.fixedCents)}</div></div>
          <div><div style={{ fontSize: 11, color: p.muted }}>Parcelados</div><div style={{ fontSize: 16, fontWeight: 700, color: p.blue }}>{formatBRL(expenseXRay.installmentCents)}</div></div>
          <div><div style={{ fontSize: 11, color: p.muted }}>Variáveis</div><div style={{ fontSize: 16, fontWeight: 700, color: p.ink }}>{formatBRL(expenseXRay.variableCents)}</div></div>
        </div>
      </div>
      <div style={{ border: `1px solid ${p.border}`, borderRadius: 3 }}>
        <div style={{ padding: '7px 10px', background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 11, fontWeight: 700, color: p.muted }}>
          CONCENTRAÇÃO DE GASTOS NO MÊS
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
          <tbody>
            {concentration.buckets.map((b) => (
              <tr key={b.label} style={{ borderBottom: `1px solid ${p.grid}` }}>
                <td style={{ padding: '8px 10px', color: p.ink }}>{b.label}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', color: p.muted }}>{b.count} lançamentos</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: p.ink }}>{formatBRL(b.totalCents)}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: p.blue }}>{b.percent.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
