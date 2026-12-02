# Verda Finanças — Next.js + Serverless Functions

Versão full-stack unificada do **Verda Finanças** construída com **Next.js 15 App Router** e **Serverless Functions** (`src/app/api/**/route.ts`), integrando **Finanças Locais** com **Meu Pluggy / Open Finance** (com camada de adaptadores pronta para futuros provedores).

## Onde configurar as variáveis de ambiente

Localmente, edite **[.env.local](./.env.local)** (modelo em [.env.example](./.env.example)). Na **Vercel**, configure as mesmas variáveis em *Project Settings → Environment Variables*:

```env
# 1. Proteção de acesso (recomendado na Vercel)
APP_PASSWORD=uma_senha_forte_pessoal
APP_SESSION_SECRET=

# 2. Banco de dados (SQLite local ou Turso em produção serverless)
DATABASE_URL=file:./data/verda.sqlite
DATABASE_AUTH_TOKEN=

# 3. Pluggy / Meu Pluggy (dashboard.pluggy.ai)
PLUGGY_CLIENT_ID=...
PLUGGY_CLIENT_SECRET=...
PLUGGY_INCLUDE_SANDBOX=true

# 4. Webhook em produção (opcional localmente)
PLUGGY_WEBHOOK_URL=https://<seu-projeto>.vercel.app/api/webhooks/pluggy
PLUGGY_WEBHOOK_SECRET=segredo_do_webhook
```

## Autenticação Single-User (`APP_PASSWORD`)

- Quando `APP_PASSWORD` está preenchida, o [middleware.ts](./src/middleware.ts) protege todas as páginas e rotas `/api/*` via cookie `HttpOnly` assinado com HMAC-SHA256 (válido por 30 dias), redirecionando usuários não autenticados para `/login`.
- Rotas públicas liberadas: `/login`, `/api/health`, `/api/auth/*` e `/api/webhooks/*`.
- Em desenvolvimento local, se `APP_PASSWORD` ficar vazia, o acesso fica aberto automaticamente.

## Webhook Seguro + Processamento em Background (`after()`)

- Endpoint em produção: `POST https://<seu-projeto>.vercel.app/api/webhooks/pluggy`
- Quando `PLUGGY_WEBHOOK_SECRET` está definido, o endpoint valida `X-Pluggy-Signature` (`t=<timestamp>,v1=<hmac>`), `X-Webhook-Secret` ou `?secret=<segredo>`, retornando `401` em chamadas não autorizadas.
- Após validar o evento, responde **`200 OK` imediatamente** e executa a sincronização completa em background com `after()` do Next.js.

## Como rodar localmente

```bash
pnpm install
pnpm dev
```

Acesse: `http://localhost:3000`
