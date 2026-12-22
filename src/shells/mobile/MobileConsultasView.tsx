import { useState } from 'react';
import { saldoApi } from '../../api/bridge';
import type { QueryAnswer } from '../../api/types';
import { LedgerButton } from '../../components/shared/LedgerButton';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileConsultasViewProps {
  monthKey: string;
  palette: ClassicPalette;
}

const QUICK = ['Resumo do mês', 'Quanto gastei em alimentação?', 'Situação dos cartões', 'Orçamentos'];

/** Mobile Classic local command desk (`Consultas`). */
export function MobileConsultasView({ monthKey, palette }: MobileConsultasViewProps) {
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState<QueryAnswer | null>(null);

  const run = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setPrompt(clean);
    setAnswer(await saldoApi.runLocalQuery(clean, monthKey));
  };

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: palette.canvas, padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 6, background: palette.bg, border: `1.5px solid ${palette.accentBg}`, borderRadius: 4, padding: 6 }}>
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void run(prompt)}
          placeholder="Pergunte sobre seus saldos, gastos ou cartões..."
          style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', color: palette.ink, fontSize: 13 }}
        />
        <LedgerButton palette={palette} variant="primary" compact onClick={() => void run(prompt)}>
          Consultar
        </LedgerButton>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {QUICK.map((q) => (
          <LedgerButton key={q} palette={palette} compact onClick={() => void run(q)}>
            {q}
          </LedgerButton>
        ))}
      </div>

      {answer && (
        <div style={{ background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 4, padding: 14, display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: palette.blue }}>{answer.title.toUpperCase()}</div>
          {answer.lines.map((line, i) => (
            <div key={i} style={{ fontSize: 12.5, color: palette.ink, lineHeight: 1.45 }}>
              {line}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
