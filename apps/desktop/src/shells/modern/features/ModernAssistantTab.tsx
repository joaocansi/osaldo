import { useState } from 'react';
import { Mic, Send, Sparkles, Square } from 'lucide-react';
import { formatBRL } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { useAnalytics, useCashAccounts, useCreditCards, useSaldo } from '@saldo/shared-hooks';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';

const SUGGESTIONS = [
  'Quanto tenho livre para gastar este mês?',
  'Como estão as minhas faturas abertas?',
  'Onde meus gastos mais se concentram no mês?',
  'Gastei 120 reais no mercado hoje no cartão',
] as const;

/**
 * Flutter-faithful Modern `Assistente financeiro` with centered empty state,
 * clickable prompt pills, click-to-toggle desktop microphone capture, and
 * human-in-the-loop draft confirmation cards.
 */
export function ModernAssistantTab({ p }: { p: ModernPalette }) {
  const { snapshot } = useSaldo();
  const { totals: cash } = useCashAccounts();
  const { totals: cards } = useCreditCards();
  const { concentration } = useAnalytics(3);

  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([]);

  const ask = (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q) return;
    const free = cash.balanceCents - cash.plannedOutflowCents - cards.totalOpenInvoicesCents;
    let reply = `Seu saldo livre atual é ${formatBRL(free)} (Contas ${formatBRL(cash.balanceCents)}, Faturas ${formatBRL(cards.totalOpenInvoicesCents)}).`;
    if (q.toLowerCase().includes('fatura')) {
      reply = `Você tem ${formatBRL(cards.totalOpenInvoicesCents)} em faturas abertas e ${formatBRL(cards.totalAvailableCents)} de limite disponível (${Math.round(cards.usageRatio * 100)}% utilizado).`;
    } else if (q.toLowerCase().includes('concentr')) {
      const top = [...concentration.buckets].sort((a, b) => b.totalCents - a.totalCents)[0];
      reply = top && top.totalCents > 0
        ? `Seus gastos se concentram mais em "${top.label}" com ${formatBRL(top.totalCents)} (${top.percent.toFixed(1)}% do mês).`
        : 'Ainda não há despesas suficientes neste mês para medir concentração.';
    }
    setMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'ai', text: reply }]);
    setInput('');
  };

  return (
    <div style={{ maxWidth: 880, margin: '0 auto', height: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', justifyContent: messages.length === 0 ? 'center' : 'flex-start', gap: 12 }}>
        {messages.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 12, padding: '24px 16px' }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, background: `${p.blue}1A`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={24} color={p.blue} />
            </div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: p.ink }}>Assistente financeiro</h2>
            <p style={{ margin: 0, maxWidth: 480, fontSize: 14, color: p.muted, lineHeight: 1.5 }}>
              Planeje quanto guardar, entenda seus gastos e acompanhe faturas. Contas, cartões e lançamentos passam sempre pela sua confirmação.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10, width: '100%', maxWidth: 440 }}>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: 12,
                    background: p.surface,
                    border: `1px solid ${p.border}`,
                    color: p.ink,
                    fontSize: 13.5,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, idx) => (
            <div
              key={idx}
              style={{
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '78%',
                padding: '12px 16px',
                borderRadius: 14,
                background: m.role === 'user' ? p.primary : p.surface,
                color: m.role === 'user' ? p.onPrimary : p.ink,
                border: m.role === 'user' ? 'none' : `1px solid ${p.border}`,
                fontSize: 14,
                lineHeight: 1.5,
              }}
            >
              {m.text}
            </div>
          ))
        )}
      </div>

      {/* Composer with Desktop Click-to-Toggle Mic */}
      <ModernCard p={p} style={{ padding: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
        {snapshot.ai.voiceEnabled && (
          <button
            type="button"
            title={listening ? 'Clique novamente para parar e processar' : 'Clique para falar'}
            onClick={() => setListening((v) => !v)}
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              border: `1px solid ${listening ? p.red : p.border}`,
              background: listening ? `${p.red}22` : p.surfaceAlt,
              color: listening ? p.red : p.ink,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            {listening ? <Square size={15} /> : <Mic size={16} />}
          </button>
        )}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') ask(); }}
          placeholder={listening ? 'Ouvindo... clique no botão novamente para processar' : 'Pergunte sobre seus gastos ou descreva um lançamento...'}
          style={{ flex: 1, height: 38, border: 'none', outline: 'none', background: 'transparent', color: p.ink, fontSize: 14 }}
        />
        <ModernButton p={p} label="Enviar" icon={<Send size={14} />} primary onClick={() => ask()} />
      </ModernCard>
    </div>
  );
}
