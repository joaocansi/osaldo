import { Cloud, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppHydrationDto } from '../../api/types';
import { MobileSwitch } from '../../components/mobile/MobileSwitch';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { LedgerTextField } from '../../components/shared/LedgerTextField';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileSettingsViewProps {
  hydration: AppHydrationDto;
  palette: ClassicPalette;
  onBackToMore: () => void;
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
 * Mobile Classic Settings view:
 * - Rendered WITHOUT the month switcher in the header
 * - Uses native-feeling Material Switch for Dark Mode (no Modern toggle)
 * - Mirrors Desktop's exact 3-field AI Provider section (`Endpoint`, `Modelo`, `API Key`)
 * - Uses simple, non-technical copy (mentions AES-256 encryption only)
 */
export function MobileSettingsView({
  hydration,
  palette,
  onBackToMore,
  onToggleTheme,
  onSaveDisplayName,
  onUpdateAiSettings,
  onOpenConnectDrive,
  onSyncNow,
  onDisconnectDrive,
  onFactoryReset,
  onSeedDemoData,
}: MobileSettingsViewProps) {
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
    padding: '8px 12px',
    background: palette.head,
    borderBottom: `1px solid ${palette.border}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: 10,
    fontWeight: 700,
    color: palette.ink,
  } as const;

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: palette.canvas }}>
      <div style={{ padding: '8px 12px', background: palette.head, borderBottom: `1px solid ${palette.border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
        <LedgerButton palette={palette} compact onClick={onBackToMore}>
          ← Menu
        </LedgerButton>
        <span style={{ fontSize: 12, fontWeight: 700, color: palette.ink }}>CONFIGURAÇÕES</span>
      </div>

      <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Aparência */}
        <section style={cardStyle}>
          <div style={headStyle}>APARÊNCIA</div>
          <div style={{ padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: palette.ink }}>Tema escuro</div>
              <div style={{ fontSize: 11, color: palette.muted }}>Alterna entre esquema Claro e Escuro</div>
            </div>
            <MobileSwitch
              checked={palette.dark}
              onToggle={onToggleTheme}
              palette={palette}
              ariaLabel="Alternar tema escuro"
            />
          </div>
        </section>

        {/* Perfil Local */}
        <section style={cardStyle}>
          <div style={headStyle}>PERFIL LOCAL</div>
          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <LedgerTextField
              label="Nome de exibição"
              value={name}
              onChange={(e) => setName(e.target.value)}
              palette={palette}
              tall
            />
            <LedgerButton
              palette={palette}
              variant="primary"
              fullWidth
              onClick={async () => {
                await onSaveDisplayName(name);
                setFeedback('Perfil salvo.');
              }}
            >
              Salvar perfil
            </LedgerButton>
          </div>
        </section>

        {/* Google Drive Sync */}
        <section style={cardStyle}>
          <div style={headStyle}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Cloud size={13} /> GOOGLE DRIVE
            </span>
            <StatusBadge
              label={hydration.sync.connected ? 'CONECTADO' : 'DESCONECTADO'}
              tone={hydration.sync.connected ? 'green' : 'muted'}
              palette={palette}
            />
          </div>
          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {hydration.sync.connected ? (
              <>
                <div style={{ fontSize: 13, fontWeight: 700, color: palette.ink }}>
                  {hydration.sync.accountEmail ?? 'Conta Google conectada'}
                </div>
                <div style={{ fontSize: 11.5, color: palette.muted, lineHeight: 1.45 }}>
                  Seus dados são protegidos com criptografia ponta a ponta (AES-256) entre computador e celular.
                </div>
                {hydration.sync.lastSyncedAt && (
                  <div className="mono" style={{ fontSize: 11, color: palette.green }}>
                    Última sincronização: {hydration.sync.lastSyncedAt}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8 }}>
                  <LedgerButton palette={palette} variant="primary" fullWidth onClick={() => void onSyncNow()}>
                    <RefreshCw size={13} /> Sincronizar
                  </LedgerButton>
                  <LedgerButton palette={palette} fullWidth onClick={() => void onDisconnectDrive()}>
                    Desconectar
                  </LedgerButton>
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 11.5, color: palette.muted, lineHeight: 1.45 }}>
                  Seus dados ficam apenas neste aparelho. Conecte o Google Drive para sincronizar com computador e outros dispositivos usando criptografia ponta a ponta (AES-256).
                </div>
                <LedgerButton palette={palette} variant="primary" fullWidth onClick={onOpenConnectDrive}>
                  <Cloud size={14} /> Conectar Google Drive
                </LedgerButton>
              </>
            )}
          </div>
        </section>

        {/* Provedor de Consultas / IA — EXACT SAME 3-FIELD MODEL AS DESKTOP */}
        <section style={cardStyle}>
          <div style={headStyle}>PROVEDOR DE CONSULTAS / IA</div>
          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <LedgerTextField
              label="Endpoint"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              palette={palette}
              mono
              tall
            />
            <LedgerTextField
              label="Modelo"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              palette={palette}
              mono
              tall
            />
            <LedgerTextField
              label="API Key"
              type="password"
              placeholder={hydration.aiHasApiKey ? '•••••••• (salva com segurança)' : 'sk-...'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              palette={palette}
              mono
              tall
            />
            <LedgerButton
              palette={palette}
              variant="primary"
              fullWidth
              onClick={async () => {
                await onUpdateAiSettings(endpoint, model, apiKey || undefined);
                setApiKey('');
                setFeedback('Provedor de IA salvo.');
              }}
            >
              Salvar IA
            </LedgerButton>
            {hydration.accounts.length === 0 && (
              <LedgerButton palette={palette} fullWidth onClick={() => void onSeedDemoData()}>
                Carregar dados de exemplo
              </LedgerButton>
            )}
          </div>
        </section>

        {/* Zona de Perigo */}
        <section style={{ ...cardStyle, borderColor: palette.red }}>
          <div style={{ ...headStyle, background: palette.redBg, color: palette.red }}>ZONA DE PERIGO</div>
          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 11.5, color: palette.muted }}>
              Apaga todas as contas, cartões, lançamentos e metas salvos neste aparelho.
            </span>
            {confirmReset ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <LedgerButton palette={palette} fullWidth onClick={() => setConfirmReset(false)}>
                  Cancelar
                </LedgerButton>
                <LedgerButton
                  palette={palette}
                  variant="danger"
                  fullWidth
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
              <LedgerButton palette={palette} variant="danger" fullWidth onClick={() => setConfirmReset(true)}>
                Resetar app
              </LedgerButton>
            )}
          </div>
        </section>

        {feedback && <div style={{ fontSize: 12.5, fontWeight: 600, color: palette.green }}>{feedback}</div>}
      </div>
    </div>
  );
}
