# Saldo. — Website Oficial

Landing page estática, responsiva e sem dependências externas para o **Saldo.** (HTML, CSS e JavaScript puro).

## Estrutura

- `index.html` — Página principal com demonstração interativa do app (6 visões + seletor de mês + tema escuro/claro sincronizado).
- `privacidade.html` — Página dedicada à arquitetura local-first e criptografia (`Argon2id + AES-256-GCM`).
- `styles.css` — Tokens oficiais (*Matte Obsidian* & *Architectural Stone*).
- `app.js` — Interatividade do preview, alternância de tema com persistência em `localStorage` e menu mobile.
- `assets/favicon.svg` — Emblema vetorial 4A.
- `assets/og-banner.png` — Banner OpenGraph 16:9 para compartilhamento.

## Rodar localmente

```bash
cd website
python3 -m http.server 4173
```

Acesse `http://localhost:4173`.

## Publicar

Basta publicar a pasta `website/` diretamente no **GitHub Pages**, **Cloudflare Pages** ou **Vercel** (zero etapa de build necessária).
