# O Saldo — Roadmap de Ideias e Evolução

Documento vivo com ideias mapeadas a partir da análise do código-fonte atual.

---

## 1. Ajustes estruturais e melhorias de fluxo (base atual)

- [ ] **Sincronizar mês selecionado entre telas:** unificar `selectedMonth` no `FinanceController` para Dashboard, Transações, Relatórios, Orçamentos e Faturas.
- [ ] **Edição de conta e cartão:** adicionar `updateAccount` e modo edição no `AccountEditor` (sem precisar excluir conta e transações).
- [ ] **Command Palette (`Ctrl+K`) completo:** filtrar todas as transações antes do `take(12)`, navegação por setas `↑`/`↓` e texto atualizado do tema.
- [ ] **Status real do Drive Sync na sidebar:** substituir texto estático `'Local · Drive sync'` pelo estado vivo do `DriveSyncController`.
- [ ] **Confirmação ao excluir orçamento** (ou SnackBar com *Desfazer*).
- [ ] **Categorias separadas por Receita e Despesa** + categorias customizáveis.
- [ ] **1 clique para marcar como pago** direto na linha da transação pendente.
- [ ] **Filtros de Tipo (Entradas/Saídas/Transferências) e Categoria** + drill-down ao clicar em uma categoria no Dashboard/Relatórios.
- [ ] **Dashboard acionável:** usar `budgets` (já recebido) + card de *Próximos vencimentos* ao lado de *Gastos por categoria*; clique em transação recente abre o item diretamente.
- [ ] **Padronizar cabeçalhos editoriais (`Georgia`)** no Dashboard e Transações e remover micro-fontes restantes (`10–11.5px`).

---

## 2. Ideias com IA (OpenRouter / OpenAI / Local LLM)

- [ ] **Entrada multimodal (Áudio + Print/Foto `Ctrl+V`):** suporte a `input_audio` e `image_url` no `OpenAICompatibleProvider` para lançar por voz ou colando comprovante de Pix, nota fiscal ou print de fatura.
- [ ] **Colar texto bruto de fatura/extrato (`prepare_import_batch`):** limpeza de nomes de maquininha, categorização baseada no histórico local do usuário e alerta de duplicatas.
- [ ] **Aprovação em 1 clique e em lote (`Salvar direto` / `Salvar todos (N)`):** reduzir atrito dos rascunhos preparados pela IA mantendo revisão opcional.
- [ ] **Novas tools de ação controlada:**
  - `prepare_invoice_payment` (pagar fatura conversando);
  - `prepare_batch_update` (marcar contas como pagas / recategorizar em lote);
  - `prepare_budget` (criar ou ajustar limites mensais).
- [ ] **Simulador "Posso comprar isso?" (`simulate_purchase`):** injeção determinística na `FinancialPlanningService` com gráfico comparativo de caixa atual vs. com a compra parcelada nos próximos 6–12 meses.
- [ ] **Raio-X do mês em 1 clique (sob demanda):** resumo executivo de anomalias vs. média de 3 meses, aumentos de assinaturas, vencimentos restantes e margem segura para guardar.
- [ ] **Memória financeira explícita e editável:** regras pessoais curtas salvas localmente em SQLite (cartão principal, conta salário, meta mensal) visíveis e editáveis em Configurações.
- [ ] **Qualidade de vida de IA:** streaming SSE (`stream: true`), autocomplete de modelos usando `listModels()` já existente, perfil duplo (modelo rápido vs. analítico) e liberação de `http://localhost` em release para Ollama / LM Studio 100% offline.

---

## 3. Ideias sem IA (100% determinísticas, locais e rápidas)

### Planejamento e clareza financeira real
- [ ] **Caixinhas / Metas ("Dinheiro carimbado"):** separar visualmente o *Saldo livre real* (`Saldo em contas − Reservado em metas`) com objetivo, prazo e progresso.
- [ ] **Provisão de gastos anuais (Sinking Funds):** contas anuais como IPVA, IPTU e seguro calculam automaticamente a reserva mensal necessária até a data.
- [ ] **Painel de Parcelamentos Ativos & Fixos ("Quando acabo de pagar?"):** lista consolidada de todas as séries parceladas e assinaturas ativas + gráfico de escadinha mostrando o alívio mensal no cartão conforme parcelas terminam.
- [ ] **Calendário financeiro de vencimentos:** visão mensal por dia mostrando entradas, boletos, faturas e o **saldo projetado em cada dia** (evita descobrir aperto no dia 12 mesmo com o mês fechando positivo).
- [ ] **Patrimônio líquido simplificado (Net Worth):** contas do tipo *Investimento/Reserva* separadas do caixa do dia a dia, com atualização rápida de saldo mensal e curva de evolução patrimonial.

### Precisão no controle manual
- [ ] **Divisão de lançamento (Split Transaction):** ratear uma compra em múltiplas categorias (ex.: supermercado = Alimentação + Casa + Pet).
- [ ] **Reembolsos e despesas compartilhadas ("A receber"):** marcar um gasto (ou parte dele) como reembolsável por pessoa/empresa e vincular o recebimento do Pix para não inflar categorias reais.
- [ ] **Conciliação rápida de conta ("Ajustar saldo"):** informar o saldo real atual do banco, marcar itens conferidos e lançar automaticamente o ajuste pela diferença.
- [ ] **Motor de regras automáticas local:** regras *Se nome contém X → Categoria Y, Conta Z, Tag W*, aplicadas tanto na digitação manual quanto na importação.

### Velocidade, soberania de dados e vida real no Brasil
- [ ] **Importação local de OFX / CSV** (Nubank, Itaú, Inter, BTG, Bradesco, C6) com deduplicação automática e mapeamento salvo por banco.
- [ ] **Exportação CSV/TSV + Backup local criptografado (`.osaldo`):** soberania total mesmo sem Google Drive, além de filtro de gastos **Dedutíveis no IR** (saúde/educação).
- [ ] **Atalhos de rotina (Templates em 1 clique):** 4–6 gastos frequentes pré-configurados (ex.: Almoço, Café, Combustível) para registrar em segundos.
- [ ] **Modo Privacidade (`Ctrl+H`):** mascarar todos os valores (`R$ •••••`) com 1 clique/atalho.
- [ ] **Anexar comprovante/nota local** (imagem comprimida ou PDF vinculado ao lançamento para garantia ou IR).
- [ ] **Fluxo teclado-first no desktop:** `/` busca, `←`/`→` troca mês, `P` marca como pago, `Ctrl+H` oculta valores.

---

## 4. Ideias voltadas ao público jovem (sem IA, mantendo a estética editorial)

- [ ] **"Quanto posso gastar hoje?" (Safe-to-Spend diário dinâmico):** cálculo automático diário baseado na renda, fixos, faturas e meta de economia — ajusta sozinho se você gastou mais ou menos nos dias anteriores.
- [ ] **O Saldo Wrapped (Retrospectiva mensal/anual compartilhável):** card editorial em verde/bege com resumo visual do mês/ano e toggle *"Ocultar valores (mostrar só percentuais)"* para exportar imagem.
- [ ] **Custo em horas de trabalho:** conversão opcional e discreta (`R$ 450 ≈ 14h de trabalho`) baseada na renda/carga horária informada pelo usuário.
- [ ] **Wishlist anti-impulso (Regra das 48h / 7 dias):** salvar desejos com contagem regressiva antes de comprar + contador de *"Economizado evitando impulso"* quando desiste.
- [ ] **Modo "Rolê / Viagem" + Racha-conta (Splitwise leve):** envelope temporário para viagens, festivais ou churrascos com orçamento próprio e resumo de quem deve Pix para quem pronto para copiar no WhatsApp.
- [ ] **Heatmap estilo GitHub + "Dias Zero Gasto":** grade visual de consistência (dias sem gasto variável / streak de meses guardando), minimalista e sem gamificação infantil.
- [ ] **Raio-X de Assinaturas (Custo Anualizado + Alerta de Renovação):** somar streamings/apps no valor anual, simular cancelamentos e avisar 3 dias antes de cobranças anuais.
- [ ] **Acerto de Casal / República:** marcar gastos compartilhados (`50/50` ou proporcional à renda) com cálculo automático do acerto líquido mensal.
- [ ] **Rastreador de hábitos / "pequenos vícios":** mini-cards por palavra-chave ou tag (ex.: *iFood: 9 pedidos · R$ 418 · média R$ 46*).
- [ ] **Simulador de chegada nas Metas (CDI/Selic):** slider *"Se eu guardar R$ X/mês, chego na meta em Out/2027"*.
- [ ] **Curadoria visual leve:** ícones/emojis personalizados em caixinhas e cartões + variações editoriais sutis de tema.

