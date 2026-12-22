# Saldo

Gerenciador financeiro pessoal **local-first**, gratuito e multiplataforma para **Desktop (Linux, Windows, macOS)** e **Mobile (Android, iOS)**, com interface **Classic Ledger** voltada para densidade de dados, clareza contábil e velocidade.

---

## Principais Recursos

- **Razão Contábil (`Razão`):** faixa de 6 KPIs, Plano de Contas (Contas vs Cartões), coluna **MEIO** com ícone identificador à esquerda, saldo acumulado linha a linha, projeção trimestral (4 meses) e exportação CSV.
- **Contas & Extrato Individual:** filtros por tipo de conta (corrente, digital, poupança, investimentos, carteira, benefícios), transferências e extrato individual com projeção cumulativa por mês.
- **Cartões de Crédito & Faturas:** ciclos de fechamento/vencimento, estados reais (`ABERTA`, `PARCIAL`, `PAGA`, `SEM LANÇAMENTOS`), pagamentos parciais ou totais com proteção contra saldo negativo e histórico visível de pagamentos.
- **Recorrências Infinitas & Parcelamentos:** lançamentos fixos mensais contínuos projetados sob demanda (sem duplicar registros no banco) e compras parceladas de 2 a 60 vezes com edição/exclusão por escopo (`apenas este mês` ou `este e próximos`).
- **Análises por Intervalo & Orçamentos:** seletor de período (`1M`, `3M`, `6M`, `12M`, `Personalizado`), Raio-X (Fixo / Parcelado / Variável), concentração no período e tetos mensais por categoria (`OK`, `ATENÇÃO`, `ESTOURADO`).
- **Entrada por Voz (Microfone) & Consultas:** captura de lançamentos falando em português (ex.: *"Gastei 85 reais no almoço no Itaú Black"*) com prévia editável + consultas diretas sobre os números locais ou via provedor OpenAI-compatible opcional.
- **Sincronização Criptografada (Google Drive):** backup opcional protegido com criptografia ponta a ponta (**AES-256**) para manter computador e celular sincronizados.

---

## Arquitetura

```text
src-tauri/             Backend 100% em Rust + Tauri 2 (Desktop & Android/iOS)
├── src/core/          Domínio financeiro, cálculos, recorrências, SQLite, voz,
│                      consultas locais, criptografia AES-256 e Google Drive Sync
├── src/commands/      Comandos IPC tipados consumidos pela interface React
└── tests/             Testes de integração do core financeiro e sync E2EE
src/                   Interface React Classic (componentes específicos de Desktop e Mobile)
docs/                  Especificações de features, arquitetura e referência Figma
website/               Landing page estática (GitHub Pages)
```

Consulte [docs/architecture/rust-tauri-architecture.md](docs/architecture/rust-tauri-architecture.md) para detalhes completos do mapeamento Desktop vs Mobile.

---

## Como Rodar

### Pré-requisitos
- **Rust** (`rustup` / `cargo`)
- **Node.js 20+** e **pnpm**

### Comandos rápidos
```bash
# Instalar dependências do frontend
pnpm install

# Rodar toda a suíte de testes do core Rust + verificação TypeScript
make test

# Preview web rápido (use ?platform=desktop ou ?platform=mobile na URL)
pnpm dev

# Rodar aplicação Desktop nativa (Tauri 2)
pnpm tauri:dev
```

### Dependências de sistema para build nativo Linux
```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

### Build Android (Tauri 2)
```bash
rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
export ANDROID_HOME=$HOME/Android/Sdk
export NDK_HOME=$HOME/Android/Sdk/ndk/<versao>
pnpm tauri:android:init && pnpm tauri:android:build
```

### Sincronização com Google Drive (Opcional)
Copie `.env.example` para `.env.local` e preencha suas credenciais OAuth do Google Cloud Console (escopo `drive.appdata`).
