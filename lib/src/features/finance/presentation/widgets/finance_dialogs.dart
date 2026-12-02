import 'package:flutter/material.dart';

import '../../../../app/app_controller.dart';
import '../../../../app/app_theme.dart';
import '../../../../core/format/formatters.dart';
import '../../data/finance_repository.dart';
import '../../domain/finance_models.dart';
import 'month_navigator.dart';

Future<void> showCreateAccountDialog(BuildContext context, AppController controller) async {
  final nameCtrl = TextEditingController();
  final instCtrl = TextEditingController(text: 'Controle Pessoal');
  final balanceCtrl = TextEditingController(text: '0,00');
  AccountKind kind = AccountKind.checking;
  String? error;
  bool saving = false;

  await showDialog<void>(
    context: context,
    builder: (dialogCtx) => StatefulBuilder(
      builder: (ctx, setState) => AlertDialog(
        backgroundColor: OsaldoColors.white,
        title: const Text('Nova conta'),
        content: SizedBox(
          width: 440,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Nome da conta',
                    hintText: 'Ex.: Carteira, Conta Corrente, Reserva',
                  ),
                  autofocus: true,
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: instCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Banco ou origem',
                    hintText: 'Ex.: Itaú, Nubank, Dinheiro',
                  ),
                ),
                const SizedBox(height: 14),
                DropdownButtonFormField<AccountKind>(
                  initialValue: kind,
                  decoration: const InputDecoration(labelText: 'Tipo de conta'),
                  items: AccountKind.values
                      .map((k) => DropdownMenuItem(value: k, child: Text(k.label)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setState(() => kind = v);
                  },
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: balanceCtrl,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true),
                  decoration: const InputDecoration(
                    labelText: 'Saldo inicial (R\$)',
                    hintText: '0,00',
                  ),
                ),
                if (error != null) ...<Widget>[
                  const SizedBox(height: 12),
                  Text(error!, style: const TextStyle(color: OsaldoColors.expense)),
                ],
              ],
            ),
          ),
        ),
        actions: <Widget>[
          OutlinedButton(
            onPressed: saving ? null : () => Navigator.of(dialogCtx).pop(),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            onPressed: saving
                ? null
                : () async {
                    if (nameCtrl.text.trim().length < 2) {
                      setState(() => error = 'Informe o nome da conta.');
                      return;
                    }
                    setState(() {
                      saving = true;
                      error = null;
                    });
                    try {
                      await controller.createAccount(
                        name: nameCtrl.text,
                        institutionName: instCtrl.text,
                        kind: kind,
                        initialBalanceCents: parseCurrencyToCents(balanceCtrl.text),
                      );
                      if (dialogCtx.mounted) Navigator.of(dialogCtx).pop();
                    } catch (e) {
                      setState(() {
                        saving = false;
                        error = e.toString();
                      });
                    }
                  },
            child: Text(saving ? 'Salvando...' : 'Criar conta'),
          ),
        ],
      ),
    ),
  );
}

Future<void> showCreateCardDialog(BuildContext context, AppController controller) async {
  final nameCtrl = TextEditingController();
  final instCtrl = TextEditingController(text: 'Cartão Pessoal');
  final digitsCtrl = TextEditingController();
  final limitCtrl = TextEditingController(text: '3000,00');
  final closeCtrl = TextEditingController(text: '20');
  final dueCtrl = TextEditingController(text: '5');
  CardBrand brand = CardBrand.mastercard;
  String? error;
  bool saving = false;

  await showDialog<void>(
    context: context,
    builder: (dialogCtx) => StatefulBuilder(
      builder: (ctx, setState) => AlertDialog(
        backgroundColor: OsaldoColors.white,
        title: const Text('Novo cartão de crédito'),
        content: SizedBox(
          width: 460,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Nome do cartão',
                    hintText: 'Ex.: Nubank Roxinho, Visa Black',
                  ),
                  autofocus: true,
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: instCtrl,
                  decoration: const InputDecoration(labelText: 'Banco / Emissor'),
                ),
                const SizedBox(height: 14),
                Row(
                  children: <Widget>[
                    Expanded(
                      child: DropdownButtonFormField<CardBrand>(
                        initialValue: brand,
                        decoration: const InputDecoration(labelText: 'Bandeira'),
                        items: CardBrand.values
                            .map((b) => DropdownMenuItem(value: b, child: Text(b.label)))
                            .toList(),
                        onChanged: (v) {
                          if (v != null) setState(() => brand = v);
                        },
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: TextField(
                        controller: digitsCtrl,
                        maxLength: 4,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(
                          labelText: 'Últimos 4 dígitos',
                          counterText: '',
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: limitCtrl,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  decoration: const InputDecoration(labelText: 'Limite total (R\$)'),
                ),
                const SizedBox(height: 14),
                Row(
                  children: <Widget>[
                    Expanded(
                      child: TextField(
                        controller: closeCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Dia fechamento'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: TextField(
                        controller: dueCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Dia vencimento'),
                      ),
                    ),
                  ],
                ),
                if (error != null) ...<Widget>[
                  const SizedBox(height: 12),
                  Text(error!, style: const TextStyle(color: OsaldoColors.expense)),
                ],
              ],
            ),
          ),
        ),
        actions: <Widget>[
          OutlinedButton(
            onPressed: saving ? null : () => Navigator.of(dialogCtx).pop(),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            onPressed: saving
                ? null
                : () async {
                    if (nameCtrl.text.trim().length < 2) {
                      setState(() => error = 'Informe o nome do cartão.');
                      return;
                    }
                    setState(() {
                      saving = true;
                      error = null;
                    });
                    try {
                      await controller.createCard(
                        name: nameCtrl.text,
                        institutionName: instCtrl.text,
                        brand: brand,
                        lastFourDigits: digitsCtrl.text,
                        creditLimitCents: parseCurrencyToCents(limitCtrl.text),
                        closingDay: int.tryParse(closeCtrl.text),
                        dueDay: int.tryParse(dueCtrl.text),
                      );
                      if (dialogCtx.mounted) Navigator.of(dialogCtx).pop();
                    } catch (e) {
                      setState(() {
                        saving = false;
                        error = e.toString();
                      });
                    }
                  },
            child: Text(saving ? 'Salvando...' : 'Criar cartão'),
          ),
        ],
      ),
    ),
  );
}

Future<void> showCreateTransactionDialog(
  BuildContext context,
  AppController controller, {
  TransactionTargetType? initialTargetType,
  String? initialTargetId,
}) async {
  final accounts = controller.accounts;
  final cards = controller.cards;

  if (accounts.isEmpty && cards.isEmpty) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Crie primeiro uma conta ou cartão antes de registrar uma transação.'),
      ),
    );
    return;
  }

  TransactionTargetType targetType = initialTargetType ??
      (accounts.isNotEmpty ? TransactionTargetType.account : TransactionTargetType.card);
  String targetId = initialTargetId ??
      (targetType == TransactionTargetType.account ? accounts.first.id : cards.first.id);
  TransactionDirection direction = TransactionDirection.expense;
  String category = commonCategories.first;

  final descCtrl = TextEditingController();
  final amountCtrl = TextEditingController();
  final dateCtrl = TextEditingController(text: todayIsoDate());
  final methodCtrl = TextEditingController(
    text: targetType == TransactionTargetType.card ? 'Crédito à vista' : 'PIX',
  );
  final notesCtrl = TextEditingController();
  String? error;
  bool saving = false;

  await showDialog<void>(
    context: context,
    builder: (dialogCtx) => StatefulBuilder(
      builder: (ctx, setState) {
        final hasTarget = targetType == TransactionTargetType.account
            ? accounts.any((a) => a.id == targetId)
            : cards.any((c) => c.id == targetId);

        if (!hasTarget) {
          targetId = targetType == TransactionTargetType.account
              ? (accounts.isNotEmpty ? accounts.first.id : '')
              : (cards.isNotEmpty ? cards.first.id : '');
        }

        return AlertDialog(
          backgroundColor: OsaldoColors.white,
          title: const Text('Nova transação'),
          content: SizedBox(
            width: 500,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  SegmentedButton<TransactionTargetType>(
                    segments: <ButtonSegment<TransactionTargetType>>[
                      ButtonSegment(
                        value: TransactionTargetType.account,
                        label: const Text('Conta'),
                        enabled: accounts.isNotEmpty,
                      ),
                      ButtonSegment(
                        value: TransactionTargetType.card,
                        label: const Text('Cartão'),
                        enabled: cards.isNotEmpty,
                      ),
                    ],
                    selected: <TransactionTargetType>{targetType},
                    onSelectionChanged: (sel) {
                      final next = sel.first;
                      setState(() {
                        targetType = next;
                        targetId = next == TransactionTargetType.account
                            ? accounts.first.id
                            : cards.first.id;
                        methodCtrl.text = next == TransactionTargetType.card
                            ? 'Crédito à vista'
                            : 'PIX';
                      });
                    },
                  ),
                  const SizedBox(height: 12),
                  SegmentedButton<TransactionDirection>(
                    segments: const <ButtonSegment<TransactionDirection>>[
                      ButtonSegment(
                        value: TransactionDirection.expense,
                        label: Text('Saída / Gasto'),
                      ),
                      ButtonSegment(
                        value: TransactionDirection.income,
                        label: Text('Entrada / Estorno'),
                      ),
                    ],
                    selected: <TransactionDirection>{direction},
                    onSelectionChanged: (sel) => setState(() => direction = sel.first),
                  ),
                  const SizedBox(height: 14),
                  if (targetType == TransactionTargetType.account)
                    DropdownButtonFormField<String>(
                      initialValue: targetId.isNotEmpty ? targetId : null,
                      decoration: const InputDecoration(labelText: 'Conta'),
                      items: accounts
                          .map(
                            (a) => DropdownMenuItem(
                              value: a.id,
                              child: Text('${a.name} (${formatCents(a.balanceCents)})'),
                            ),
                          )
                          .toList(),
                      onChanged: (v) {
                        if (v != null) setState(() => targetId = v);
                      },
                    )
                  else
                    DropdownButtonFormField<String>(
                      initialValue: targetId.isNotEmpty ? targetId : null,
                      decoration: const InputDecoration(labelText: 'Cartão de crédito'),
                      items: cards
                          .map(
                            (c) => DropdownMenuItem(
                              value: c.id,
                              child: Text(
                                '${c.name} (disp.: ${formatCents(c.availableLimitCents)})',
                              ),
                            ),
                          )
                          .toList(),
                      onChanged: (v) {
                        if (v != null) setState(() => targetId = v);
                      },
                    ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: descCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Descrição',
                      hintText: 'Ex.: Almoço, Supermercado, Salário',
                    ),
                    autofocus: true,
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: <Widget>[
                      Expanded(
                        child: TextField(
                          controller: amountCtrl,
                          keyboardType: const TextInputType.numberWithOptions(decimal: true),
                          decoration: const InputDecoration(
                            labelText: 'Valor (R\$)',
                            hintText: '0,00',
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: dateCtrl,
                          decoration: const InputDecoration(
                            labelText: 'Data (AAAA-MM-DD)',
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: <Widget>[
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          initialValue: category,
                          decoration: const InputDecoration(labelText: 'Categoria'),
                          items: commonCategories
                              .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                              .toList(),
                          onChanged: (v) {
                            if (v != null) setState(() => category = v);
                          },
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: TextField(
                          controller: methodCtrl,
                          decoration: const InputDecoration(labelText: 'Pagamento'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: notesCtrl,
                    maxLines: 2,
                    decoration: const InputDecoration(labelText: 'Observações (opcional)'),
                  ),
                  if (error != null) ...<Widget>[
                    const SizedBox(height: 12),
                    Text(error!, style: const TextStyle(color: OsaldoColors.expense)),
                  ],
                ],
              ),
            ),
          ),
          actions: <Widget>[
            OutlinedButton(
              onPressed: saving ? null : () => Navigator.of(dialogCtx).pop(),
              child: const Text('Cancelar'),
            ),
            FilledButton(
              onPressed: saving
                  ? null
                  : () async {
                      final cents = parseCurrencyToCents(amountCtrl.text);
                      if (descCtrl.text.trim().length < 2) {
                        setState(() => error = 'Informe a descrição da transação.');
                        return;
                      }
                      if (cents <= 0) {
                        setState(() => error = 'Informe um valor maior que zero.');
                        return;
                      }
                      setState(() {
                        saving = true;
                        error = null;
                      });
                      try {
                        await controller.createTransaction(
                          targetType: targetType,
                          targetId: targetId,
                          date: dateCtrl.text.trim(),
                          description: descCtrl.text,
                          amountCents: cents,
                          direction: direction,
                          category: category,
                          paymentMethod: methodCtrl.text,
                          notes: notesCtrl.text,
                        );
                        if (dialogCtx.mounted) Navigator.of(dialogCtx).pop();
                      } catch (e) {
                        setState(() {
                          saving = false;
                          error = e.toString();
                        });
                      }
                    },
              child: Text(saving ? 'Salvando...' : 'Salvar transação'),
            ),
          ],
        );
      },
    ),
  );
}

Future<void> showCardTransactionsDialog(
  BuildContext context,
  AppController controller,
  CreditCard card,
) async {
  String selectedMonth = currentMonthKey();
  final cardTxsAll = controller.allTransactions
      .where((t) => t.targetType == TransactionTargetType.card && t.targetId == card.id)
      .toList();
  if (cardTxsAll.isNotEmpty) {
    selectedMonth = monthKeyFromIso(cardTxsAll.first.date);
  }

  await showDialog<void>(
    context: context,
    builder: (dialogCtx) => StatefulBuilder(
      builder: (ctx, setState) {
        final allForCard = controller.allTransactions
            .where((t) => t.targetType == TransactionTargetType.card && t.targetId == card.id)
            .toList();
        final months = allForCard.map((t) => monthKeyFromIso(t.date)).toSet().toList()
          ..sort((a, b) => b.compareTo(a));
        final filtered = selectedMonth == 'ALL'
            ? allForCard
            : allForCard.where((t) => monthKeyFromIso(t.date) == selectedMonth).toList();
        final groups = groupTransactionsByMonth(filtered);

        return AlertDialog(
          backgroundColor: OsaldoColors.beige50,
          title: Row(
            children: <Widget>[
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text('Transações — ${card.name}'),
                    Text(
                      '${card.institutionName} · Limite disponível: ${formatCents(card.availableLimitCents)}',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: () => Navigator.of(dialogCtx).pop(),
                icon: const Icon(Icons.close),
              ),
            ],
          ),
          content: SizedBox(
            width: 720,
            height: 520,
            child: Column(
              children: <Widget>[
                MonthNavigator(
                  selectedMonth: selectedMonth,
                  availableMonths: months,
                  allowAll: true,
                  label: 'Mês do cartão',
                  onChanged: (m) => setState(() => selectedMonth = m),
                ),
                const SizedBox(height: 12),
                Expanded(
                  child: groups.isEmpty
                      ? const Center(
                          child: Text(
                            'Nenhuma transação registrada neste mês para este cartão.',
                            style: TextStyle(color: OsaldoColors.muted, fontSize: 16),
                          ),
                        )
                      : ListView.separated(
                          itemCount: groups.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 12),
                          itemBuilder: (_, idx) {
                            final g = groups[idx];
                            return Card(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: <Widget>[
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 16,
                                      vertical: 12,
                                    ),
                                    decoration: const BoxDecoration(
                                      color: OsaldoColors.beige100,
                                      borderRadius: BorderRadius.vertical(
                                        top: Radius.circular(16),
                                      ),
                                    ),
                                    child: Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: <Widget>[
                                        Text(
                                          '${g.label} (${g.transactions.length})',
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w700,
                                            color: OsaldoColors.green900,
                                          ),
                                        ),
                                        Text(
                                          'Gastos: ${formatCents(g.expenseCents)}',
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w700,
                                            color: OsaldoColors.expense,
                                            fontFeatures: tabularNumbers,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  ...g.transactions.map(
                                    (tx) => ListTile(
                                      title: Text(
                                        tx.description,
                                        style: const TextStyle(fontWeight: FontWeight.w600),
                                      ),
                                      subtitle: Text(
                                        '${formatDateShort(tx.date)} · ${tx.category}${tx.isFromVoiceAi ? ' · Voz IA' : ''}',
                                      ),
                                      trailing: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: <Widget>[
                                          Text(
                                            '${tx.direction == TransactionDirection.income ? '+' : '-'} ${formatCents(tx.amountCents)}',
                                            style: TextStyle(
                                              fontWeight: FontWeight.w700,
                                              fontSize: 15,
                                              fontFeatures: tabularNumbers,
                                              color: tx.direction == TransactionDirection.income
                                                  ? OsaldoColors.income
                                                  : OsaldoColors.expense,
                                            ),
                                          ),
                                          IconButton(
                                            tooltip: 'Excluir transação',
                                            icon: const Icon(
                                              Icons.delete_outline,
                                              color: OsaldoColors.expense,
                                            ),
                                            onPressed: () async {
                                              await controller.deleteTransaction(tx.id);
                                              setState(() {});
                                            },
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                ),
              ],
            ),
          ),
          actions: <Widget>[
            FilledButton.icon(
              onPressed: () async {
                Navigator.of(dialogCtx).pop();
                await showCreateTransactionDialog(
                  context,
                  controller,
                  initialTargetType: TransactionTargetType.card,
                  initialTargetId: card.id,
                );
              },
              icon: const Icon(Icons.add),
              label: const Text('Lançar compra'),
            ),
            OutlinedButton(
              onPressed: () => Navigator.of(dialogCtx).pop(),
              child: const Text('Fechar'),
            ),
          ],
        );
      },
    ),
  );
}
