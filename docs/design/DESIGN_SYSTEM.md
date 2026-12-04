# O Saldo — Design System (Neutro Fosco + Desktop/Mobile Nativo)

Referência permanente da identidade visual, arquitetura de informação e ergonomia aprovadas para **O Saldo**.

---

## 1. Princípios

1. **Neutro com personalidade (sem luminescência):**
   - **Modo Escuro (Matte Obsidian/Graphite):** superfícies foscas sem halo/neon azulado, hierarquia construída por degraus limpos de contraste, bordas hairline sutis (`rgba(255,255,255,0.075)`) e borda superior levíssima.
   - **Modo Claro (Neutro Arquitetônico):** canvas pedra/zinco suave (`#F1F2F4`), sidebar `#E9EBEF`, cartões `#FFFFFF` com sombras sutis em vez de bordas cinzas chapadas.
2. **Acentos contidos:**
   - Apenas **azul sóbrio** (`#3B82F6` dark / `#1D4ED8` light) para seleção, parcelamento e marcadores funcionais, e **verde sóbrio** (`#34D399` dark / `#15803D` light) para entradas, poupança e status positivo.
   - Cores oficiais dos bancos brasileiros e visual **Black acetinado** brilham exclusivamente nos cartões de crédito e pontos identificadores das contas.
3. **Ergonomia nativa por plataforma (duas experiências irmãs):**
   - **Desktop Nativo:** Master-Detail + Inspetor lateral ao vivo (sem modais para edição rápida), saldos de Contas e Cartões sempre visíveis na sidebar, barra inferior de atalhos de teclado (`1–8`, `J/K`, `Enter`, `⌘K`/`Ctrl+K`, `N`, `E`).
   - **Mobile Nativo:** navegação para uso com uma mão (dock flutuante + botão de voz no polegar direito estilo WhatsApp), gestos de deslizar para pagar, baralho de cartões empilhados estilo Apple Wallet e Agenda semanal em linha do tempo.

---

## 2. Paleta e Tokens

### Modo Escuro (Fosco)
| Token | Hex | Uso |
|---|---|---|
| `darkCanvas` | `#0B0D11` | Fundo principal (scaffold) |
| `darkSidebar` | `#0F1218` | Sidebar desktop e inspetor |
| `darkSurface` | `#13161E` | Cards principais |
| `darkSurfaceHigh` | `#1A1E28` | Inputs, botões secundários, hover |
| `darkBorder` | `#232834` | Hairlines e divisores |
| `darkText` | `#F4F5F7` | Texto principal |
| `darkMuted` | `#9097A6` | Texto secundário e rótulos |
| `accentBlue` | `#3B82F6` | Seleção, parcelas, ritmo |
| `accentGreen` | `#34D399` | Receitas, livre para gastar, meta atingida |
| `accentRed` | `#F87171` | Despesas estouradas / alertas |
| `accentAmber` | `#FBBF24` | Ritmo acelerado / vencimentos próximos |

### Modo Claro (Arquitetônico)
| Token | Hex | Uso |
|---|---|---|
| `lightCanvas` | `#F1F2F4` | Fundo principal (scaffold) |
| `lightSidebar` | `#E9EBEF` | Sidebar desktop |
| `lightSurface` | `#FFFFFF` | Cards principais (com sombra sutil) |
| `lightSurfaceHigh` | `#F6F7F9` | Painéis internos / inputs |
| `lightBorder` | `#E2E5EB` | Hairlines suaves |
| `lightText` | `#111318` | Texto principal (tinta) |
| `lightMuted` | `#636A78` | Texto secundário |
| `accentBlue` | `#1D4ED8` | Seleção e marcadores |
| `accentGreen` | `#15803D` | Receitas e saldo positivo |
| `accentRed` | `#C83E3B` | Despesas e alertas |
| `accentAmber` | `#B45309` | Avisos e pendentes |

---

## 3. Arquitetura de Informação (8 Seções)

| Atalho | Seção | Papel |
|---|---|---|
| `1` | **Início** | Cockpit com **Livre para gastar**, resumo mensal, próximas contas (1 clique para pagar), cartões e projeção |
| `2` | **Transações** | Extrato com alternador `[Tradicional \| Tabular]`, filtros rápidos e swipe-to-pay no mobile |
| `3` | **Contas** | Contas correntes, digitais e carteiras (separadas dos cartões) + Inspetor de débitos recorrentes por conta |
| `4` | **Cartões** | Cartões com temas bancários/Black, faturas, limites disponíveis; baralho empilhado no mobile |
| `5` | **Fixos & Parcelas** | Comprometimento mensal, custo anual, `[Lista \| Por banco \| Agenda]`, linha do tempo de liberação de caixa e Inspetor ao vivo |
| `6` | **Orçamento** | Limites por categoria com marcador vertical do dia atual + Inspetor com edição inline e gastos do limite |
| `7` | **Análises** | Raio-X (Fixo/Parcelado/Variável), desvio vs. média de 3 meses, gastos por dia da semana, top estabelecimentos, taxa de poupança 6m e Exportar CSV |
| `8` | **Assistente** | Chat financeiro com IA + entrada rápida por voz/texto |
| — | **Configurações** | Tema, sync Google Drive, IA, segurança e reset |

---

## 4. Mockups Salvos (`docs/design/mockups/`)

- `o_saldo_matte_1_inicio.png` — Início (Dark Fosco)
- `o_saldo_matte_2_transacoes.png` — Transações com modo Tabular/Tradicional
- `o_saldo_matte_3_cartoes.png` — Cartões separados com temas bancários e Black acetinado
- `o_saldo_matte_4_mobile.png` — Mobile fosco (base)
- `o_saldo_native_desktop.png` — Desktop Nativo: Fixos & Parcelas (Master-Detail + Inspetor ao vivo + rodapé de atalhos)
- `o_saldo_native_mobile.png` — Mobile Nativo (Parte 1): Swipe-to-pay, Baralho Apple Wallet e Agenda semanal
- `o_saldo_native_1_analises.png` — Desktop Nativo: Análises completas + Exportar CSV
- `o_saldo_native_2_orcamento.png` — Desktop Nativo: Orçamento com marcador do dia + Inspetor inline
- `o_saldo_native_3_light_contas.png` — Desktop Nativo: Modo Claro — Contas e Carteiras + Inspetor de recorrentes
- `o_saldo_native_4_mobile_more.png` — Mobile Nativo (Parte 2): Extrato 1-mão, Análises Mobile e Voz estilo WhatsApp
