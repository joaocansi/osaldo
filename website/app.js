(() => {
  const html = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');

  const SUN_SVG = `
    <circle cx="12" cy="12" r="4"></circle>
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
  `;
  const MOON_SVG = `
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
  `;

  function applyTheme(theme) {
    html.setAttribute('data-theme', theme);
    if (themeIcon) {
      themeIcon.innerHTML = theme === 'dark' ? SUN_SVG : MOON_SVG;
    }
    try {
      localStorage.setItem('saldo-site-theme', theme);
    } catch (_) {}
  }

  let initialTheme = 'dark';
  try {
    const saved = localStorage.getItem('saldo-site-theme');
    if (saved === 'light' || saved === 'dark') initialTheme = saved;
  } catch (_) {}
  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  }

  document.querySelectorAll('[data-set-theme]').forEach((card) => {
    card.addEventListener('click', () => {
      applyTheme(card.dataset.setTheme);
    });
  });

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      mobileDrawer.classList.toggle('open');
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => mobileDrawer.classList.remove('open'));
    });
  }

  // Interactive App Stage (only on landing page)
  const contentEl = document.getElementById('stageContent');
  if (!contentEl) return;

  const MONTHS = [
    {
      label: 'Novembro 2026',
      short: 'Nov 2026',
      free: 'R$ 6.520,00',
      delta: '+8,4% vs. out',
      income: 'R$ 12.100,00',
      outflow: 'R$ 5.580,00',
      pct: '46,1% da renda',
      invoice: 'R$ 2.140,00',
      usedPct: 46,
    },
    {
      label: 'Dezembro 2026',
      short: 'Dez 2026',
      free: 'R$ 7.450,00',
      delta: '+14,2% vs. nov',
      income: 'R$ 12.800,00',
      outflow: 'R$ 5.350,00',
      pct: '41,8% da renda',
      invoice: 'R$ 1.890,00',
      usedPct: 36,
    },
    {
      label: 'Janeiro 2027',
      short: 'Jan 2027',
      free: 'R$ 8.120,00',
      delta: 'Previsto (+9,0%)',
      income: 'R$ 12.800,00',
      outflow: 'R$ 4.680,00',
      pct: '36,5% da renda',
      invoice: 'R$ 940,00',
      usedPct: 28,
    },
  ];

  let monthIdx = 1;
  let currentView = 'overview';

  function updatePhone() {
    const m = MONTHS[monthIdx];
    const phoneMonth = document.getElementById('phoneMonth');
    const phoneFree = document.getElementById('phoneFree');
    const phoneFill = document.getElementById('phoneFill');
    const phoneUsed = document.getElementById('phoneUsed');
    const phoneInvoice = document.getElementById('phoneInvoice');
    if (phoneMonth) phoneMonth.textContent = m.short;
    if (phoneFree) phoneFree.textContent = m.free;
    if (phoneFill) phoneFill.style.width = `${m.usedPct}%`;
    if (phoneUsed) phoneUsed.textContent = `Usado: ${m.usedPct}%`;
    if (phoneInvoice) phoneInvoice.textContent = m.invoice;
  }

  function renderView(name) {
    const m = MONTHS[monthIdx];
    currentView = name;

    const views = {
      overview: `
        <div class="app-header">
          <div>
            <h2>Início</h2>
            <div class="app-header-sub">Resumo do fluxo mensal e disponibilidade real</div>
          </div>
          <div class="month-pill">
            <button class="month-btn" data-month="-1" aria-label="Mês anterior">‹</button>
            <span>${m.label}</span>
            <button class="month-btn" data-month="1" aria-label="Próximo mês">›</button>
          </div>
        </div>
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Livre para gastar</div>
            <div class="kpi-value tabular c-signal">${m.free}</div>
            <div class="kpi-meta pos">${m.delta}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Entradas</div>
            <div class="kpi-value tabular">${m.income}</div>
            <div class="kpi-meta">3 recebimentos</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Saídas & Fixos</div>
            <div class="kpi-value tabular">${m.outflow}</div>
            <div class="kpi-meta">${m.pct}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Faturas abertas</div>
            <div class="kpi-value tabular c-cobalt">${m.invoice}</div>
            <div class="kpi-meta blue">Fecha em 9 dias</div>
          </div>
        </div>
        <div class="app-lower">
          <div class="panel">
            <div class="panel-head">
              <span class="panel-title">Fluxo de caixa (6 meses)</span>
              <span class="panel-tag">Entradas × Saídas</span>
            </div>
            <div class="bars">
              <div class="bar-col"><div class="bar-pair"><div class="bar-in" style="height:76%;"></div><div class="bar-out" style="height:54%;"></div></div><span class="bar-lbl">Jul</span></div>
              <div class="bar-col"><div class="bar-pair"><div class="bar-in" style="height:82%;"></div><div class="bar-out" style="height:62%;"></div></div><span class="bar-lbl">Ago</span></div>
              <div class="bar-col"><div class="bar-pair"><div class="bar-in" style="height:79%;"></div><div class="bar-out" style="height:49%;"></div></div><span class="bar-lbl">Set</span></div>
              <div class="bar-col"><div class="bar-pair"><div class="bar-in" style="height:88%;"></div><div class="bar-out" style="height:58%;"></div></div><span class="bar-lbl">Out</span></div>
              <div class="bar-col"><div class="bar-pair"><div class="bar-in" style="height:84%;"></div><div class="bar-out" style="height:52%;"></div></div><span class="bar-lbl">Nov</span></div>
              <div class="bar-col current"><div class="bar-pair"><div class="bar-in" style="height:96%;"></div><div class="bar-out" style="height:42%;"></div></div><span class="bar-lbl" style="font-weight:700;color:var(--app-text);">Dez</span></div>
            </div>
          </div>
          <div class="panel">
            <div class="panel-head">
              <span class="panel-title">Lançamentos recentes</span>
              <span class="panel-tag">${m.short}</span>
            </div>
            <div class="tx-list">
              <div class="tx-row">
                <div class="tx-left">
                  <div class="tx-icon c-signal">+</div>
                  <div><div class="tx-name">Salário mensal</div><div class="tx-sub">Itaú · Recorrente</div></div>
                </div>
                <div class="tx-amt in tabular">+R$ 8.500,00</div>
              </div>
              <div class="tx-row">
                <div class="tx-left">
                  <div class="tx-icon">M</div>
                  <div><div class="tx-name">Aluguel apartamento</div><div class="tx-sub">Moradia · Fixo</div></div>
                </div>
                <div class="tx-amt out tabular">-R$ 2.400,00</div>
              </div>
              <div class="tx-row">
                <div class="tx-left">
                  <div class="tx-icon">A</div>
                  <div><div class="tx-name">Supermercado Zona Sul</div><div class="tx-sub">Cartão Black · 1x</div></div>
                </div>
                <div class="tx-amt out tabular">-R$ 486,40</div>
              </div>
            </div>
          </div>
        </div>
      `,
      accounts: `
        <div class="app-header">
          <div>
            <h2>Contas & Cartões</h2>
            <div class="app-header-sub">Separação nítida entre saldo em conta e limite de crédito</div>
          </div>
          <div class="month-pill"><span>Saldo total:</span><span class="tabular c-signal">R$ 15.640,50</span></div>
        </div>
        <div class="kpi-grid" style="grid-template-columns: repeat(2, 1fr);">
          <div class="kpi-card">
            <div class="kpi-label">Conta Corrente · Itaú</div>
            <div class="kpi-value tabular c-signal">R$ 11.240,50</div>
            <div class="kpi-meta">Liquidez imediata · 14 lançamentos no mês</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Reserva · NuConta</div>
            <div class="kpi-value tabular">R$ 4.400,00</div>
            <div class="kpi-meta pos">+R$ 600,00 aportados em dez</div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head">
            <span class="panel-title">Cartões de crédito ativos</span>
            <span class="panel-tag">Fatura ${m.label}</span>
          </div>
          <div class="tx-list">
            <div class="tx-row">
              <div class="tx-left">
                <div class="tx-icon c-cobalt">UV</div>
                <div><div class="tx-name">Ultravioleta Black ·•• 4821</div><div class="tx-sub">Fecha dia 15 · Vence dia 22 · Limite livre R$ 8.110,00</div></div>
              </div>
              <div class="tx-amt tabular c-cobalt">${m.invoice}</div>
            </div>
            <div class="tx-row">
              <div class="tx-left">
                <div class="tx-icon">XP</div>
                <div><div class="tx-name">Visa Infinite ·•• 9012</div><div class="tx-sub">Fecha dia 20 · Vence dia 28 · Sem compras pendentes</div></div>
              </div>
              <div class="tx-amt tabular">R$ 0,00</div>
            </div>
          </div>
        </div>
      `,
      agenda: `
        <div class="app-header">
          <div>
            <h2>Agenda & Fixos</h2>
            <div class="app-header-sub">Previsibilidade de contas recorrentes e compras parceladas</div>
          </div>
          <div class="month-pill"><span>Comprometido:</span><span class="tabular c-cobalt">R$ 3.363,22</span></div>
        </div>
        <div class="panel">
          <div class="panel-head">
            <span class="panel-title">Próximos vencimentos — ${m.label}</span>
            <span class="panel-tag">Agenda · Por banco · Lista</span>
          </div>
          <div class="tx-list">
            <div class="tx-row">
              <div class="tx-left">
                <div class="tx-icon c-signal">05</div>
                <div><div class="tx-name">Aluguel apartamento</div><div class="tx-sub">Itaú · Recorrente mensal · Pago</div></div>
              </div>
              <div class="tx-amt tabular">R$ 2.400,00</div>
            </div>
            <div class="tx-row">
              <div class="tx-left">
                <div class="tx-icon c-amber">10</div>
                <div><div class="tx-name">Internet Fibra 600MB</div><div class="tx-sub">Itaú · Recorrente mensal · Pendente</div></div>
              </div>
              <div class="tx-amt tabular">R$ 129,90</div>
            </div>
            <div class="tx-row">
              <div class="tx-left">
                <div class="tx-icon c-cobalt">15</div>
                <div><div class="tx-name">Notebook · Parcela 4/12</div><div class="tx-sub">Ultravioleta Black · Parcelada</div></div>
              </div>
              <div class="tx-amt tabular">R$ 833,32</div>
            </div>
          </div>
        </div>
      `,
      assistant: `
        <div class="app-header">
          <div>
            <h2>Assistente IA</h2>
            <div class="app-header-sub">Consulte dados reais ou crie lançamentos por texto com revisão obrigatória</div>
          </div>
          <div class="month-pill"><span class="c-signal">●</span><span>BYOK · Privado</span></div>
        </div>
        <div class="panel" style="display:flex;flex-direction:column;gap:12px;">
          <div style="align-self:flex-end;background:var(--app-surface-high);border:1px solid var(--app-border);padding:11px 14px;border-radius:12px;font-size:13px;max-width:78%;">
            Quanto gastei com alimentação neste mês e cria uma despesa de R$ 84 no mercado hoje no Itaú.
          </div>
          <div style="background:var(--app-surface-2);border:1px solid var(--emerald-border);padding:14px;border-radius:12px;font-size:13px;line-height:1.6;">
            <div class="c-signal" style="font-size:11px;font-weight:700;margin-bottom:6px;">✓ 2 ferramentas executadas localmente</div>
            Em ${m.label.toLowerCase()} você gastou <strong class="tabular">R$ 912,40</strong> em <strong>Alimentação</strong> (60,8% do orçamento de R$ 1.500,00).<br/>
            Também deixei o rascunho de <strong class="tabular">R$ 84,00</strong> pronto para sua revisão:
            <div style="margin-top:10px;display:inline-flex;gap:8px;flex-wrap:wrap;">
              <span style="background:var(--emerald);color:#062118;font-weight:700;padding:6px 12px;border-radius:8px;font-size:12px;">✓ Confirmar lançamento</span>
              <span style="background:var(--app-surface-high);color:var(--app-text);font-weight:600;padding:6px 12px;border-radius:8px;font-size:12px;">Editar campos</span>
            </div>
          </div>
        </div>
      `,
      ledger: `
        <div class="app-header">
          <div>
            <h2>Extrato Tabular</h2>
            <div class="app-header-sub">Leitura de alta densidade para conferência rápida no desktop</div>
          </div>
          <div class="month-pill"><span>Modo:</span><span class="c-cobalt">Planilha</span></div>
        </div>
        <div class="panel" style="padding:10px 14px;overflow-x:auto;">
          <table class="ledger-table">
            <thead>
              <tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Conta</th><th class="right">Valor</th></tr>
            </thead>
            <tbody>
              <tr><td class="tabular">06/12</td><td><strong>Supermercado Zona Sul</strong></td><td>Alimentação</td><td>Cartão Black</td><td class="right tabular">-R$ 486,40</td></tr>
              <tr><td class="tabular">05/12</td><td><strong>Salário Mensal</strong></td><td>Receita</td><td>Itaú</td><td class="right tabular c-signal">+R$ 8.500,00</td></tr>
              <tr><td class="tabular">05/12</td><td><strong>Aluguel apartamento</strong></td><td>Moradia</td><td>Itaú</td><td class="right tabular">-R$ 2.400,00</td></tr>
              <tr><td class="tabular">04/12</td><td><strong>Academia Smart</strong></td><td>Saúde</td><td>Cartão Black</td><td class="right tabular">-R$ 139,90</td></tr>
            </tbody>
          </table>
        </div>
      `,
      budgets: `
        <div class="app-header">
          <div>
            <h2>Orçamento Mensal</h2>
            <div class="app-header-sub">Acompanhamento do ritmo por categoria em tempo real</div>
          </div>
          <div class="month-pill"><span>Total:</span><span class="tabular c-signal">64% utilizado</span></div>
        </div>
        <div class="panel" style="display:flex;flex-direction:column;gap:12px;">
          <div class="budget-row">
            <div class="budget-top"><strong>Moradia</strong><span class="tabular">R$ 2.400,00 / R$ 2.600,00</span></div>
            <div class="budget-track"><div class="budget-fill warn" style="width:92%;"></div></div>
          </div>
          <div class="budget-row">
            <div class="budget-top"><strong>Alimentação</strong><span class="tabular">R$ 912,40 / R$ 1.500,00</span></div>
            <div class="budget-track"><div class="budget-fill" style="width:61%;"></div></div>
          </div>
          <div class="budget-row">
            <div class="budget-top"><strong>Transporte</strong><span class="tabular">R$ 320,00 / R$ 650,00</span></div>
            <div class="budget-track"><div class="budget-fill" style="width:49%;"></div></div>
          </div>
          <div class="budget-row">
            <div class="budget-top"><strong>Lazer</strong><span class="tabular">R$ 180,00 / R$ 600,00</span></div>
            <div class="budget-track"><div class="budget-fill" style="width:30%;"></div></div>
          </div>
        </div>
      `,
    };

    contentEl.innerHTML = views[name] || views.overview;

    document.querySelectorAll('.stage-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === name);
    });
    document.querySelectorAll('.sb-item[data-nav]').forEach((s) => {
      s.classList.toggle('active', s.dataset.nav === name);
    });

    contentEl.querySelectorAll('.month-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = Number(btn.dataset.month);
        monthIdx = (monthIdx + dir + MONTHS.length) % MONTHS.length;
        updatePhone();
        renderView(currentView);
      });
    });
  }

  document.querySelectorAll('.stage-tab').forEach((b) => {
    b.addEventListener('click', () => renderView(b.dataset.view));
  });
  document.querySelectorAll('.sb-item[data-nav]').forEach((s) => {
    s.addEventListener('click', () => renderView(s.dataset.nav));
  });

  updatePhone();
  renderView('overview');
})();
