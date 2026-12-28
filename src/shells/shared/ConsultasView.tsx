import { MessageSquare, Send, Settings, Trash2 } from 'lucide-react';
import { memo, useEffect, useRef, useState } from 'react';
import { saldoApi } from '../../api/bridge';
import type { AiChatMessage, AiSettings } from '../../api/types';
import {
  AI_PROVIDER_PRESETS,
  isLocalAiEndpoint,
  normalizeAiProvider,
} from '../../components/shared/AiProviderPresets';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { MonthStepper } from '../../components/shared/MonthStepper';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { ToolbarDivider } from '../../components/shared/ToolbarDivider';
import { blurActiveElement } from '../../hooks/useMobileViewport';
import type { ClassicPalette } from '../../theme/classicTokens';

interface ConsultasViewProps {
  platform: 'desktop' | 'mobile';
  monthKey: string;
  ai: AiSettings;
  aiHasApiKey: boolean;
  palette: ClassicPalette;
  onChangeMonth?: (mk: string) => void;
  onOpenSettings: () => void;
}

interface ConversationEntry extends AiChatMessage {
  id: string;
  model?: string;
  totalTokens?: number | null;
}

const DESKTOP_STARTERS = [
  'Faça um diagnóstico direto das minhas finanças neste mês',
  'Quais categorias mais pesaram nas minhas saídas e onde posso reduzir?',
  'Como estão as faturas dos meus cartões e o limite disponível?',
  'Analise minha projeção para os próximos meses e riscos no fluxo de caixa',
];

const MOBILE_STARTERS = [
  'Diagnóstico direto das minhas finanças neste mês',
  'Onde estão meus maiores gastos?',
  'Como estão as faturas dos meus cartões?',
  'Situação das minhas metas',
];

/**
 * Unified live AI Consultation view (`Consultas IA`) shared by Desktop and Mobile shells.
 * Connects directly to OpenAI, OpenRouter, or any Custom OpenAI-compatible provider
 * with live financial context built in Rust.
 */
export const ConsultasView = memo(function ConsultasView({
  platform,
  monthKey,
  ai,
  aiHasApiKey,
  palette,
  onChangeMonth,
  onOpenSettings,
}: ConsultasViewProps) {
  const isMobile = platform === 'mobile';
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<ConversationEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const providerKind = normalizeAiProvider(ai.provider, ai.endpoint);
  const providerLabel = AI_PROVIDER_PRESETS[providerKind].label;
  const ready =
    Boolean(ai.endpoint.trim()) &&
    Boolean(ai.model.trim()) &&
    (aiHasApiKey || isLocalAiEndpoint(ai.endpoint));

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const sendMessage = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || loading) return;

    const userEntry: ConversationEntry = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: clean,
    };
    const nextHistory = [...messages, userEntry];
    setMessages(nextHistory);
    setPrompt('');
    setError(null);
    setLoading(true);

    try {
      const apiMessages: AiChatMessage[] = nextHistory.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await saldoApi.askAiAssistant(apiMessages, monthKey);
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          model: res.model,
          totalTokens: res.totalTokens,
        },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  const starters = isMobile ? MOBILE_STARTERS : DESKTOP_STARTERS;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, background: palette.canvas }}>
      {/* Top Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: isMobile ? 'nowrap' : 'wrap',
          gap: 8,
          padding: isMobile ? '8px 12px' : '8px 14px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
          {!isMobile && (
            <>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, color: palette.ink }}>
                <MessageSquare size={14} /> CONSULTAS IA
              </span>
              <ToolbarDivider palette={palette} />
            </>
          )}
          <StatusBadge
            label={
              ready
                ? `${providerLabel.toUpperCase()} · ${ai.model}`
                : isMobile
                  ? 'CONFIGURE A IA'
                  : 'IA NÃO CONFIGURADA'
            }
            tone={ready ? 'green' : 'amber'}
            palette={palette}
          />
          {!isMobile && (
            <LedgerButton palette={palette} compact onClick={onOpenSettings}>
              <Settings size={12} /> Configurar IA
            </LedgerButton>
          )}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: isMobile ? 6 : 8, flexShrink: 0 }}>
          {messages.length > 0 && (
            <>
              <LedgerButton
                palette={palette}
                compact
                aria-label="Limpar conversa"
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
              >
                <Trash2 size={12} /> {!isMobile && 'Limpar conversa'}
              </LedgerButton>
              {!isMobile && onChangeMonth && <ToolbarDivider palette={palette} />}
            </>
          )}
          {isMobile ? (
            <LedgerButton palette={palette} compact onClick={onOpenSettings}>
              <Settings size={12} /> IA
            </LedgerButton>
          ) : (
            onChangeMonth && (
              <MonthStepper monthKey={monthKey} onChangeMonth={onChangeMonth} palette={palette} />
            )
          )}
        </div>
      </div>

      {/* Conversation Thread */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: isMobile ? 12 : 18,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: isMobile ? 10 : 12,
        }}
      >
        {!ready && (
          <div
            style={{
              background: palette.amberBg,
              border: `1px solid ${palette.amberBorder}`,
              borderRadius: 4,
              padding: isMobile ? 10 : '12px 14px',
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'stretch' : 'center',
              justifyContent: 'space-between',
              gap: isMobile ? 8 : 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ fontSize: isMobile ? 12 : 12.5, color: palette.ink, lineHeight: 1.45 }}>
              {isMobile ? (
                <>
                  Configure <strong>OpenAI</strong>, <strong>OpenRouter</strong> ou um provedor{' '}
                  <strong>Customizado</strong> em Configurações para consultar com IA.
                </>
              ) : (
                <>
                  <strong>Provedor de IA pendente:</strong> configure sua chave da{' '}
                  <strong>OpenAI</strong>, <strong>OpenRouter</strong> ou um endpoint{' '}
                  <strong>Customizado</strong> para consultar seus dados financeiros com IA.
                </>
              )}
            </div>
            <LedgerButton palette={palette} variant="primary" compact onClick={onOpenSettings}>
              {!isMobile && <Settings size={12} />}
              {isMobile ? 'Configurar provedor de IA' : 'Ir para Configurações'}
            </LedgerButton>
          </div>
        )}

        {messages.length === 0 ? (
          <div
            style={{
              background: palette.bg,
              border: `1px solid ${palette.border}`,
              borderRadius: 4,
              padding: isMobile ? 12 : 18,
              display: 'flex',
              flexDirection: 'column',
              gap: isMobile ? 10 : 12,
            }}
          >
            <div>
              <div style={{ fontSize: isMobile ? 12.5 : 13, fontWeight: 700, color: palette.ink }}>
                {isMobile ? 'Pergunte sobre suas finanças' : 'Análise financeira assistida por IA'}
              </div>
              {!isMobile && (
                <div style={{ fontSize: 12.5, color: palette.muted, marginTop: 4, lineHeight: 1.45 }}>
                  Faça perguntas livres sobre seus saldos, gastos por categoria, faturas de cartões,
                  metas ou projeções. O resumo do mês selecionado é enviado automaticamente como contexto.
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: isMobile ? 'column' : 'row',
                flexWrap: isMobile ? 'nowrap' : 'wrap',
                gap: 6,
              }}
            >
              {starters.map((q) => (
                <LedgerButton
                  key={q}
                  palette={palette}
                  compact
                  disabled={loading}
                  onClick={() => void sendMessage(q)}
                  style={
                    isMobile
                      ? {
                          width: '100%',
                          whiteSpace: 'normal',
                          textAlign: 'left',
                          justifyContent: 'flex-start',
                          height: 'auto',
                          minHeight: 34,
                          padding: '7px 10px',
                          lineHeight: 1.35,
                        }
                      : undefined
                  }
                >
                  {q}
                </LedgerButton>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className="anim-view"
                style={{
                  background: isUser ? palette.head : palette.bg,
                  border: `1px solid ${isUser ? palette.border : palette.blueBorder}`,
                  borderLeft: isUser ? `1px solid ${palette.border}` : `3px solid ${palette.accentFg}`,
                  borderRadius: 4,
                  padding: isMobile ? '10px 12px' : '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: isMobile ? 4 : 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span
                    style={{
                      fontSize: isMobile ? 9.5 : 10,
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      color: isUser ? palette.muted : palette.blue,
                    }}
                  >
                    {isUser
                      ? 'VOCÊ'
                      : `${isMobile ? 'IA' : 'ANÁLISE IA'} · ${(msg.model || ai.model).toUpperCase()}`}
                  </span>
                  {!isMobile && !isUser && msg.totalTokens && (
                    <span className="tabular" style={{ fontSize: 10.5, color: palette.muted }}>
                      {msg.totalTokens} tokens
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontSize: isMobile ? 12.5 : 13,
                    color: palette.ink,
                    lineHeight: isMobile ? 1.5 : 1.55,
                    whiteSpace: 'pre-wrap',
                    userSelect: 'text',
                  }}
                >
                  {msg.content}
                </div>
              </div>
            );
          })
        )}

        {loading && (
          <div
            style={{
              background: palette.bg,
              border: `1px solid ${palette.border}`,
              borderRadius: 4,
              padding: isMobile ? 10 : '12px 14px',
              fontSize: isMobile ? 12 : 12.5,
              fontWeight: 600,
              color: palette.muted,
            }}
          >
            Consultando {providerLabel}
            {!isMobile ? ` (${ai.model || 'modelo'})` : ''}...
          </div>
        )}

        {error && (
          <div
            style={{
              background: palette.redBg,
              border: `1px solid ${palette.redBorder}`,
              borderRadius: 4,
              padding: isMobile ? 10 : '12px 14px',
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'stretch' : 'center',
              justifyContent: 'space-between',
              gap: isMobile ? 8 : 12,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: isMobile ? 12 : 12.5, color: palette.red, lineHeight: 1.45 }}>
              {error}
            </span>
            <LedgerButton palette={palette} compact onClick={onOpenSettings}>
              Abrir Configurações de IA
            </LedgerButton>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Bottom Prompt Form */}
      <div
        style={{
          padding: isMobile ? '8px 12px' : '10px 18px 14px',
          background: palette.toolbar,
          borderTop: `1px solid ${palette.border}`,
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isMobile) blurActiveElement();
            void sendMessage(prompt);
          }}
          className="ledger-input"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: isMobile ? 6 : 8,
            background: palette.bg,
            border: `1.5px solid ${palette.accentFg}`,
            borderRadius: 4,
            padding: isMobile ? '6px 8px' : 8,
          }}
        >
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={loading}
            enterKeyHint="send"
            autoCapitalize="sentences"
            placeholder={
              isMobile
                ? 'Pergunte à IA sobre suas finanças...'
                : 'Pergunte à IA sobre seus gastos, faturas, metas ou projeções...'
            }
            style={{
              flex: 1,
              minWidth: 0,
              width: '100%',
              minHeight: isMobile ? 34 : undefined,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: palette.ink,
              fontSize: isMobile ? 15 : 13,
            }}
          />
          <LedgerButton
            type="submit"
            palette={palette}
            variant="primary"
            compact
            loading={loading}
            disabled={!prompt.trim()}
          >
            {!loading && <Send size={12} />} {loading ? 'Enviando...' : 'Enviar'}
          </LedgerButton>
        </form>
      </div>
    </div>
  );
});
