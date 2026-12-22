import { Terminal } from 'lucide-react';
import { useState } from 'react';
import { saldoApi } from '../../api/bridge';
import type { QueryAnswer } from '../../api/types';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MonthStepper } from '../../components/shared/MonthStepper';
import type { ClassicPalette } from '../../theme/classicTokens';

interface ConsultasTabProps {
  monthKey: string;
  palette: ClassicPalette;
  onChangeMonth: (mk: string) => void;
}

const SUGGESTIONS = [
  'Resumo do mês',
  'Quanto gastei em alimentação?',
  'Como estão as faturas dos cartões?',
  'Situação dos orçamentos',
];

/** Desktop Classic command desk (`Consultas`) — direct data answers, no gimmicks. */
export function ConsultasTab({ monthKey, palette, onChangeMonth }: ConsultasTabProps) {
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState<QueryAnswer | null>(null);

  const run = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setPrompt(clean);
    const res = await saldoApi.runLocalQuery(clean, monthKey);
    setAnswer(res);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.canvas }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, color: palette.ink }}>
          <Terminal size={14} /> CONSULTAS & COMANDO
        </span>
        <MonthStepper monthKey={monthKey} onChangeMonth={onChangeMonth} palette={palette} />
      </div>

      <div style={{ padding: 18, maxWidth: 880, width: '100%', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            display: 'flex',
            gap: 8,
            background: palette.bg,
            border: `1.5px solid ${palette.accentBg}`,
            borderRadius: 4,
            padding: 8,
          }}
        >
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void run(prompt)}
            placeholder="Pergunte sobre seus saldos, categorias, cartões ou metas..."
            className="mono"
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: palette.ink,
              fontSize: 13,
            }}
          />
          <LedgerButton palette={palette} variant="primary" compact onClick={() => void run(prompt)}>
            Consultar ↵
          </LedgerButton>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {SUGGESTIONS.map((s) => (
            <LedgerButton key={s} palette={palette} compact onClick={() => void run(s)}>
              {s}
            </LedgerButton>
          ))}
        </div>

        {answer && (
          <div
            style={{
              background: palette.bg,
              border: `1px solid ${palette.border}`,
              borderRadius: 4,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: palette.blue, letterSpacing: '0.03em' }}>
              {answer.title.toUpperCase()}
            </div>
            {answer.lines.map((line, i) => (
              <div key={i} style={{ fontSize: 13, color: palette.ink, lineHeight: 1.45 }}>
                {line}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
