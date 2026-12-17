# OSaldo — Manual da Marca (Brand Book)

Identidade visual oficial da marca **OSaldo**, construída ao redor do emblema **S Entrelaçado com Seta de Crescimento** (Marfim Quente + Areia Fosca sobre Obsidiana) e do sistema visual **Neutro Fosco + Acentos Contidos**.

---

## 1. Conceito da Marca

O símbolo oficial do **OSaldo** combina um **“S” geométrico que se transforma em seta ascendente** entrelaçado por uma **haste vertical em areia fosca** (evocando o cifrão `$` e evolução patrimonial):
- O entrelaçamento (por cima no arco superior, por baixo no centro, por cima no arco inferior) cria profundidade tátil sem efeitos artificiais.
- Paleta da marca: **Obsidiana Carvão** (`#13171C`), **Marfim Quente** (`#EBE8E0`) e **Areia Champagne Fosca** (`#C4B090`).

---

## 2. Variantes Oficiais da Logo (`docs/brand/svg/`)

| Arquivo | Uso recomendado |
|---|---|
| `osaldo-icon.svg` | Ícone oficial do aplicativo (Android, Desktop, Web favicon, redes sociais) |
| `osaldo-mark-dark.svg` | Símbolo isolado sobre fundos escuros (`#0B0D11` a `#1A1E28`) |
| `osaldo-mark-light.svg` | Símbolo isolado sobre fundos claros (`#FFFFFF` a `#F1F2F4`) |
| `osaldo-mark-monochrome.svg` | Versão 1 cor (gravura, carimbo, ícone adaptativo monocromático Android) |
| `osaldo-lockup-dark.svg` | Assinatura horizontal `[ícone] OSaldo` para fundos escuros |
| `osaldo-lockup-light.svg` | Assinatura horizontal `[ícone] OSaldo` para fundos claros |

### Pacote de Exportação PNG (`docs/brand/exports/`)

| Arquivo | Dimensão | Uso recomendado |
|---|---|---|
| `icon-16x16.png`, `icon-32x32.png`, `icon-48x48.png` | `16–48px` | Favicons clássicos, abas de navegador, barra de tarefas |
| `icon-64x64.png`, `icon-128x128.png` | `64–128px` | Extensões, cabeçalhos compactos, badges |
| `icon-180x180.png` | `180×180px` | Apple Touch Icon (`iOS` / `Safari` — também em `website/assets/apple-touch-icon.png`) |
| `icon-192x192.png`, `icon-512x512.png` | `192–512px` | PWA / Android Web Manifest (`website/assets/icon-192.png`, `icon-512.png`) |
| `icon-1024x1024.png` | `1024×1024px` | App Store, Play Store, avatares em alta resolução |
| `mark-dark-512x512.png`, `mark-dark-1024x1024.png` | `512–1024px` | Símbolo vazado transparente para fundos escuros / slides |
| `mark-light-512x512.png` | `512×512px` | Símbolo em grafite + champagne para fundos claros / documentos |
| `mark-monochrome-512x512.png` | `512×512px` | Versão monocromática branca (Android themed icon, carimbos) |
| `lockup-dark-1200x343.png` | `1200×343px` | Assinatura horizontal pronta para sites, banners e apresentações escuras |
| `lockup-light-1200x343.png` | `1200×343px` | Assinatura horizontal pronta para documentos, propostas e fundos claros |

### Regras de Uso
- **Nome oficial:** sempre escrito junto, com **O** e **S** maiúsculos: **`OSaldo`** (nunca `O Saldo`, `oSaldo` ou `OSALDO`).
- **Área de respiro mínima:** `0.25×` a largura do símbolo em todos os lados.
- **Tamanho mínimo digital:** `20px` (ícone) / `24px` (assinatura horizontal).
- **Não fazer:** não aplicar neon/brilho externo (luminescência), não distorcer a proporção 1:1, não rotacionar as lâminas, não usar a lâmina branca sobre fundo branco.

---

## 3. Paleta Oficial de Cores

### Acentos de Marca & Semântica
| Nome | HEX | RGB | Uso |
|---|---|---|---|
| **Mark Canvas** | `#13171C` | `19, 23, 28` | Fundo fosco oficial do ícone OSaldo |
| **Warm Ivory** | `#EBE8E0` | `235, 232, 224` | Traço do “S” e seta de crescimento |
| **Matte Sand** | `#C4B090` | `196, 176, 144` | Haste vertical entrelaçada da logo |
| **Signal Green (Dark / Light)** | `#34D399` / `#15803D` | `52, 211, 153` / `21, 128, 61` | Receitas, poupança, livre para gastar |
| **Cobalt Blue (Dark / Light)** | `#3B82F6` / `#1D4ED8` | `59, 130, 246` / `29, 78, 216` | Seleção ativa, parcelas, foco |
| **Alert Red (Dark / Light)** | `#F87171` / `#C83E3B` | `248, 113, 113` / `200, 62, 59` | Alertas, estourado, ações destrutivas |
| **Warm Amber (Dark / Light)** | `#FBBF24` / `#B45309` | `251, 191, 36` / `180, 83, 9` | Ritmo acelerado, vencimentos pendentes |

### Neutros — Modo Escuro (Matte Obsidian)
| Token | HEX | Uso |
|---|---|---|
| `darkCanvas` | `#0B0D11` | Fundo principal |
| `darkSidebar` | `#0F1218` | Sidebar e Inspetor lateral |
| `darkSurface` | `#13161E` | Cards principais |
| `darkSurfaceHigh` | `#1A1E28` | Inputs, superfícies elevadas, seleção |
| `darkBorder` | `#232834` | Hairlines e divisores |
| `darkText` | `#F4F5F7` | Texto primário |
| `darkMuted` | `#9097A6` | Texto secundário |

### Neutros — Modo Claro (Architectural Stone)
| Token | HEX | Uso |
|---|---|---|
| `lightCanvas` | `#F1F2F4` | Fundo principal |
| `lightSidebar` | `#E9EBEF` | Sidebar desktop |
| `lightSurface` | `#FFFFFF` | Cards com sombra sutil |
| `lightSurfaceHigh` | `#F6F7F9` | Painéis aninhados |
| `lightBorder` | `#E2E5EB` | Hairlines sutis |
| `lightInk` | `#111318` | Tinta principal |
| `lightMuted` | `#636A78` | Texto secundário |

---

## 4. Tipografia

- **Família principal:** Sans-serif geométrica moderna (`Inter` / sistema nativo Android, Linux, Windows).
- **Wordmark:** Weight `800` (ExtraBold), tracking `-0.5px`.
- **Valores monetários:** Sempre com `tabular-nums` (`FontFeature.tabularFigures()`) e peso `700`/`800` para alinhamento perfeito em colunas, tabelas e KPIs.
- **Rótulos de seção (Kickers):** Uppercase, `11.5px`, tracking `+0.7px`, cor secundária.

---

## 5. Materiais Visuais (`docs/brand/visuals/`)

- `osaldo_brand_sheet.png` — Prancha completa de identidade visual (logo, grid, paleta, tipografia, lockups).
- `osaldo_social_banner.png` — Capa oficial 16:9 (GitHub, Store, LinkedIn, site).
- `osaldo_mug_mockup.jpg` — Xícara cerâmica preta fosca com a marca OSaldo.
- `osaldo_merch_flatlay.jpg` — Kit de marca (cartão Black, caderno, xícara, caneta e cartão de visita).
