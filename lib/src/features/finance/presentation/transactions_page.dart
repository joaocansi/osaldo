import 'package:flutter/material.dart';

import '../../../app/app_controller.dart';
import '../../../app/app_theme.dart';
import '../../../core/format/formatters.dart';
import '../data/finance_repository.dart';
import '../domain/finance_models.dart';
import 'widgets/finance_dialogs.dart';
import 'widgets/month_navigator.dart';

class TransactionsPage extends StatefulWidget {
  const TransactionsPage({super.key, required this.controller});

  final AppController controller;

  @override
  State<TransactionsPage> createState() => _TransactionsPageState();
}

class _TransactionsPageState extends State<TransactionsPage> {
  String _search = '';
  TransactionTargetType? _targetTypeFilter;
  TransactionDirection? _directionFilter;

  @override
  Widget build(BuildContext context) {
    final controller = widget.controller;
    final selectedMonth = controller.statementMonth;

    final filtered = controller.allTransactions.where((tx) {
      if (selectedMonth != 'ALL' && monthKeyFromIso(tx.date) != selectedMonth) {
        return false;
      }
      if (_targetTypeFilter != null && tx.targetType != _targetTypeFilter) {
        return false;
      }
      if (_directionFilter != null && tx.direction != _directionFilter) {
        return false;
      }
      if (_search.trim().isNotEmpty) {
        final q = _search.trim().toLowerCase();
        final hay = '${tx.description} ${tx.category} ${tx.targetName} ${tx.paymentMethod ?? ''}'
            .toLowerCase();
        if (!hay.contains(q)) return false;
      }
      return true;
    }).toList();

    final groups = groupTransactionsByMonth(filtered);
    final totalIncome = filtered
        .where((t) => t.direction == TransactionDirection.income)
        .fold<int>(0, (s, t) => s + t.amountCents);
    final totalExpense = filtered
        .where((t) => t.direction == TransactionDirection.expense)
        .fold<int>(0, (s, t) => s + t.amountCents);

    return ListView(
      padding: const EdgeInsets.all(24),
      children: <Widget>[
        MonthNavigator(
          selectedMonth: selectedMonth,
          availableMonths: controller.availableMonths,
          allowAll: true,
          label: 'Organizar por mês',
          onChanged: controller.setStatementMonth,
        ),
        const SizedBox(height: 16),

        // Filtros claros
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Wrap(
              spacing: 12,
              runSpacing: 12,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: <Widget>[
                SizedBox(
                  width: 280,
                  child: TextField(
                    decoration: const InputDecoration(
                      prefixIcon: Icon(Icons.search),
                      hintText: 'Buscar descrição, categoria ou conta...',
                    ),
                    onChanged: (v) => setState(() => _search = v),
                  ),
                ),
                SegmentedButton<String>(
                  segments: const <ButtonSegment<String>>[
                    ButtonSegment(value: 'ALL', label: Text('Tudo')),
                    ButtonSegment(value: 'ACCOUNT', label: Text('Contas')),
                    ButtonSegment(value: 'CARD', label: Text('Cartões')),
                  ],
                  selected: <String>{
                    _targetTypeFilter == null ? 'ALL' : _targetTypeFilter!.code,
                  },
                  onSelectionChanged: (sel) {
                    final v = sel.first;
                    setState(() {
                      if (v == 'ALL') {
                        _targetTypeFilter = null;
                      } else {
                        _targetTypeFilter = TransactionTargetType.fromCode(v);
                      }
                    });
                  },
                ),
                SegmentedButton<String>(
                  segments: const <ButtonSegment<String>>[
                    ButtonSegment(value: 'ALL', label: Text('Todos')),
                    ButtonSegment(value: 'INCOME', label: Text('Entradas')),
                    ButtonSegment(value: 'EXPENSE', label: Text('Saídas')),
                  ],
                  selected: <String>{
                    _directionFilter == null ? 'ALL' : _directionFilter!.code,
                  },
                  onSelectionChanged: (sel) {
                    final v = sel.first;
                    setState(() {
                      if (v == 'ALL') {
                        _directionFilter = null;
                      } else {
                        _directionFilter = TransactionDirection.fromCode(v);
                      }
                    });
                  },
                ),
                FilledButton.icon(
                  onPressed: () => showCreateTransactionDialog(context, controller),
                  icon: const Icon(Icons.add),
                  label: const Text('Nova transação'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),

        // Resumo do filtro
        Wrap(
          spacing: 14,
          runSpacing: 14,
          children: <Widget>[
            _SummaryPill(
              label: 'Lançamentos',
              value: '${filtered.length}',
              color: OsaldoColors.green900,
            ),
            _SummaryPill(
              label: 'Entradas',
              value: '+ ${formatCents(totalIncome)}',
              color: OsaldoColors.income,
            ),
            _SummaryPill(
              label: 'Saídas',
              value: '- ${formatCents(totalExpense)}',
              color: OsaldoColors.expense,
            ),
          ],
        ),
        const SizedBox(height: 18),

        if (groups.isEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 42, horizontal: 20),
              child: Column(
                children: <Widget>[
                  Text(
                    'Nenhuma transação encontrada neste período',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Mude o mês acima, clique em "Ver todos" ou registre um novo lançamento.',
                    style: TextStyle(color: OsaldoColors.muted),
                  ),
                ],
              ),
            ),
          )
        else
          ...groups.map(
            (group) => Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Card(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: <Widget>[
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                      decoration: const BoxDecoration(
                        color: OsaldoColors.beige100,
                        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
                        border: Border(bottom: BorderSide(color: OsaldoColors.beige200)),
                      ),
                      child: Wrap(
                        spacing: 16,
                        runSpacing: 8,
                        alignment: WrapAlignment.spaceBetween,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: <Widget>[
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              Text(group.label, style: Theme.of(context).textTheme.titleLarge),
                              Text(
                                '${group.transactions.length} movimentação(ões)',
                                style: Theme.of(context).textTheme.bodySmall,
                              ),
                            ],
                          ),
                          Wrap(
                            spacing: 14,
                            runSpacing: 6,
                            children: <Widget>[
                              Text(
                                'Entradas: +${formatCents(group.incomeCents)}',
                                style: const TextStyle(
                                  color: OsaldoColors.income,
                                  fontWeight: FontWeight.w600,
                                  fontFeatures: tabularNumbers,
                                ),
                              ),
                              Text(
                                'Saídas: -${formatCents(group.expenseCents)}',
                                style: const TextStyle(
                                  color: OsaldoColors.expense,
                                  fontWeight: FontWeight.w600,
                                  fontFeatures: tabularNumbers,
                                ),
                              ),
                              Text(
                                'Saldo: ${group.netCents >= 0 ? '+' : ''}${formatCents(group.netCents)}',
                                style: TextStyle(
                                  color: group.netCents >= 0
                                      ? OsaldoColors.green900
                                      : OsaldoColors.expense,
                                  fontWeight: FontWeight.w700,
                                  fontFeatures: tabularNumbers,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    ...group.transactions.map(
                      (tx) => Column(
                        children: <Widget>[
                          ListTile(
                            contentPadding:
                                const EdgeInsets.symmetric(horizontal: 20, vertical: 6),
                            leading: CircleAvatar(
                              backgroundColor: tx.direction == TransactionDirection.income
                                  ? OsaldoColors.incomeBg
                                  : OsaldoColors.beige100,
                              child: Icon(
                                tx.direction == TransactionDirection.income
                                    ? Icons.south_west_rounded
                                    : Icons.north_east_rounded,
                                color: tx.direction == TransactionDirection.income
                                    ? OsaldoColors.income
                                    : OsaldoColors.green900,
                                size: 20,
                              ),
                            ),
                            title: Row(
                              children: <Widget>[
                                Expanded(
                                  child: Text(
                                    tx.description,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w600,
                                      fontSize: 16,
                                    ),
                                  ),
                                ),
                                if (tx.isFromVoiceAi)
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 3,
                                    ),
                                    decoration: BoxDecoration(
                                      color: OsaldoColors.green100,
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: const Text(
                                      'Voz IA',
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w700,
                                        color: OsaldoColors.green900,
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                            subtitle: Text(
                              '${formatDateShort(tx.date)} · ${tx.targetType == TransactionTargetType.card ? 'Cartão: ' : 'Conta: '}${tx.targetName} · ${tx.category}${tx.paymentMethod != null ? ' · ${tx.paymentMethod}' : ''}',
                              style: const TextStyle(color: OsaldoColors.muted, fontSize: 14),
                            ),
                            trailing: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: <Widget>[
                                Text(
                                  '${tx.direction == TransactionDirection.income ? '+' : '-'} ${formatCents(tx.amountCents)}',
                                  style: TextStyle(
                                    fontWeight: FontWeight.w700,
                                    fontSize: 16,
                                    fontFeatures: tabularNumbers,
                                    color: tx.direction == TransactionDirection.income
                                        ? OsaldoColors.income
                                        : OsaldoColors.expense,
                                  ),
                                ),
                                const SizedBox(width: 6),
                                IconButton(
                                  tooltip: 'Excluir transação',
                                  icon: const Icon(
                                    Icons.delete_outline,
                                    color: OsaldoColors.expense,
                                  ),
                                  onPressed: () => controller.deleteTransaction(tx.id),
                                ),
                              ],
                            ),
                          ),
                          const Divider(height: 1),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}

class _SummaryPill extends StatelessWidget {
  const _SummaryPill({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text(label, style: const TextStyle(color: OsaldoColors.muted, fontSize: 14)),
            const SizedBox(height: 2),
            Text(
              value,
              style: TextStyle(
                color: color,
                fontSize: 19,
                fontWeight: FontWeight.w700,
                fontFeatures: tabularNumbers,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
