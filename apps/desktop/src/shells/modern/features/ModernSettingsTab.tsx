import { useState } from 'react';
import { Cloud, Mic, RefreshCw, ShieldAlert, Sparkles, User } from 'lucide-react';
import type { ModernPalette } from '@saldo/design-tokens';
import { useDriveSync, useSaldo } from '@saldo/shared-hooks';
import { ALLOWS_UI_SWITCH } from '../../../uiVariant';
import { ModernDriveSyncModal } from '../modals/ModernDriveSyncModal';
import { ModernButton } from '../ui/ModernButton';
import { ModernCard } from '../ui/ModernCard';

/** Flutter-faithful Modern `Configurações` page with live E2EE Google Drive Sync. */
export function ModernSettingsTab({ p }: { p: ModernPalette }) {
  const { snapshot, store } = useSaldo();
  const sync = useDriveSync();
  const [name, setName] = useState(snapshot.displayName ?? '');
  const [provider, setProvider] = useState(snapshot.ai.provider);
  const [endpoint, setEndpoint] = useState(snapshot.ai.endpoint);
  const [model, setModel] = useState(snapshot.ai.model);
  const [apiKey, setApiKey] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const inputStyle = {
    height: 40,
    padding: '0 12px',
    borderRadius: 11,
    background: p.surfaceAlt,
    color: p.ink,
    border: `1px solid ${p.border}`,
    fontSize: 13.5,
    width: '100%',
    boxSizing: 'border-box' as const,
  };

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: p.ink }}>Configurações</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <strong style={{ fontSize: 15, color: p.ink }}>Aparência & Interface</strong>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: p.ink }}>Tema de cores</div>
                <div style={{ fontSize: 12, color: p.muted }}>Alterna entre Matte Obsidian Escuro e Claro</div>
              </div>
              <ModernButton
                p={p}
                label={p.dark ? 'Escuro → Claro' : 'Claro → Escuro'}
                compact
                onClick={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })}
              />
            </div>
            {ALLOWS_UI_SWITCH && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: `1px solid ${p.border}` }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: p.ink }}>Interface Desktop</div>
                  <div style={{ fontSize: 12, color: p.muted }}>Dados e sync 100% compartilhados entre Classic e Moderna</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <ModernButton p={p} label="Classic" compact primary={snapshot.appearance.desktopUiStyle === 'classic'} onClick={() => void store.updateAppearance({ desktopUiStyle: 'classic' })} />
                  <ModernButton p={p} label="Moderna" compact primary={snapshot.appearance.desktopUiStyle === 'modern'} onClick={() => void store.updateAppearance({ desktopUiStyle: 'modern' })} />
                </div>
              </div>
            )}
          </ModernCard>

          <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <User size={16} color={p.muted} />
              <strong style={{ fontSize: 15, color: p.ink }}>Perfil local</strong>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" />
              <ModernButton
                p={p}
                label="Salvar"
                primary
                onClick={async () => {
                  await store.saveDisplayName(name);
                  setStatusMsg('Nome atualizado.');
                }}
              />
            </div>
          </ModernCard>

          <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cloud size={16} color={p.blue} />
                <strong style={{ fontSize: 15, color: p.ink }}>Sincronização criptografada (Google Drive)</strong>
              </div>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 99,
                  background: sync.status === 'synced' ? `${p.green}1F` : sync.status === 'error' ? `${p.red}1F` : p.surfaceAlt,
                  color: sync.status === 'synced' ? p.green : sync.status === 'error' ? p.red : p.muted,
                }}
              >
                {sync.status === 'synced' ? 'Sincronizado' : sync.status === 'syncing' ? 'Sincronizando…' : sync.status === 'error' ? 'Erro' : sync.enabled ? 'Pendente' : 'Local'}
              </span>
            </div>
            <div style={{ fontSize: 13, color: p.muted, lineHeight: 1.5 }}>
              {sync.enabled
                ? `Conta: ${sync.accountEmail ?? 'Google Drive'}${sync.lastSyncAt ? ` · Último sync: ${new Date(sync.lastSyncAt).toLocaleString('pt-BR')}` : ''}`
                : 'Seus dados ficam apenas neste dispositivo. Conecte sua conta Google para sincronizar com criptografia entre computador e celular, nas interfaces Classic e Moderna.'}
            </div>
            {!sync.configured && !sync.enabled && (
              <div style={{ fontSize: 12, color: p.amber }}>
                Defina <code>GOOGLE_DESKTOP_CLIENT_ID</code> em <code>.env.local</code> na raiz do projeto para habilitar o login com o Google.
              </div>
            )}
            {sync.errorMessage && (
              <div style={{ fontSize: 12.5, color: p.red, fontWeight: 600 }}>{sync.errorMessage}</div>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {!sync.enabled ? (
                <ModernButton p={p} label="Conectar Google Drive" primary onClick={() => setSyncModalOpen(true)} />
              ) : (
                <>
                  {sync.needsReconnect ? (
                    <ModernButton p={p} label="Reconectar conta" primary onClick={() => void sync.reconnect()} />
                  ) : (
                    <ModernButton
                      p={p}
                      label={sync.status === 'syncing' ? 'Sincronizando…' : 'Sincronizar agora'}
                      icon={<RefreshCw size={14} />}
                      primary
                      disabled={sync.status === 'syncing'}
                      onClick={() => void sync.syncNow()}
                    />
                  )}
                  <ModernButton p={p} label="Desconectar" danger onClick={() => void sync.disconnect()} />
                </>
              )}
            </div>
          </ModernCard>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ModernCard p={p} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={16} color={p.blue} />
              <strong style={{ fontSize: 15, color: p.ink }}>Provedor de IA & Voz</strong>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['openai', 'openrouter', 'custom'] as const).map((pr) => (
                <ModernButton
                  key={pr}
                  p={p}
                  label={pr === 'openai' ? 'OpenAI' : pr === 'openrouter' ? 'OpenRouter' : 'Custom'}
                  compact
                  primary={provider === pr}
                  onClick={() => {
                    setProvider(pr);
                    if (pr === 'openai') {
                      setEndpoint('https://api.openai.com/v1');
                      setModel('gpt-4.1-mini');
                    } else if (pr === 'openrouter') {
                      setEndpoint('https://openrouter.ai/api/v1');
                    }
                  }}
                />
              ))}
            </div>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Endpoint</span>
              <input style={inputStyle} value={endpoint} onChange={(e) => setEndpoint(e.target.value)} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>Modelo</span>
              <input style={inputStyle} value={model} onChange={(e) => setModel(e.target.value)} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>API Key</span>
              <input type="password" style={inputStyle} value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-..." />
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <ModernButton
                p={p}
                label="Salvar IA"
                primary
                onClick={async () => {
                  await store.updateAISettings({ provider, endpoint, model });
                  setStatusMsg('Configurações de IA salvas.');
                }}
              />
              <ModernButton
                p={p}
                label={snapshot.ai.voiceEnabled ? 'Voz: Ativada' : 'Voz: Desativada'}
                icon={<Mic size={14} />}
                onClick={() => void store.updateAISettings({ voiceEnabled: !snapshot.ai.voiceEnabled })}
              />
            </div>
            {statusMsg && <span style={{ fontSize: 12.5, color: p.green }}>{statusMsg}</span>}
          </ModernCard>

          <ModernCard p={p} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderColor: `${p.red}44` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldAlert size={18} color={p.red} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: p.ink }}>Reset de fábrica</div>
                <div style={{ fontSize: 12, color: p.muted }}>Remove permanentemente todos os dados locais.</div>
              </div>
            </div>
            <ModernButton p={p} label="Resetar app" danger onClick={() => void store.factoryReset()} />
          </ModernCard>
        </div>
      </div>
      {syncModalOpen && (
        <ModernDriveSyncModal
          p={p}
          onClose={() => setSyncModalOpen(false)}
          onConnect={(pass, allow) => sync.connect(pass, allow)}
        />
      )}
    </div>
  );
}
