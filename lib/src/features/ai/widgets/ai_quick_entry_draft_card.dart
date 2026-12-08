part of 'ai_quick_entry_sheet.dart';

class _DraftConfirmCard extends StatelessWidget {
  const _DraftConfirmCard({
    required this.draft,
    required this.accountName,
    required this.dateLabel,
    required this.saved,
    required this.busy,
    required this.onEditManual,
    required this.onConfirm,
    this.targetAccountName,
  });

  final TransactionDraft draft;
  final String accountName;
  final String? targetAccountName;
  final String dateLabel;
  final bool saved;
  final bool busy;
  final VoidCallback onEditManual;
  final VoidCallback onConfirm;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final financeColors = FinanceColors.of(context);

    final isIncome = draft.type == 'income';
    final isTransfer = draft.type == 'transfer';
    final typeLabel = isIncome
        ? 'Receita'
        : isTransfer
        ? 'Transferência'
        : 'Despesa';
    final typeColor = isIncome
        ? financeColors.income
        : isTransfer
        ? financeColors.transfer
        : financeColors.expense;
    final sign = isIncome
        ? '+ '
        : isTransfer
        ? ''
        : '- ';
    final stColor = statusColor(context, draft.status);
    final dividerColor = dark
        ? SaldoBrandColors.darkBorder
        : const Color(0xffEFE9DD);

    return Container(
      decoration: BoxDecoration(
        color: dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: dark
              ? SaldoBrandColors.darkBorder
              : SaldoBrandColors.sageBorder,
          width: 1.2,
        ),
        boxShadow: dark
            ? null
            : [
                BoxShadow(
                  color: SaldoBrandColors.forestDeep.withValues(alpha: .05),
                  blurRadius: 6,
                  offset: const Offset(0, 2),
                ),
              ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: typeColor.withValues(alpha: .14),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    typeLabel,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: typeColor,
                    ),
                  ),
                ),
                if (!isTransfer)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: dark
                          ? SaldoBrandColors.darkSurfaceHigh
                          : SaldoBrandColors.beige100,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      draft.category,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Expanded(
                  child: Text(
                    draft.name,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                      letterSpacing: -.2,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Text(
                  '$sign${money(draft.amount)}',
                  style: SaldoTextStyles.money(
                    context,
                    fontSize: 19,
                    fontWeight: FontWeight.w700,
                    color: typeColor,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Divider(height: 1, color: dividerColor),
            const SizedBox(height: 10),
            _MetaRow(label: 'Conta', value: accountName),
            if (targetAccountName != null) ...[
              const SizedBox(height: 7),
              _MetaRow(label: 'Destino', value: targetAccountName!),
            ],
            const SizedBox(height: 7),
            _MetaRow(label: 'Data', value: dateLabel),
            const SizedBox(height: 7),
            _MetaRow(
              label: 'Situação',
              valueWidget: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      color: stColor,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    statusLabel(draft.status),
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: colors.onSurface,
                    ),
                  ),
                ],
              ),
            ),
            if (draft.mode == 'installment') ...[
              const SizedBox(height: 7),
              _MetaRow(
                label: 'Parcelamento',
                value:
                    '${draft.initialInstallment}/${draft.installmentCount} · '
                    '${draft.installmentCount - draft.initialInstallment + 1}×',
              ),
            ],
            if (draft.mode == 'recurring') ...[
              const SizedBox(height: 7),
              _MetaRow(
                label: 'Recorrência',
                value: switch (draft.recurrence) {
                  'daily' => 'Diária',
                  'weekly' => 'Semanal',
                  'yearly' => 'Anual',
                  _ => 'Mensal',
                },
              ),
            ],
            const SizedBox(height: 16),
            if (saved)
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 10,
                ),
                decoration: BoxDecoration(
                  color: financeColors.income.withValues(alpha: .14),
                  borderRadius: BorderRadius.circular(11),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      Icons.check_circle_rounded,
                      size: 18,
                      color: financeColors.income,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'Lançamento salvo',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: financeColors.income,
                      ),
                    ),
                  ],
                ),
              )
            else
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: busy ? null : onEditManual,
                      child: const Text('Editar manual'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: FilledButton(
                      onPressed: busy ? null : onConfirm,
                      child: const Text('Confirmar'),
                    ),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

class _MetaRow extends StatelessWidget {
  const _MetaRow({required this.label, this.value, this.valueWidget});

  final String label;
  final String? value;
  final Widget? valueWidget;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Row(
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 13.5,
            fontWeight: FontWeight.w500,
            color: colors.onSurfaceVariant,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Align(
            alignment: Alignment.centerRight,
            child:
                valueWidget ??
                Text(
                  value ?? '',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: colors.onSurface,
                  ),
                ),
          ),
        ),
      ],
    );
  }
}
