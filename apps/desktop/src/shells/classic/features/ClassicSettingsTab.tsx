import { useState } from 'react';
import type { ClassicPalette } from '@saldo/design-tokens';
import { useSaldo } from '@saldo/shared-hooks';
import { ALLOWS_UI_SWITCH } from '../../../uiVariant';
import { LedgerButton } from '../ui/LedgerButton';
import { LedgerTextField } from '../ui/LedgerTextField';

/** `Configurações` tab in Ledger Classic Desktop. */
export function ClassicSettingsTab({ p }: { p: ClassicPalette }) {
  const { snapshot, store } = useSaldo();
  const [name, setName] = useState(snapshot.displayName ?? '');
  const [endpoint, setEndpoint] = useState(snapshot.ai.endpoint);
  const [model, setModel] = useState(snapshot.ai.model);
  const [apiKey, setApiKey] = useState('');

  return (
    <div style={{ flex: 1, overflow: 'auto', padding: 14, background: p.bg, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 12, alignContent: 'start' }}>
      <div style={{ border: `1px solid ${p.border}`, borderRadius: 3 }}>
        <div style={{ padding: '7px 12px', background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 11, fontWeight: 700, color: p.muted }}>APARÊNCIA & INTERFACE</div>
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: p.ink }}>Tema de cores</span>
            <LedgerButton p={p} label={p.dark ? 'Escuro → Claro' : 'Claro → Escuro'} onClick={() => void store.updateAppearance({ themeMode: p.dark ? 'light' : 'dark' })} />
          </div>
          {ALLOWS_UI_SWITCH && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: p.ink }}>Interface Desktop</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <LedgerButton p={p} label="Classic" primary={snapshot.appearance.desktopUiStyle === 'classic'} onClick={() => void store.updateAppearance({ desktopUiStyle: 'classic' })} />
                <LedgerButton p={p} label="Moderna" primary={snapshot.appearance.desktopUiStyle === 'modern'} onClick={() => void store.updateAppearance({ desktopUiStyle: 'modern' })} />
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <LedgerTextField p={p} label="Nome de exibição" value={name} onChange={setName} />
            <LedgerButton p={p} label="Salvar" primary height={34} onClick={() => void store.saveDisplayName(name)} />
          </div>
        </div>
      </div>
      <div style={{ border: `1px solid ${p.border}`, borderRadius: 3 }}>
        <div style={{ padding: '7px 12px', background: p.head, borderBottom: `1px solid ${p.border}`, fontSize: 11, fontWeight: 700, color: p.muted }}>PROVEDOR DE CONSULTAS / IA & RESET</div>
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <LedgerTextField p={p} label="Endpoint" value={endpoint} onChange={setEndpoint} mono />
          <LedgerTextField p={p} label="Modelo" value={model} onChange={setModel} mono />
          <LedgerTextField p={p} label="API Key" type="password" value={apiKey} onChange={setApiKey} placeholder="sk-..." mono />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <LedgerButton p={p} label="Salvar IA" primary onClick={() => void store.updateAISettings({ endpoint, model })} />
            <LedgerButton p={p} label="Resetar app" danger onClick={() => void store.factoryReset()} />
          </div>
        </div>
      </div>
    </div>
  );
}
