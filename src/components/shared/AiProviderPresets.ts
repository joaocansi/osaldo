import type { AiProviderKind } from '../../api/types';

export interface AiProviderPreset {
  id: AiProviderKind;
  label: string;
  defaultEndpoint: string;
  defaultModel: string;
  endpointPlaceholder: string;
  modelPlaceholder: string;
  apiKeyPlaceholder: string;
  helperText: string;
}

export const AI_PROVIDER_PRESETS: Record<AiProviderKind, AiProviderPreset> = {
  openai: {
    id: 'openai',
    label: 'OpenAI',
    defaultEndpoint: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4.1-mini',
    endpointPlaceholder: 'https://api.openai.com/v1',
    modelPlaceholder: 'gpt-4.1-mini',
    apiKeyPlaceholder: 'sk-...',
    helperText: 'Integração direta com a API oficial da OpenAI (GPT-4.1 mini, GPT-4o, etc.).',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    defaultEndpoint: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    endpointPlaceholder: 'https://openrouter.ai/api/v1',
    modelPlaceholder: 'openai/gpt-4o-mini ou anthropic/claude-3.5-sonnet',
    apiKeyPlaceholder: 'sk-or-v1-...',
    helperText: 'Acesse modelos da OpenAI, Anthropic, Google e Meta por uma única chave OpenRouter.',
  },
  custom: {
    id: 'custom',
    label: 'Customizado',
    defaultEndpoint: '',
    defaultModel: '',
    endpointPlaceholder: 'http://localhost:11434/v1 ou https://seu-provedor/v1',
    modelPlaceholder: 'llama3.2, deepseek-chat, etc.',
    apiKeyPlaceholder: 'Opcional para endpoints locais (localhost)',
    helperText: 'Qualquer endpoint compatível com OpenAI (Ollama, LM Studio, Groq, DeepSeek ou proxy próprio).',
  },
};

export function normalizeAiProvider(raw: string | undefined, endpoint?: string): AiProviderKind {
  if (raw === 'openai' || raw === 'openrouter' || raw === 'custom') return raw;
  const lower = (endpoint ?? '').toLowerCase();
  if (lower.includes('openrouter')) return 'openrouter';
  if (lower.includes('openai')) return 'openai';
  return 'custom';
}

export function isLocalAiEndpoint(endpoint: string): boolean {
  const lower = endpoint.trim().toLowerCase();
  return (
    lower.includes('://localhost') ||
    lower.includes('://127.0.0.1') ||
    lower.includes('://[::1]') ||
    lower.includes('://0.0.0.0') ||
    lower.includes('.local')
  );
}
