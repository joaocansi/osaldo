# Mapeamento Técnico da Plataforma Pluggy / Meu Pluggy

Este documento consolida o funcionamento, endpoints, cabeçalhos, payloads, respostas, códigos HTTP e fluxo do widget/iframe da **Pluggy API** e do **Meu Pluggy**, servindo como base para a camada de integração generalizada do **Verda Finanças**.

---

## 1. Meu Pluggy vs. Pluggy API (Como tudo se conecta)

| Componente | URL | Papel no Ecossistema |
| :--- | :--- | :--- |
| **Meu Pluggy** | `https://meu.pluggy.ai` | Portal voltado para uso pessoal (Open Finance gratuito para suas próprias contas). Permite conectar seus bancos e obter os `itemId`s vinculados à sua conta. |
| **Pluggy Dashboard** | `https://dashboard.pluggy.ai` | Painel de desenvolvedor onde você cria uma Aplicação e gera as credenciais de API: **`CLIENT_ID`** e **`CLIENT_SECRET`**. |
| **Pluggy REST API** | `https://api.pluggy.ai` | API REST consumida **exclusivamente pelo Backend** usando `X-API-KEY` obtida via `POST /auth`. |
| **Pluggy Connect Widget** | `https://connect.pluggy.ai` | Interface pronta (iframe / SDK `react-pluggy-connect`) embutida no Frontend para conectar novos bancos ou atualizar credenciais/MFA com segurança. |

### Fluxo completo de conexão no site
1. O Frontend solicita ao nosso Backend uma sessão de conexão (`POST /api/providers/pluggy/connect-session`).
2. O Backend autentica na Pluggy (`POST /auth`) obtendo uma **`apiKey`** (validade: **2 horas**, cacheada em memória no servidor).
3. O Backend chama `POST /connect_token` com `X-API-KEY` e obtém um **`accessToken` (Connect Token)** (validade: **30 minutos**, escopo restrito).
4. O Frontend abre o **Pluggy Connect Widget** (iframe `https://connect.pluggy.ai` ou `react-pluggy-connect`) passando esse `connectToken`.
5. O usuário escolhe o banco, conclui o fluxo de Open Finance / credenciais / MFA dentro do iframe seguro da Pluggy.
6. O widget dispara o callback `onSuccess` (via `window.postMessage`) entregando o `item.id` criado.
7. O Frontend envia o `item.id` ao nosso Backend (`POST /api/providers/pluggy/connections`), que salva a conexão no banco local e sincroniza contas, cartões, faturas e transações via API REST da Pluggy.
8. **Fluxo alternativo (Meu Pluggy direto):** Se o usuário já conectou bancos em `meu.pluggy.ai`, ele também pode informar o `itemId` diretamente na tela de Conexões para vinculá-lo e sincronizá-lo imediatamente.

---

## 2. Autenticação e Segurança

### 2.1 `POST /auth` — Gerar API Key (Server-side)
* **URL:** `POST https://api.pluggy.ai/auth`
* **Headers:** `Content-Type: application/json`
* **Body obrigatório:**
```json
{
  "clientId": "string (UUID da aplicação no Dashboard)",
  "clientSecret": "string (Secret da aplicação)"
}
```
* **Status Codes:**
  * `200 OK`: Retorna `{ "apiKey": "eyJhbGciOi..." }` (expira em **2 horas**).
  * `400 Bad Request`: Campos ausentes ou malformados (`INVALID_PARAMETERS`).
  * `401 Unauthorized`: Credenciais inválidas ou cliente desabilitado (`CLIENT_KEYS_UNAUTHORIZED`, `CLIENT_DISABLED`).
  * `429 Too Many Requests`: Limite de requisições excedido (reutilizar o token durante as 2h).

### 2.2 `POST /connect_token` — Gerar Connect Token (Para o Widget/Iframe)
* **URL:** `POST https://api.pluggy.ai/connect_token`
* **Headers obrigatórios:** `Content-Type: application/json`, `X-API-KEY: <apiKey>`
* **Body (opcional, mas recomendado):**
```json
{
  "itemId": "uuid-opcional-para-atualizar-item-existente",
  "options": {
    "clientUserId": "identificador-do-usuario-no-seu-app",
    "webhookUrl": "https://seu-backend.com/api/webhooks/pluggy",
    "oauthRedirectUri": "https://seu-site.com/conexoes",
    "avoidDuplicates": true
  }
}
```
* **Status Codes:**
  * `200 OK`: Retorna `{ "accessToken": "eyJhbGciOi..." }` (expira em **30 minutos**).
  * `400 Bad Request`: Parâmetros inválidos.
  * `401 Unauthorized`: `X-API-KEY` ausente, inválido ou expirado.
  * `404 Not Found`: Quando `itemId` informado não existe.

> **Importante:** O `accessToken` (Connect Token) tem escopo limitado ao widget e a consultas básicas do Item recém-criado. Tentar acessar `/transactions` ou `/bills` com um Connect Token retorna **`403 Forbidden`**.

---

## 3. Catálogo de Endpoints da Pluggy API

Todos os endpoints abaixo exigem `X-API-KEY: <apiKey>` no header.

### 3.1 Connectors (Instituições Financeiras)
* **`GET /connectors`**
  * **Query Params:** `name`, `countries` (ex: `BR`), `types` (`PERSONAL_BANK`, `BUSINESS_BANK`, `INVESTMENT`), `sandbox` (`true`/`false`), `page`, `pageSize`.
  * **Status:** `200 OK`, `401`, `429`.
  * **Resposta:** Lista paginada (`page`, `total`, `totalPages`, `results[]`) contendo `id`, `name`, `institutionUrl`, `imageUrl`, `primaryColor`, `type`, `country`, `products` (`ACCOUNTS`, `CREDIT_CARDS`, `TRANSACTIONS`, `INVESTMENTS`, `IDENTITY`), `health.status` (`ONLINE`, `UNSTABLE`, `OFFLINE`), `isSandbox`, `isOpenFinance`.
* **`GET /connectors/{id}`**
  * **Status:** `200 OK`, `401`, `404`.

### 3.2 Items (Conexões Bancárias)
Um **Item** representa a conexão ativa entre um usuário e uma instituição financeira.

| Método | Endpoint | O que enviar | Status Codes | Retorno principal |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/items/{id}` | Path param `id` (UUID) | `200`, `401`, `404` | Objeto `Item` completo (`id`, `connector`, `status`, `executionStatus`, `error`, `lastUpdatedAt`, `clientUserId`, `parameter`) |
| `POST` | `/items` | Body: `{ connectorId, parameters, webhookUrl?, clientUserId? }` | `200`/`201`, `400`, `401`, `409` | Objeto `Item` criado (inicia sync assíncrono) |
| `PATCH` | `/items/{id}` | Body opcional `{ parameters?, webhookUrl? }` (body vazio dispara refresh) | `200`, `400`, `401`, `404` | Objeto `Item` com `status: "UPDATING"` |
| `POST` | `/items/{id}/mfa` | Body: `{ [parameterName]: "codigo-mfa" }` | `200`, `400`, `401`, `404` | Objeto `Item` retomando execução |
| `DELETE` | `/items/{id}` | Path param `id` | `200` / `204`, `401`, `404` | Revoga consentimento e exclui o item |

**Estados de `Item.status`:**
* `UPDATED`: Sincronização concluída com sucesso; dados prontos para leitura.
* `UPDATING`: Sincronização em andamento (estado transitório).
* `WAITING_USER_INPUT`: Aguardando MFA / token / aprovação no app do banco.
* `LOGIN_ERROR`: Falha de autenticação; requer reconexão via widget com `itemId`.
* `OUTDATED`: Parâmetros/consentimento expirados; requer atualização.

### 3.3 Accounts (Contas Bancárias e Cartões de Crédito)
Na Pluggy, tanto contas bancárias quanto cartões de crédito vivem em `/accounts`, diferenciados por `type` e `subtype`.

* **`GET /accounts`**
  * **Query Params obrigatórios/opcionais:** `itemId` (obrigatório para filtrar a conexão), `type` (`BANK` ou `CREDIT`).
  * **Status:** `200 OK`, `400`, `401`, `403`, `404`.
  * **Resposta (`200 OK`):**
    ```json
    {
      "page": 1,
      "total": 2,
      "totalPages": 1,
      "results": [
        {
          "id": "uuid",
          "itemId": "uuid",
          "type": "BANK | CREDIT",
          "subtype": "CHECKING_ACCOUNT | SAVINGS_ACCOUNT | CREDIT_CARD",
          "number": "xxxx8670",
          "name": "Conta Corrente / Mastercard Black",
          "marketingName": "Nome comercial",
          "balance": 1209.50,
          "currencyCode": "BRL",
          "owner": "Nome do titular",
          "taxNumber": "CPF/CNPJ",
          "bankData": {
            "transferNumber": "0001/12345-6",
            "closingBalance": 1209.50,
            "automaticallyInvestedBalance": 0
          },
          "creditData": {
            "level": "BLACK",
            "brand": "MASTERCARD",
            "balanceCloseDate": "2026-07-23",
            "balanceDueDate": "2026-07-28",
            "availableCreditLimit": 2000.00,
            "creditLimit": 3000.00,
            "minimumPayment": 161.90,
            "balanceForeignCurrency": 0,
            "status": "ACTIVE",
            "holderType": "MAIN"
          },
          "createdAt": "ISO-8601",
          "updatedAt": "ISO-8601"
        }
      ]
    }
    ```
* **`GET /accounts/{id}`**
  * **Status:** `200 OK`, `401`, `404`.

### 3.4 Transactions (Extrato de Contas e Compras no Cartão)
* **`GET /v2/transactions`** *(o antigo `GET /transactions` foi descontinuado com `410 Gone`)*
  * **Query Params:**
    * `accountId` *(obrigatório)*: UUID da conta ou cartão.
    * `dateFrom` *(opcional)*: Data inicial (`YYYY-MM-DD`).
    * `dateTo` *(opcional)*: Data final (`YYYY-MM-DD`).
    * `after` *(opcional)*: Cursor opaco retornado no campo `next` da página anterior.
  * **Status:** `200 OK`, `400`, `401`, `403`, `404`, `410` (na rota v1 legada).
  * **Paginação por cursor:** A resposta traz `{ results: [...], next: "?accountId=...&after=..." | null }`. Quando `next` for `null`, todas as páginas foram lidas.
  * **Campos principais de cada item em `results[]`:**
    * `id`, `accountId`, `date`, `description`, `descriptionRaw`
    * `amount` *(number)*, `currencyCode` (`BRL`), `balance` *(number | null)*
    * `type`: `"DEBIT"` ou `"CREDIT"`
    * `status`: `"POSTED"` (efetivada) ou `"PENDING"` (pendente / futura)
    * `category`, `categoryId`, `operationType`, `paymentMethod`, `providerCode`, `providerId`
    * `creditCardMetadata`: `{ installmentNumber, totalInstallments, totalAmount, payeeMCC, billId, paymentType }`
    * `paymentData`: `{ paymentMethod (ex: PIX, TED, BOLETO), reason, referenceNumber, payer, receiver }`
    * `merchant`: `{ name, businessName, cnpj }`
* **`GET /transactions/{id}`**
  * **Status:** `200 OK`, `401`, `404`.

### 3.5 Credit Card Bills (Faturas de Cartão de Crédito)
* **`GET /bills`**
  * **Query Params:** `accountId` *(obrigatório — UUID de uma conta com `type: "CREDIT"`)*.
  * **Status:** `200 OK`, `400`, `401`, `404`.
  * **Campos principais em `results[]`:** `id`, `accountId`, `dueDate`, `billClosingDate`, `totalAmount`, `totalAmountCurrencyCode`, `minimumPaymentAmount`, `allowsInstallments`, `financeCharges[]`, `payments[]`.
* **`GET /bills/{id}`**
  * **Status:** `200 OK`, `401`, `404`.

### 3.6 Recursos Adicionais Disponíveis (Expansão Futura)
* **`GET /categories`**: Categorias padronizadas pela IA da Pluggy (`id`, `description`, `descriptionTranslated`, `parentId`).
* **`GET /investments?itemId=...`** e **`GET /investments/{id}/transactions`**: Carteira de investimentos (renda fixa, variável, fundos, previdência).
* **`GET /identity?itemId=...`**: Dados cadastrais verificados do titular.
* **Webhooks (`POST /webhooks`, `GET /webhooks`, `DELETE /webhooks/{id}`):**
  * Eventos: `item/created`, `item/updated`, `item/deleted`, `item/error`, `item/waiting_user_input`, `item/waiting_user_action`, `item/login_succeeded`, `connector/status_updated`.
  * Assinatura via header `X-Pluggy-Signature` (`t=<timestamp>,v1=<hmac>`).

---

## 4. Tabela Consolidada de HTTP Status Codes da Pluggy

| Status Code | Significado | `codeDescription` comuns | Ação recomendada no Backend |
| :--- | :--- | :--- | :--- |
| **`200 OK`** | Requisição bem-sucedida | — | Processar payload normalmente |
| **`201 Created`** | Recurso criado | — | Persistir identificador retornado |
| **`204 No Content`** | Exclusão bem-sucedida sem corpo | — | Confirmar remoção local |
| **`400 Bad Request`** | Parâmetro inválido ou ausente | `INVALID_PARAMETERS` | Validar entradas e retornar `400` legível |
| **`401 Unauthorized`** | API Key expirada ou credenciais inválidas | `CLIENT_KEYS_UNAUTHORIZED`, `CLIENT_DISABLED` | Renovar `apiKey` via `POST /auth` (1 retry automático); se persistir, alertar configuração no `.env` |
| **`403 Forbidden`** | Sem permissão para o recurso | `FORBIDDEN` | Verificar uso de API Key (nunca Connect Token) no backend |
| **`404 Not Found`** | Recurso não encontrado | `ITEM_NOT_FOUND`, `ACCOUNT_NOT_FOUND` | Marcar recurso como desconectado/inexistente |
| **`409 Conflict`** | Conflito de estado (ex: item duplicado) | `ITEM_ALREADY_EXISTS` | Reaproveitar item existente ou informar o usuário |
| **`429 Too Many Requests`** | Rate limit (360 req/min/IP) | `TOO_MANY_REQUESTS` | Respeitar header `Retry-After` com backoff |
| **`500 / 502 / 503`** | Erro interno Pluggy ou instabilidade bancária | `INTERNAL_ERROR` | Retornar erro amigável e permitir nova tentativa |

---

## 5. Pluggy Connect Widget / Iframe

O widget de conexão roda em `https://connect.pluggy.ai` dentro de um `<iframe>` gerenciado (seja via `react-pluggy-connect` ou iframe direto) comunicando-se por `window.postMessage`:

* **URL de incorporação:** `https://connect.pluggy.ai?connect_token=<ACCESS_TOKEN>&with_sandbox=<true|false>`
* **Eventos recebidos via `postMessage` (origem `https://connect.pluggy.ai`):**
  * `success` / `onSuccess`: payload contendo `item` (`item.id`, `item.connector`, `item.status`)
  * `error` / `onError`: detalhes do erro durante a autenticação
  * `close` / `onClose`: usuário fechou o modal do widget
  * `event`: eventos intermediários de ciclo de vida (seleção de instituição, login, MFA, conclusão)

---

## 6. Mapeamento para o Contrato Unificado do Verda Finanças

| Entidade Pluggy | Entidade Verda Finanças | Origem (`sourceType`) | Lançamento manual permitido? |
| :--- | :--- | :--- | :--- |
| `Item` | `ProviderConnection` | `PROVIDER` (`pluggy`) | N/A |
| `Account` (`type: "BANK"`) | `Account` | `PROVIDER` (`pluggy`) | **Não** (`403 Forbidden`) |
| `Account` (`type: "CREDIT"`) | `CreditCard` | `PROVIDER` (`pluggy`) | **Não** (`403 Forbidden`) |
| `Transaction` | `Transaction` | `PROVIDER` (`pluggy`) | **Não** (somente leitura) |
| `Bill` | `CreditCardBill` | `PROVIDER` (`pluggy`) | **Não** (somente leitura) |
| Criada no app | `Account` / `CreditCard` / `Transaction` | `LOCAL` | **Sim** (criação, edição e exclusão) |
