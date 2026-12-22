import { Cloud, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppHydrationDto } from '../../api/types';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { LedgerTextField } from '../../components/shared/LedgerTextField';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface SettingsTabProps {
  hydration: AppHydrationDto;
  palette: ClassicPalette;
  onToggleTheme: () => void;
  onSaveDisplayName: (name: string) => Promise<void>;
  onUpdateAiSettings: (endpoint: string, model: string, apiKey?: string) => Promise<void>;
  onOpenConnectDrive: () => void;
  onSyncNow: () => Promise<void>;
  onDisconnectDrive: () => Promise<void>;
  onFactoryReset: () => Promise<void>;
  onSeedDemoData: () => Promise<void>;
}

/**
 * Desktop Classic Settings tab.
 * Clean Classic-only options (no Modern switcher, no technical jargon — mentions AES-256 only).
 */
export function SettingsTab({
  hydration,
  palette,
  onToggleTheme,
  onSaveDisplayName,
  onUpdateAiSettings,
  onOpenConnectDrive,
  onSyncNow,
  onDisconnectDrive,
  onFactoryReset,
  onSeedDemoData,
}: SettingsTabProps) {
  const [name, setName] = useState(hydration.displayName ?? '');
  const [endpoint, setEndpoint] = useState(hydration.ai.endpoint);
  const [model, setModel] = useState(hydration.ai.model);
  const [apiKey, setApiKey] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setName(hydration.displayName ?? '');
    setEndpoint(hydration.ai.endpoint);
    setModel(hydration.ai.model);
  }, [hydration]);

  const cardStyle = {
    background: palette.bg,
    border: `1px solid ${palette.border}`,
    borderRadius: 4,
    overflow: 'hidden',
  } as const;

  const headStyle = {
    padding: '8px 14px',
    background: palette.head,
    borderBottom: `1px solid ${palette.border}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: 10.5,
    fontWeight: 700,
    color: palette.ink,
  } as const;

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: palette.canvas, padding: 18 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, maxWidth: 1180 }}>
        {/* Left Column: Aparência & Google Drive */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section style={cardStyle}>
            <div style={headStyle}>APARÊNCIA & PERFIL</div>
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: palette.ink }}>Tema de cores</span>
                <LedgerButton palette={palette} compact onClick={onToggleTheme}>
                  {palette.dark ? 'Escuro → Claro' : 'Claro → Escuro'}
                </LedgerButton>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                <LedgerTextField
                  label="Nome de exibição"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  palette={palette}
                />
                <LedgerButton
                  palette={palette}
                  variant="primary"
                  onClick={async () => {
                    await onSaveDisplayName(name);
                    setFeedback('Perfil salvo.');
                  }}
                >
                  Salvar
                </LedgerButton>
              </div>
            </div>
          </section>

          <section style={cardStyle}>
            <div style={headStyle}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Cloud size={14} /> SINCRONIZAÇÃO COM GOOGLE DRIVE
              </span>
              <StatusBadge
                label={hydration.sync.connected ? 'CONECTADO' : 'DESCONECTADO'}
                tone={hydration.sync.connected ? 'green' : 'muted'}
                palette={palette}
              />
            </div>
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {hydration.sync.connected ? (
                <>
                  <div style={{ fontSize: 13, fontWeight: 700, color: palette.ink }}>
                    {hydration.sync.accountEmail ?? 'Conta Google conectada'}
                  </div>
                  <div style={{ fontSize: 12, color: palette.muted, lineHeight: 1.45 }}>
                    Seus dados são protegidos com criptografia ponta a ponta (AES-256) antes de sincronizar entre computador e celular.
                  </div>
                  {hydration.sync.lastSyncedAt && (
                    <div className="mono" style={{ fontSize: 11.5, color: palette.green }}>
                      Última sincronização: {hydration.sync.lastSyncedAt}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <LedgerButton palette={palette} variant="primary" onClick={() => void onSyncNow()}>
                      <RefreshCw size={13} /> Sincronizar agora
                    </LedgerButton>
                    <LedgerButton palette={palette} onClick={() => void onDisconnectDrive()}>
                      Desconectar
                    </LedgerButton>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 12.5, color: palette.muted, lineHeight: 1.45 }}>
                    Seus dados ficam salvos apenas neste dispositivo. Conecte sua conta Google para sincronizar entre computador e celular com criptografia ponta a ponta (AES-256).
                  </div>
                  <div>
                    <LedgerButton palette={palette} variant="primary" onClick={onOpenConnectDrive}>
                      <Cloud size={13} /> Conectar Google Drive
                    </LedgerButton>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: AI Provider & Danger Zone */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section style={cardStyle}>
            <div style={headStyle}>PROVEDOR DE CONSULTAS / IA</div>
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <LedgerTextField
                label="Endpoint"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                palette={palette}
                mono
              />
              <LedgerTextField
                label="Modelo"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                palette={palette}
                mono
              />
              <LedgerTextField
                label="API Key"
                type="password"
                placeholder={hydration.aiHasApiKey ? '•••••••• (salva com segurança)' : 'sk-...'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                palette={palette}
                mono
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                <LedgerButton
                  palette={palette}
                  variant="primary"
                  onClick={async () => {
                    await onUpdateAiSettings(endpoint, model, apiKey || undefined);
                    setApiKey('');
                    setFeedback('Configurações de IA salvas.');
                  }}
                >
                  Salvar IA
                </LedgerButton>
                {hydration.accounts.length === 0 && (
                  <LedgerButton palette={palette} onClick={() => void onSeedDemoData()}>
                    Carregar dados de exemplo
                  </LedgerButton>
                )}
              </div>
            </div>
          </section>

          <section style={{ ...cardStyle, borderColor: palette.red }}>
            <div style={{ ...headStyle, background: palette.redBg, color: palette.red }}>ZONA DE PERIGO</div>
            <div style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ fontSize: 12, color: palette.muted }}>
                Remove todas as contas, cartões, lançamentos e metas armazenados neste dispositivo.
              </span>
              {confirmReset ? (
                <div style={{ display: 'inline-flex', gap: 6 }}>
                  <LedgerButton palette={palette} compact onClick={() => setConfirmReset(false)}>
                    Cancelar
                  </LedgerButton>
                  <LedgerButton
                    palette={palette}
                    variant="danger"
                    compact
                    onClick={async () => {
                      await onFactoryReset();
                      setConfirmReset(false);
                      setFeedback('Aplicativo zerado.');
                    }}
                  >
                    Confirmar
                  </LedgerButton>
                </div>
              ) : (
                <LedgerButton palette={palette} variant="danger" compact onClick={() => setConfirmReset(true)}>
                  Resetar app
                </LedgerButton>
              )}
            </div>
          </section>

          {feedback && (
            <div style={{ fontSize: 12.5, fontWeight: 600, color: palette.green }}>{feedback}</div>
          )}
        </div>
      </div>
    </div>
  );
}
