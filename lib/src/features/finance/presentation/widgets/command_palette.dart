import 'package:flutter/material.dart';

import '../../../../core/presentation/widgets/design_system.dart';
import '../../domain/models.dart';
import 'navigation.dart';

class CommandPaletteAction {
  const CommandPaletteAction({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.category,
    required this.onSelect,
    this.trailing,
  });

  final String title;
  final String subtitle;
  final IconData icon;
  final String category;
  final VoidCallback onSelect;
  final String? trailing;
}

Future<void> showCommandPalette({
  required BuildContext context,
  required List<FinanceAccount> accounts,
  required List<FinanceTransaction> transactions,
  required ValueChanged<int> onSelectPage,
  required VoidCallback onNewTransaction,
  required VoidCallback onToggleTheme,
  required ValueChanged<FinanceAccount> onOpenAccount,
  required ValueChanged<FinanceTransaction> onEditTransaction,
  required bool dark,
}) => showDialog<void>(
  context: context,
  barrierColor: Colors.black54,
  builder: (_) => _CommandPaletteDialog(
    accounts: accounts,
    transactions: transactions,
    onSelectPage: onSelectPage,
    onNewTransaction: onNewTransaction,
    onToggleTheme: onToggleTheme,
    onOpenAccount: onOpenAccount,
    onEditTransaction: onEditTransaction,
    dark: dark,
  ),
);

class _CommandPaletteDialog extends StatefulWidget {
  const _CommandPaletteDialog({
    required this.accounts,
    required this.transactions,
    required this.onSelectPage,
    required this.onNewTransaction,
    required this.onToggleTheme,
    required this.onOpenAccount,
    required this.onEditTransaction,
    required this.dark,
  });

  final List<FinanceAccount> accounts;
  final List<FinanceTransaction> transactions;
  final ValueChanged<int> onSelectPage;
  final VoidCallback onNewTransaction;
  final VoidCallback onToggleTheme;
  final ValueChanged<FinanceAccount> onOpenAccount;
  final ValueChanged<FinanceTransaction> onEditTransaction;
  final bool dark;

  @override
  State<_CommandPaletteDialog> createState() => _CommandPaletteDialogState();
}

class _CommandPaletteDialogState extends State<_CommandPaletteDialog> {
  final _query = TextEditingController();

  @override
  void dispose() {
    _query.dispose();
    super.dispose();
  }

  List<CommandPaletteAction> _allActions(BuildContext context) {
    final actions = <CommandPaletteAction>[
      CommandPaletteAction(
        title: 'Registrar lançamento',
        subtitle: 'Criar nova despesa, receita ou transferência',
        icon: Icons.add_circle_outline_rounded,
        category: 'Ações rápidas',
        trailing: 'Ctrl N',
        onSelect: widget.onNewTransaction,
      ),
      CommandPaletteAction(
        title: widget.dark ? 'Mudar para modo claro' : 'Mudar para modo escuro',
        subtitle: 'Alternar aparência entre fosco escuro e neutro claro',
        icon: widget.dark
            ? Icons.light_mode_outlined
            : Icons.dark_mode_outlined,
        category: 'Ações rápidas',
        onSelect: widget.onToggleTheme,
      ),
      for (var i = 0; i < financePageNames.length; i++)
        CommandPaletteAction(
          title: financePageNames[i],
          subtitle: 'Ir para ${financePageNames[i].toLowerCase()}',
          icon: financePageIcons[i],
          category: 'Navegação',
          trailing: i < 8 ? 'Alt ${i + 1}' : null,
          onSelect: () => widget.onSelectPage(i),
        ),
      for (final account in widget.accounts)
        CommandPaletteAction(
          title: account.name,
          subtitle: account.isCard ? 'Cartão de crédito' : 'Conta / carteira',
          icon: account.isCard
              ? Icons.credit_card_rounded
              : Icons.account_balance_rounded,
          category: 'Contas e cartões',
          onSelect: () => widget.onOpenAccount(account),
        ),
      for (final tx in widget.transactions.take(12))
        CommandPaletteAction(
          title: tx.name,
          subtitle: '${tx.category} · ${shortDate(tx.dueDate)}',
          icon: Icons.receipt_long_rounded,
          category: 'Lançamentos recentes',
          trailing: money(tx.amount),
          onSelect: () => widget.onEditTransaction(tx),
        ),
    ];
    return actions;
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final term = _query.text.trim().toLowerCase();
    final filtered = _allActions(context)
        .where(
          (item) =>
              term.isEmpty ||
              '${item.title} ${item.subtitle} ${item.category}'
                  .toLowerCase()
                  .contains(term),
        )
        .take(12)
        .toList();

    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 40),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 560, maxHeight: 520),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 14, 12),
              child: Row(
                children: [
                  Icon(
                    Icons.search_rounded,
                    size: 20,
                    color: colors.onSurfaceVariant,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextField(
                      controller: _query,
                      autofocus: true,
                      onChanged: (_) => setState(() {}),
                      onSubmitted: (_) {
                        if (filtered.isEmpty) return;
                        Navigator.pop(context);
                        filtered.first.onSelect();
                      },
                      decoration: const InputDecoration(
                        hintText:
                            'Buscar páginas, contas, lançamentos ou ações…',
                        border: InputBorder.none,
                        enabledBorder: InputBorder.none,
                        focusedBorder: InputBorder.none,
                        filled: false,
                        contentPadding: EdgeInsets.zero,
                      ),
                    ),
                  ),
                  const ShortcutKeyBadge('Esc'),
                ],
              ),
            ),
            const Divider(height: 1),
            Flexible(
              child: filtered.isEmpty
                  ? Padding(
                      padding: const EdgeInsets.all(28),
                      child: Text(
                        'Nenhum resultado encontrado para “${_query.text.trim()}”.',
                        style: TextStyle(color: colors.onSurfaceVariant),
                      ),
                    )
                  : ListView.separated(
                      shrinkWrap: true,
                      padding: const EdgeInsets.all(8),
                      itemCount: filtered.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 2),
                      itemBuilder: (context, index) {
                        final item = filtered[index];
                        return ListTile(
                          dense: true,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(11),
                          ),
                          leading: Container(
                            width: 32,
                            height: 32,
                            decoration: BoxDecoration(
                              color: colors.surfaceContainerHigh,
                              borderRadius: BorderRadius.circular(9),
                            ),
                            child: Icon(item.icon, size: 17),
                          ),
                          title: Text(
                            item.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          subtitle: Text(
                            '${item.category} · ${item.subtitle}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 11),
                          ),
                          trailing: item.trailing == null
                              ? null
                              : ShortcutKeyBadge(item.trailing!),
                          onTap: () {
                            Navigator.pop(context);
                            item.onSelect();
                          },
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
