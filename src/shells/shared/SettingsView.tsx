import Alert from '@mui/material/Alert';
import LinearProgress from '@mui/material/LinearProgress';
import Snackbar from '@mui/material/Snackbar';
import Switch from '@mui/material/Switch';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { Cloud, RefreshCw } from 'lucide-react';
import { memo, useEffect, useState } from 'react';
import type { AiProviderKind, AppHydrationDto, SyncPhase } from '../../api/types';
import {
  AI_PROVIDER_PRESETS,
  normalizeAiProvider,
} from '../../components/shared/AiProviderPresets';
import { LedgerButton } from '../../components/shared/LedgerButton';
import { LedgerTextField } from '../../components/shared/LedgerTextField';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { SyncConflictsPanel } from '../../components/shared/SyncConflictsPanel';
import { handleAdaptiveFormKeyDown } from '../../hooks/useFormNavigation';
import { blurActiveElement } from '../../hooks/useMobileViewport';
import type { ClassicPalette } from '../../theme/classicTokens';

interface SettingsViewProps {
  platform: 'desktop' | 'mobile';
  hydration: AppHydrationDto;
  palette: ClassicPalette;
  onToggleTheme: () => void;
  onSaveDisplayName: (name: string) => Promise<void>;
  onUpdateAiSettings: (
    provider: AiProviderKind,
    endpoint: string,
    model: string,
    apiKey?: string,
    clearApiKey?: boolean,
  ) => Promise<void>;
  onOpenConnectDrive: () => void;
  onSyncNow: () => Promise<void>;
  onSetAutoSync: (enabled: boolean) => Promise<void>;
  onResolveConflict: (conflictId: string, useRemote: boolean) => Promise<void>;
  onDisconnectDrive: () => Promise<void>;
  onFactoryReset: () => Promise<void>;
  syncPhase: SyncPhase;
}

/**
 * Unified adaptive Settings view shared by Desktop and Mobile shells.
 * Renders a centered 2-column grid on Desktop and a compact full-width stack on Mobile,
 * keeping all theme, profile, Google Drive E2EE sync, AI provider, and Danger Zone logic
 * in a single source of truth.
 */
export const SettingsView = memo(function SettingsView({
  platform,
  hydration,
  palette,
  onToggleTheme,
  onSaveDisplayName,
  onUpdateAiSettings,
  onOpenConnectDrive,
  onSyncNow,
  onSetAutoSync,
  onResolveConflict,
  onDisconnectDrive,
  onFactoryReset,
  syncPhase,
}: SettingsViewProps) {
  const isMobile = platform === 'mobile';

  const [name, setName] = useState(hydration.displayName ?? '');
  const [provider, setProvider] = useState<AiProviderKind>(
    normalizeAiProvider(hydration.ai.provider, hydration.ai.endpoint),
  );
  const [endpoint, setEndpoint] = useState(hydration.ai.endpoint);
  const [model, setModel] = useState(hydration.ai.model);
  const [apiKey, setApiKey] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);

  const showFeedback = (message: string, severity: 'success' | 'error' = 'success') => {
    setFeedback({ message, severity });
  };

  useEffect(() => {
    setName(hydration.displayName ?? '');
    setProvider(normalizeAiProvider(hydration.ai.provider, hydration.ai.endpoint));
    setEndpoint(hydration.ai.endpoint);
    setModel(hydration.ai.model);
  }, [hydration.displayName, hydration.ai.provider, hydration.ai.endpoint, hydration.ai.model]);

  const handleSelectProvider = (next: AiProviderKind) => {
    setProvider(next);
    const preset = AI_PROVIDER_PRESETS[next];
    if (next !== 'custom') {
      setEndpoint(preset.defaultEndpoint);
      setModel(preset.defaultModel);
    } else if (
      endpoint === AI_PROVIDER_PRESETS.openai.defaultEndpoint ||
      endpoint === AI_PROVIDER_PRESETS.openrouter.defaultEndpoint
    ) {
      setEndpoint('');
      setModel('');
    }
  };

  const activePreset = AI_PROVIDER_PRESETS[provider];
  const cardPad = isMobile ? 12 : 14;

  const cardStyle = {
    background: palette.bg,
    border: `1px solid ${palette.border}`,
    borderRadius: 4,
    overflow: 'hidden',
  } as const;

  const headStyle = {
    padding: isMobile ? '8px 12px' : '8px 14px',
    background: palette.head,
    borderBottom: `1px solid ${palette.border}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: isMobile ? 10 : 10.5,
    fontWeight: 700,
    color: palette.ink,
  } as const;

  const syncStatusLabel = !hydration.sync.connected
    ? 'DESCONECTADO'
    : syncPhase === 'syncing'
      ? 'SINCRONIZANDO'
      : syncPhase === 'pending'
        ? 'PENDENTE'
        : syncPhase === 'error' || hydration.sync.error
          ? 'ERRO'
          : 'SINCRONIZADO';

  const syncStatusTone = !hydration.sync.connected
    ? 'muted'
    : syncPhase === 'syncing'
      ? 'blue'
      : syncPhase === 'pending'
        ? 'amber'
        : syncPhase === 'error' || hydration.sync.error
          ? 'red'
          : 'green';

  const appearanceCard = (
    <section style={cardStyle}>
      <div style={headStyle}>APARÊNCIA & PERFIL</div>
      <div style={{ padding: cardPad, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          {isMobile ? (
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: palette.ink }}>Tema escuro</div>
              <div style={{ fontSize: 11, color: palette.muted }}>
                {palette.dark ? 'Ativado (grafite fosco)' : 'Desativado (claro clássico)'}
              </div>
            </div>
          ) : (
            <span style={{ fontSize: 13, fontWeight: 600, color: palette.ink }}>Tema de cores</span>
          )}
          {isMobile ? (
            <Switch
              size="small"
              checked={palette.dark}
              onChange={() => onToggleTheme()}
              slotProps={{ input: { 'aria-label': 'Alternar tema escuro' } }}
            />
          ) : (
            <LedgerButton palette={palette} compact onClick={onToggleTheme}>
              {palette.dark ? 'Escuro → Claro' : 'Claro → Escuro'}
            </LedgerButton>
          )}
        </div>

        <form
          onKeyDown={(e) =>
            handleAdaptiveFormKeyDown(e, {
              isMobile,
              onSubmit: () => {
                void onSaveDisplayName(name).then(() => showFeedback('Perfil salvo.'));
              },
            })
          }
          onSubmit={async (e) => {
            e.preventDefault();
            if (isMobile) blurActiveElement();
            await onSaveDisplayName(name);
            showFeedback('Perfil salvo.');
          }}
          style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}
        >
          <LedgerTextField
            label="Nome de exibição"
            value={name}
            onChange={(e) => setName(e.target.value)}
            palette={palette}
            tall={isMobile}
            autoCapitalize="words"
            enterKeyHint="done"
          />
          <LedgerButton
            type="submit"
            palette={palette}
            variant="primary"
            style={isMobile ? { minHeight: 44 } : undefined}
          >
            Salvar
          </LedgerButton>
        </form>
      </div>
    </section>
  );

  const syncCard = (
    <section style={cardStyle}>
      <div style={headStyle}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Cloud size={isMobile ? 13 : 14} />{' '}
          {isMobile ? 'GOOGLE DRIVE' : 'SINCRONIZAÇÃO COM GOOGLE DRIVE'}
        </span>
        <StatusBadge label={syncStatusLabel} tone={syncStatusTone} palette={palette} />
      </div>
      <div style={{ padding: cardPad, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {hydration.sync.connected ? (
          <>
            <div style={{ fontSize: 13, fontWeight: 700, color: palette.ink }}>
              {hydration.sync.accountEmail ?? 'Conta Google conectada'}
            </div>
            <div style={{ fontSize: isMobile ? 11.5 : 12, color: palette.muted, lineHeight: 1.45 }}>
              Seus dados são protegidos com criptografia ponta a ponta (AES-256) antes de sincronizar entre computador e celular.
            </div>
            {hydration.sync.lastSyncedAt && (
              <div className="tabular" style={{ fontSize: isMobile ? 11 : 11.5, color: palette.green }}>
                Última sincronização: {hydration.sync.lastSyncedAt}
              </div>
            )}
            {hydration.sync.error && (
              <div style={{ fontSize: isMobile ? 11 : 11.5, fontWeight: 600, color: palette.red }}>
                {hydration.sync.error}
              </div>
            )}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 3,
                background: palette.toolbar,
                border: `1px solid ${palette.grid}`,
              }}
            >
              <div>
                <div style={{ fontSize: isMobile ? 12 : 12.5, fontWeight: 700, color: palette.ink }}>
                  Sincronizar automaticamente
                </div>
                <div style={{ fontSize: isMobile ? 10.5 : 11, color: palette.muted }}>
                  {isMobile
                    ? 'Após alterações e ao abrir o app'
                    : 'Envia alterações após 2s e atualiza ao abrir ou voltar ao aplicativo'}
                </div>
              </div>
              <Switch
                size="small"
                checked={hydration.sync.autoSync}
                onChange={(_e, checked) => void onSetAutoSync(checked)}
                slotProps={{ input: { 'aria-label': 'Sincronizar automaticamente' } }}
              />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <LedgerButton
                palette={palette}
                variant="primary"
                fullWidth={isMobile}
                disabled={syncPhase === 'syncing' || disconnecting || resetting}
                onClick={() => void onSyncNow()}
              >
                <RefreshCw size={13} className={syncPhase === 'syncing' ? 'anim-spin' : undefined} />{' '}
                {syncPhase === 'syncing'
                  ? 'Sincronizando...'
                  : isMobile
                    ? 'Sincronizar'
                    : 'Sincronizar agora'}
              </LedgerButton>
              <LedgerButton
                palette={palette}
                fullWidth={isMobile}
                loading={disconnecting}
                disabled={syncPhase === 'syncing' || resetting}
                onClick={async () => {
                  setDisconnecting(true);
                  try {
                    await onDisconnectDrive();
                    showFeedback('Google Drive desconectado.');
                  } catch (err) {
                    showFeedback(
                      err instanceof Error ? err.message : 'Falha ao desconectar o Google Drive.',
                      'error',
                    );
                  } finally {
                    setDisconnecting(false);
                  }
                }}
              >
                {disconnecting ? 'Desconectando...' : 'Desconectar'}
              </LedgerButton>
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: isMobile ? 11.5 : 12.5, color: palette.muted, lineHeight: 1.45 }}>
              Seus dados ficam salvos apenas neste dispositivo. Conecte sua conta Google para sincronizar entre computador e celular com criptografia ponta a ponta (AES-256).
            </div>
            <div>
              <LedgerButton
                palette={palette}
                variant="primary"
                fullWidth={isMobile}
                onClick={onOpenConnectDrive}
              >
                <Cloud size={isMobile ? 14 : 13} /> Conectar Google Drive
              </LedgerButton>
            </div>
          </>
        )}
      </div>
    </section>
  );

  const conflictsCard = (
    <SyncConflictsPanel
      conflictCount={hydration.sync.conflictCount}
      palette={palette}
      onResolve={onResolveConflict}
    />
  );

  const aiCard = (
    <section style={cardStyle}>
      <div style={headStyle}>
        <span>PROVEDOR DE CONSULTAS / IA</span>
        <StatusBadge
          label={hydration.aiHasApiKey ? 'CHAVE SALVA' : 'SEM CHAVE'}
          tone={hydration.aiHasApiKey ? 'green' : 'muted'}
          palette={palette}
        />
      </div>
      <form
        onKeyDown={(e) =>
          handleAdaptiveFormKeyDown(e, {
            isMobile,
            onSubmit: () => {
              void onUpdateAiSettings(provider, endpoint, model, apiKey || undefined, false).then(() => {
                setApiKey('');
                showFeedback(`Provedor de IA (${activePreset.label}) salvo.`);
              });
            },
          })
        }
        onSubmit={async (e) => {
          e.preventDefault();
          if (isMobile) blurActiveElement();
          await onUpdateAiSettings(provider, endpoint, model, apiKey || undefined, false);
          setApiKey('');
          showFeedback(`Provedor de IA (${activePreset.label}) salvo.`);
        }}
        style={{ padding: cardPad, display: 'flex', flexDirection: 'column', gap: isMobile ? 10 : 12 }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: palette.muted,
            }}
          >
            Provedor
          </span>
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={provider}
            onChange={(_e, next: AiProviderKind | null) => {
              if (next) handleSelectProvider(next);
            }}
          >
            {(['openai', 'openrouter', 'custom'] as const).map((id) => (
              <ToggleButton
                key={id}
                value={id}
                sx={{ py: isMobile ? '6px' : '5px', fontSize: 11.5 }}
              >
                {AI_PROVIDER_PRESETS[id].label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <span style={{ fontSize: isMobile ? 11 : 11.5, color: palette.muted }}>
            {activePreset.helperText}
          </span>
        </div>

        <LedgerTextField
          label="Endpoint"
          placeholder={activePreset.endpointPlaceholder}
          value={endpoint}
          onChange={(e) => setEndpoint(e.target.value)}
          palette={palette}
          tall={isMobile}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
        />
        <LedgerTextField
          label="Modelo"
          placeholder={activePreset.modelPlaceholder}
          value={model}
          onChange={(e) => setModel(e.target.value)}
          palette={palette}
          tall={isMobile}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
        />
        <LedgerTextField
          label="API Key"
          type="password"
          placeholder={
            hydration.aiHasApiKey
              ? '•••••••• (salva com segurança — digite para substituir)'
              : activePreset.apiKeyPlaceholder
          }
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          palette={palette}
          tall={isMobile}
          autoComplete="off"
          enterKeyHint="done"
        />

        {isMobile ? (
          <>
            <LedgerButton type="submit" palette={palette} variant="primary" fullWidth>
              Salvar IA
            </LedgerButton>
            {hydration.aiHasApiKey && (
              <LedgerButton
                palette={palette}
                fullWidth
                onClick={async () => {
                  await onUpdateAiSettings(provider, endpoint, model, undefined, true);
                  setApiKey('');
                  showFeedback('API Key removida.');
                }}
              >
                Remover API Key
              </LedgerButton>
            )}
          </>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            <div style={{ display: 'inline-flex', gap: 8 }}>
              <LedgerButton type="submit" palette={palette} variant="primary">
                Salvar IA
              </LedgerButton>
              {hydration.aiHasApiKey && (
                <LedgerButton
                  palette={palette}
                  compact
                  onClick={async () => {
                    await onUpdateAiSettings(provider, endpoint, model, undefined, true);
                    setApiKey('');
                    showFeedback('API Key removida.');
                  }}
                >
                  Remover chave
                </LedgerButton>
              )}
            </div>
          </div>
        )}
      </form>
    </section>
  );

  const dangerCard = (
    <section style={{ ...cardStyle, borderColor: palette.redBorder }}>
      <div
        style={{
          ...headStyle,
          background: palette.redBg,
          borderBottomColor: palette.redBorder,
          color: palette.red,
        }}
      >
        ZONA DE PERIGO
      </div>
      {resetting && <LinearProgress color="error" sx={{ height: 2 }} />}
      <div
        style={{
          padding: cardPad,
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'stretch' : 'center',
          justifyContent: 'space-between',
          gap: isMobile ? 8 : 12,
        }}
      >
        <span
          style={{
            fontSize: isMobile ? 11.5 : 12,
            color: resetting ? palette.ink : palette.muted,
            fontWeight: resetting ? 500 : 400,
          }}
        >
          {resetting
            ? hydration.sync.connected
              ? 'Limpando backup criptografado no Google Drive e zerando os dados locais...'
              : 'Limpando contas, cartões, lançamentos e metas locais...'
            : hydration.sync.connected
              ? 'Remove todas as contas, cartões, lançamentos e metas deste dispositivo e também zera o backup sincronizado no Google Drive.'
              : 'Remove todas as contas, cartões, lançamentos e metas armazenados neste dispositivo.'}
        </span>
        {confirmReset || resetting ? (
          <div style={{ display: isMobile ? 'flex' : 'inline-flex', gap: isMobile ? 8 : 6, flexShrink: 0 }}>
            <LedgerButton
              palette={palette}
              compact={!isMobile}
              fullWidth={isMobile}
              disabled={resetting}
              onClick={() => setConfirmReset(false)}
            >
              Cancelar
            </LedgerButton>
            <LedgerButton
              palette={palette}
              variant="danger"
              compact={!isMobile}
              fullWidth={isMobile}
              loading={resetting}
              onClick={async () => {
                setResetting(true);
                try {
                  await onFactoryReset();
                  setConfirmReset(false);
                  showFeedback('Aplicativo zerado com sucesso.');
                } catch (err) {
                  showFeedback(
                    err instanceof Error ? err.message : 'Não foi possível resetar o aplicativo.',
                    'error',
                  );
                } finally {
                  setResetting(false);
                }
              }}
            >
              {resetting ? 'Limpando...' : 'Confirmar'}
            </LedgerButton>
          </div>
        ) : (
          <LedgerButton
            palette={palette}
            variant="danger"
            compact={!isMobile}
            fullWidth={isMobile}
            onClick={() => setConfirmReset(true)}
          >
            Resetar app
          </LedgerButton>
        )}
      </div>
    </section>
  );

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: palette.canvas, padding: isMobile ? 12 : 18 }}>
      {isMobile ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {appearanceCard}
          {syncCard}
          {conflictsCard}
          {aiCard}
          {dangerCard}
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
            gap: 16,
            width: '100%',
            maxWidth: 1080,
            margin: '0 auto',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {appearanceCard}
            {syncCard}
            {conflictsCard}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {aiCard}
            {dangerCard}
          </div>
        </div>
      )}

      <Snackbar
        open={Boolean(feedback)}
        autoHideDuration={feedback?.severity === 'error' ? 5000 : 3200}
        onClose={() => setFeedback(null)}
        anchorOrigin={
          isMobile
            ? { vertical: 'bottom', horizontal: 'center' }
            : { vertical: 'bottom', horizontal: 'left' }
        }
        sx={isMobile ? { bottom: { xs: 68 } } : undefined}
      >
        <Alert
          severity={feedback?.severity ?? 'success'}
          variant="outlined"
          onClose={() => setFeedback(null)}
          sx={{
            bgcolor: feedback?.severity === 'error' ? palette.redBg : palette.greenBg,
            color: feedback?.severity === 'error' ? palette.red : palette.green,
            borderColor: feedback?.severity === 'error' ? palette.redBorder : palette.greenBorder,
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {feedback?.message}
        </Alert>
      </Snackbar>
    </div>
  );
});
