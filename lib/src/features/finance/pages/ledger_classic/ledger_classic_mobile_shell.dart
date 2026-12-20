import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../ledger_classic_consultas.dart';
import 'classic_palette.dart';
import 'ledger_classic_analytics_tab.dart';
import 'ledger_classic_settings_tab.dart';

enum _MobileClassicTab { razao, contas, analises, consultas, config }

/// Ledger Classic Mobile Shell:
/// - Persistent top bar (SALDO · ‹ Mês › · ⚙)
/// - 2x2 hairline KPI block + dense 2-line accounting register with running balance
/// - Contas & Cartões hairline tables
/// - Análises, Consultas (non-chat), and Configurações (with instant Classic/Modern switch)
/// - Classic 5-slot bottom bar with centered + button
class LedgerClassicMobileShell extends StatefulWidget {
  const LedgerClassicMobileShell({
    super.key,
    required this.dark,
    required this.accounts,
    required this.transactions,
    required this.budgets,
    required this.month,
    required this.settings,
    required this.sync,
    required this.assistant,
    required this.balanceFor,
    required this.invoiceSummaryFor,
    required this.availableFor,
    required this.onMonthChanged,
    required this.onToggleTheme,
    required this.onNewTransaction,
    required this.onEditTransaction,
    required this.onMarkPaid,
    required this.onAddAccount,
    required this.onOpenAccount,
    required this.onPayCard,
    required this.onSaveDraftDirectly,
    required this.onAccountDraft,
    required this.onFactoryReset,
  });

  final bool dark;
  final List<FinanceAccount> accounts;
  final List<FinanceTransaction> transactions;
  final List<FinanceBudget> budgets;
  final DateTime month;
  final SettingsController settings;
  final DriveSyncController sync;
  final AssistantService assistant;
  final double Function(FinanceAccount) balanceFor;
  final CardInvoiceSummary Function(FinanceAccount, DateTime) invoiceSummaryFor;
  final double Function(FinanceAccount) availableFor;
  final ValueChanged<DateTime> onMonthChanged;
  final VoidCallback onToggleTheme;
  final ValueChanged<TransactionDraft?> onNewTransaction;
  final ValueChanged<FinanceTransaction> onEditTransaction;
  final ValueChanged<FinanceTransaction> onMarkPaid;
  final VoidCallback onAddAccount;
  final ValueChanged<FinanceAccount> onOpenAccount;
  final void Function(FinanceAccount, CardInvoiceSummary) onPayCard;
  final Future<bool> Function(TransactionDraft) onSaveDraftDirectly;
  final Future<FinanceAccount?> Function(AccountDraft) onAccountDraft;
  final Future<void> Function() onFactoryReset;

  @override
  State<LedgerClassicMobileShell> createState() =>
      _LedgerClassicMobileShellState();
}

class _LedgerClassicMobileShellState extends State<LedgerClassicMobileShell> {
  _MobileClassicTab _tab = _MobileClassicTab.razao;

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    final cash = CashAccountsSummary.compute(
      cashAccounts: widget.accounts.where((a) => !a.isCard).toList(growable: false),
      transactions: widget.transactions,
      month: widget.month,
      balanceFor: widget.balanceFor,
    );
    final cards = CreditCardsSummary.compute(
      cards: widget.accounts.where((a) => a.isCard).toList(growable: false),
      transactions: widget.transactions,
      month: widget.month,
      invoiceSummaryFor: widget.invoiceSummaryFor,
      availableFor: widget.availableFor,
    );

    return Scaffold(
      backgroundColor: c.bg,
      body: SafeArea(
        child: Column(
          children: [
            // Persistent Top Bar
            Container(
              height: 44,
              padding: const EdgeInsets.symmetric(horizontal: 10),
              decoration: BoxDecoration(
                color: c.toolbar,
                border: Border(bottom: BorderSide(color: c.border)),
              ),
              child: Row(
                children: [
                  Text(
                    'SALDO',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1,
                      color: c.ink,
                    ),
                  ),
                  const Spacer(),
                  LedgerButton(
                    label: '‹',
                    onTap: () => widget.onMonthChanged(addMonths(widget.month, -1)),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    child: Text(
                      monthLabel(widget.month),
                      style: c.mono(size: 12, weight: FontWeight.w700),
                    ),
                  ),
                  LedgerButton(
                    label: '›',
                    onTap: () => widget.onMonthChanged(addMonths(widget.month, 1)),
                  ),
                  const Spacer(),
                  InkWell(
                    onTap: () => setState(() => _tab = _MobileClassicTab.config),
                    child: Container(
                      width: 30,
                      height: 28,
                      decoration: BoxDecoration(
                        color: _tab == _MobileClassicTab.config ? c.accentBg : c.bg,
                        border: Border.all(color: c.border),
                        borderRadius: BorderRadius.circular(3),
                      ),
                      child: Icon(
                        Icons.settings_outlined,
                        size: 15,
                        color: _tab == _MobileClassicTab.config ? c.accentInk : c.muted,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: switch (_tab) {
                _MobileClassicTab.razao => _buildRazao(c, cash, cards),
                _MobileClassicTab.contas => _buildContas(c, cash, cards),
                _MobileClassicTab.analises => LedgerClassicAnalyticsTab(
                  transactions: widget.transactions,
                  accounts: widget.accounts,
                  month: widget.month,
                  onMonthChanged: widget.onMonthChanged,
                  balanceFor: widget.balanceFor,
                  invoiceSummaryFor: widget.invoiceSummaryFor,
                ),
                _MobileClassicTab.consultas => LedgerClassicConsultasTab(
                  service: widget.assistant,
                  settings: widget.settings.ai,
                  accounts: widget.accounts,
                  onSaveDraftDirectly: widget.onSaveDraftDirectly,
                  onEditDraft: (d) async => widget.onNewTransaction(d),
                  onAccountDraft: widget.onAccountDraft,
                ),
                _MobileClassicTab.config => LedgerClassicSettingsTab(
                  controller: widget.settings,
                  sync: widget.sync,
                  dark: widget.dark,
                  onTheme: widget.onToggleTheme,
                  onFactoryReset: widget.onFactoryReset,
                ),
              },
            ),
          ],
        ),
      ),
      bottomNavigationBar: Container(
        height: 54,
        decoration: BoxDecoration(
          color: c.toolbar,
          border: Border(top: BorderSide(color: c.border)),
        ),
        child: SafeArea(
          top: false,
          child: Row(
            children: [
              _navItem(c, _MobileClassicTab.razao, Icons.table_rows_outlined, 'Razão'),
              _navItem(c, _MobileClassicTab.contas, Icons.account_balance_outlined, 'Contas'),
              Expanded(
                child: Center(
                  child: InkWell(
                    onTap: () => widget.onNewTransaction(null),
                    borderRadius: BorderRadius.circular(3),
                    child: Container(
                      width: 40,
                      height: 34,
                      decoration: BoxDecoration(
                        color: c.accentBg,
                        borderRadius: BorderRadius.circular(3),
                      ),
                      child: Icon(Icons.add, size: 20, color: c.accentInk),
                    ),
                  ),
                ),
              ),
              _navItem(c, _MobileClassicTab.analises, Icons.analytics_outlined, 'Análises'),
              _navItem(c, _MobileClassicTab.consultas, Icons.terminal_outlined, 'Consultas'),
            ],
          ),
        ),
      ),
    );
  }

  Widget _navItem(
    LedgerPalette c,
    _MobileClassicTab target,
    IconData icon,
    String label,
  ) {
    final active = _tab == target;
    final color = active ? c.blue : c.muted;
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _tab = target),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 17, color: color),
            const SizedBox(height: 2),
            Text(
              label,
              style: TextStyle(
                fontSize: 10.5,
                fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                color: color,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRazao(
    LedgerPalette c,
    CashAccountsSummary cash,
    CreditCardsSummary cards,
  ) {
    final accMap = {for (final a in widget.accounts) a.id: a.name};
    final monthTx = widget.transactions
        .where((t) => sameMonth(t.dueDate, widget.month))
        .toList()
      ..sort((a, b) => a.dueDate.compareTo(b.dueDate));
    var running = cash.totalBalance;
    final rows = <(FinanceTransaction, double)>[];
    for (final tx in monthTx) {
      running += tx.isIncome ? tx.amount : (tx.isExpense ? -tx.amount : 0);
      rows.add((tx, running));
    }
    final reversed = rows.reversed.toList(growable: false);

    return ListView(
      children: [
        // 2x2 Hairline KPI Block
        Container(
          decoration: BoxDecoration(
            color: c.bg,
            border: Border(bottom: BorderSide(color: c.border)),
          ),
          child: Column(
            children: [
              Row(
                children: [
                  _kpiCell(c, 'DISPONÍVEL', money(cash.totalBalance), c.ink, rightBorder: true, bottomBorder: true),
                  _kpiCell(c, 'PROJETADO', money(cash.totalProjectedBalance), c.blue, bottomBorder: true),
                ],
              ),
              Row(
                children: [
                  _kpiCell(c, 'FATURAS ABERTAS', money(cards.totalOpenInvoices), c.red, rightBorder: true),
                  _kpiCell(c, 'ENTRADAS MÊS', '+${money(cash.totalMonthIncome)}', c.green),
                ],
              ),
            ],
          ),
        ),
        Container(
          height: 26,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: BoxDecoration(
            color: c.head,
            border: Border(bottom: BorderSide(color: c.border)),
          ),
          child: Row(
            children: [
              Text('RAZÃO (${reversed.length})', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: c.muted)),
              const Spacer(),
              Text('VALOR / ACUM.', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: c.muted)),
            ],
          ),
        ),
        if (reversed.isEmpty)
          Padding(
            padding: const EdgeInsets.all(24),
            child: Center(
              child: Text('Sem lançamentos neste mês.', style: TextStyle(fontSize: 12.5, color: c.muted)),
            ),
          )
        else
          for (var i = 0; i < reversed.length; i++)
            _txRow(c, i, reversed[i].$1, reversed[i].$2, accMap),
      ],
    );
  }

  Widget _txRow(
    LedgerPalette c,
    int index,
    FinanceTransaction tx,
    double running,
    Map<String, String> accMap,
  ) => InkWell(
    onTap: () => widget.onEditTransaction(tx),
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: index.isEven ? c.rowEven : c.rowOdd,
        border: Border(bottom: BorderSide(color: c.grid)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(shortDate(tx.dueDate).substring(0, 5), style: c.mono(size: 11, color: c.muted)),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        tx.name,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: c.ink),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  '${tx.category} · ${accMap[tx.accountId] ?? '—'} · ${tx.status == 'paid' ? 'PAGO' : 'PEND'}',
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 11, color: c.muted),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '${tx.isIncome ? '+' : '-'}${money(tx.amount)}',
                style: c.mono(
                  size: 12.5,
                  weight: FontWeight.w700,
                  color: tx.isIncome ? c.green : c.red,
                ),
              ),
              Text(money(running), style: c.mono(size: 10, color: c.muted)),
            ],
          ),
        ],
      ),
    ),
  );

  Widget _buildContas(
    LedgerPalette c,
    CashAccountsSummary cash,
    CreditCardsSummary cards,
  ) => ListView(
    children: [
      Container(
        height: 30,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: c.head,
          border: Border(bottom: BorderSide(color: c.border)),
        ),
        child: Row(
          children: [
            Text('CONTAS (${cash.overviews.length})', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: c.muted)),
            const Spacer(),
            Text(money(cash.totalBalance), style: c.mono(size: 11.5, weight: FontWeight.w700)),
            const SizedBox(width: 8),
            InkWell(
              onTap: widget.onAddAccount,
              child: Text('+ NOVA', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: c.blue)),
            ),
          ],
        ),
      ),
      for (var i = 0; i < cash.overviews.length; i++)
        InkWell(
          onTap: () => widget.onOpenAccount(cash.overviews[i].account),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
            decoration: BoxDecoration(
              color: i.isEven ? c.rowEven : c.rowOdd,
              border: Border(bottom: BorderSide(color: c.grid)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(cash.overviews[i].account.name, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: c.ink)),
                      Text(accountKindLabel(cash.overviews[i].account.kind), style: TextStyle(fontSize: 11, color: c.muted)),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(money(cash.overviews[i].balance), style: c.mono(size: 13, weight: FontWeight.w700)),
                    Text('Proj. ${money(cash.overviews[i].projectedBalance)}', style: c.mono(size: 10.5, color: c.blue)),
                  ],
                ),
              ],
            ),
          ),
        ),
      const SizedBox(height: 10),
      Container(
        height: 30,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: c.head,
          border: Border.symmetric(horizontal: BorderSide(color: c.border)),
        ),
        child: Row(
          children: [
            Text('CARTÕES (${cards.overviews.length})', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: c.muted)),
            const Spacer(),
            Text(money(cards.totalOpenInvoices), style: c.mono(size: 11.5, weight: FontWeight.w700, color: c.red)),
          ],
        ),
      ),
      for (var i = 0; i < cards.overviews.length; i++)
        InkWell(
          onTap: () => widget.onOpenAccount(cards.overviews[i].card),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
            decoration: BoxDecoration(
              color: i.isEven ? c.rowEven : c.rowOdd,
              border: Border(bottom: BorderSide(color: c.grid)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(cards.overviews[i].card.name, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: c.ink)),
                      Text(
                        'Limite ${money(cards.overviews[i].card.limit)} · Disp. ${money(cards.overviews[i].availableLimit)}',
                        style: TextStyle(fontSize: 11, color: c.muted),
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(money(cards.overviews[i].invoice.remaining), style: c.mono(size: 13, weight: FontWeight.w700, color: c.red)),
                    if (cards.overviews[i].invoice.remaining > 0)
                      InkWell(
                        onTap: () => widget.onPayCard(cards.overviews[i].card, cards.overviews[i].invoice),
                        child: Text('PAGAR', style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: c.blue)),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
    ],
  );

  Widget _kpiCell(
    LedgerPalette c,
    String label,
    String value,
    Color color, {
    bool rightBorder = false,
    bool bottomBorder = false,
  }) => Expanded(
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        border: Border(
          right: rightBorder ? BorderSide(color: c.grid) : BorderSide.none,
          bottom: bottomBorder ? BorderSide(color: c.grid) : BorderSide.none,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w700, color: c.muted)),
          const SizedBox(height: 2),
          Text(value, style: c.mono(size: 13.5, weight: FontWeight.w700, color: color)),
        ],
      ),
    ),
  );
}
