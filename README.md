# O Saldo

Gerenciador financeiro pessoal **local-first**, gratuito e configurável para **Desktop (Linux e Windows)** e **Mobile (Android)** — seguindo a filosofia do `saldo.sh`: seus dados ficam primeiro no seu dispositivo, sem assinatura obrigatória e com total liberdade para você configurar sua própria IA e sincronização no Google Drive.

> **Branch `open-finance`:** a versão web anterior (Next.js + Serverless Functions + Pluggy Open Finance) foi preservada integralmente na branch `open-finance` caso você decida retomá-la no futuro.

---

## Principais recursos

- **100% Local-First (SQLite):** contas, cartões de crédito e transações armazenados localmente em centavos inteiros — funciona offline sem internet ou backend.
- **Assistente de Voz com IA (OpenRouter / OpenAI / Custom):**
  - Capta áudio do microfone em **WAV 16kHz** (Linux, Windows e Android) e envia diretamente para o modelo multimodal escolhido por você no **OpenRouter** (ex.: `google/gemini-2.5-flash`), OpenAI ou qualquer endpoint OpenAI-compatible.
  - Transcreve, entende múltiplas ações no mesmo áudio (*"Gastei 48,50 no almoço no cartão Nubank e recebi 1200 de PIX na conta"*) e executa automaticamente com opção de **Desfazer** em 1 clique (ou modo **Revisar antes de salvar**).
  - Também aceita comandos digitados em texto.
- **Organização por mês + Transações de Cartões de Crédito:**
  - Navegação mensal na Visão Geral e no Extrato, agrupamento por mês com totais e visualização dedicada das compras de cada cartão.
- **Sincronização opcional e criptografada pelo Google Drive:**
  - Salva na pasta privada `appDataFolder` do seu próprio Google Drive.
  - Criptografia ponta-a-ponta **AES-256-GCM + PBKDF2-HMAC-SHA256** antes do upload — apenas quem possui a sua senha de sincronização consegue ler os dados.
  - Merge automático multi-dispositivo (Linux ↔ Windows ↔ Android).
- **Interface acessível (18 a 60 anos):** paleta em tons de verde, bege, branco e cinza claro, fontes legíveis e números tabulares.

---

## Como executar localmente

Requisitos: Flutter SDK (`>= 3.35`) e dependências nativas da plataforma alvo (Linux GTK, Visual Studio C++ no Windows ou Android SDK).

```bash
flutter pub get
flutter run -d linux     # ou: windows / android
```

---

## Como configurar a IA por Voz (OpenRouter)

Abra **Configurações → Inteligência Artificial** no próprio aplicativo:

1. Escolha **OpenRouter** (ou OpenAI / Personalizado).
2. Escolha o modelo com suporte a áudio (padrão recomendado: `google/gemini-2.5-flash`).
3. Cole sua própria **API Key** (obtida em [openrouter.ai/keys](https://openrouter.ai/keys)) — ela é salva no armazenamento seguro do sistema e nunca entra no banco financeiro.
4. Clique em **Testar conexão** e **Salvar**.

---

## Como configurar a Sincronização com Google Drive

Abra **Configurações → Google Drive** no aplicativo:

1. Ative a **Google Drive API** no [Google Cloud Console](https://console.cloud.google.com).
2. Crie uma credencial OAuth 2.0 do tipo **Aplicativo para computador (Desktop)**.
3. Informe o **Client ID** (e o **Client Secret**, se exigido pela credencial Desktop) — você também pode passar via `--dart-define=GOOGLE_OAUTH_CLIENT_ID=...` no build.
4. Defina uma **senha de criptografia** (mín. 8 caracteres) e clique em **Conectar Google Drive**.
5. Em outros dispositivos, conecte a mesma conta Google e digite a mesma senha de criptografia para sincronizar.

---

## Qualidade e builds

```bash
flutter analyze
flutter test
flutter build linux --release
flutter build windows --release
flutter build apk --release
```
