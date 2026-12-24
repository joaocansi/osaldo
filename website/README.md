# Saldo — Website Oficial

Site estático em HTML, CSS e JavaScript puro (zero dependências e zero etapa de build) para o **Saldo 2.0**.

## Estrutura

- `index.html` — Página inicial com visão geral, prévia Desktop/Mobile e os 4 pilares do app.
- `download.html` — Downloads para Linux (`.deb`, `.AppImage`, `.rpm`, `pacman`) e Android (`APK arm64`) com instruções de instalação e comandos copiáveis.
- `docs.html` — Guia & Recursos em formato de documentação com sidebar fixa e navegação por hash (`#razao`, `#contas-cartoes`, `#sync-drive`, `#consultas-ia`, etc.).
- `privacidade.html` — Arquitetura local-first, criptografia (`Argon2id + AES-256-GCM`), cofre nativo e reset completo.
- `styles.css` — Design editorial claro (papel/marfim `#FAF9F6`, azul-marinho `#1B2D45` e latão suave `#C5A059`).
- `app.js` — Interatividade enxuta (menu mobile, abas de formato Linux, cópia de comandos, leitura automática da última GitHub Release e navegação da sidebar do guia).
- `assets/` — Ícones oficiais Mid-Century Modern **S Modular**.

## Rodar localmente

```bash
cd website
python3 -m http.server 4173
```

Acesse `http://localhost:4173`.

## Publicação

Publicado automaticamente no **GitHub Pages** pelo workflow `.github/workflows/pages.yml` a cada push na branch `main` com alterações em `website/`.
