import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../ledger_classic_modules.dart';
import 'classic_palette.dart';

/// Sharp-bordered Ledger Classic confirmation dialog (replaces modern AlertDialog).
Future<bool> showLedgerConfirmDialog(
  BuildContext context, {
  required String title,
  required String message,
  String confirmLabel = 'Confirmar',
  String cancelLabel = 'Cancelar',
  bool danger = false,
}) async {
  final res = await showDialog<bool>(
    context: context,
    builder: (ctx) {
      final c = LedgerPalette.of(ctx);
      return Dialog(
        backgroundColor: c.bg,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(3),
          side: BorderSide(color: c.border),
        ),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                height: 34,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(
                  color: c.head,
                  border: Border(bottom: BorderSide(color: c.border)),
                ),
                alignment: Alignment.centerLeft,
                child: Text(
                  title.toUpperCase(),
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: c.ink,
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(14),
                child: Text(
                  message,
                  style: TextStyle(fontSize: 12.5, height: 1.45, color: c.ink),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: c.toolbar,
                  border: Border(top: BorderSide(color: c.border)),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    LedgerButton(
                      label: cancelLabel,
                      onTap: () => Navigator.pop(ctx, false),
                    ),
                    const SizedBox(width: 6),
                    LedgerButton(
                      label: confirmLabel,
                      primary: !danger,
                      danger: danger,
                      onTap: () => Navigator.pop(ctx, true),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      );
    },
  );
  return res ?? false;
}

/// Classic 3-button dialog for editing recurring/installment scope.
Future<bool?> showLedgerScopeDialog(
  BuildContext context, {
  required bool isInstallment,
}) => showDialog<bool>(
  context: context,
  builder: (ctx) {
    final c = LedgerPalette.of(ctx);
    return Dialog(
      backgroundColor: c.bg,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(3),
        side: BorderSide(color: c.border),
      ),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 440),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              height: 34,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                color: c.head,
                border: Border(bottom: BorderSide(color: c.border)),
              ),
              alignment: Alignment.centerLeft,
              child: Text(
                'APLICAR ALTERAÇÃO',
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: c.ink,
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Text(
                isInstallment
                    ? 'Esta transação faz parte de um parcelamento. Onde deseja aplicar as alterações?'
                    : 'Esta transação faz parte de uma recorrência. Onde deseja aplicar as alterações?',
                style: TextStyle(fontSize: 12.5, height: 1.45, color: c.ink),
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: c.toolbar,
                border: Border(top: BorderSide(color: c.border)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  LedgerButton(
                    label: 'Cancelar',
                    onTap: () => Navigator.pop(ctx),
                  ),
                  const SizedBox(width: 6),
                  LedgerButton(
                    label: 'Somente esta',
                    onTap: () => Navigator.pop(ctx, false),
                  ),
                  const SizedBox(width: 6),
                  LedgerButton(
                    label: 'Esta e as próximas',
                    primary: true,
                    onTap: () => Navigator.pop(ctx, true),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  },
);

/// Classic single-field prompt dialog (e.g. Drive sync encryption password).
Future<String?> showLedgerPromptDialog(
  BuildContext context, {
  required String title,
  String? hint,
  bool obscure = false,
  String confirmLabel = 'Confirmar',
}) async {
  final controller = TextEditingController();
  final res = await showDialog<String>(
    context: context,
    builder: (ctx) {
      final c = LedgerPalette.of(ctx);
      return Theme(
        data: buildLedgerClassicTheme(Theme.of(ctx), dark: c.dark),
        child: Dialog(
          backgroundColor: c.bg,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(3),
            side: BorderSide(color: c.border),
          ),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  height: 34,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(
                    color: c.head,
                    border: Border(bottom: BorderSide(color: c.border)),
                  ),
                  alignment: Alignment.centerLeft,
                  child: Text(
                    title.toUpperCase(),
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: c.ink,
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(14),
                  child: LedgerTextField(
                    controller: controller,
                    obscureText: obscure,
                    autofocus: true,
                    hint: hint,
                    onSubmitted: (v) => Navigator.pop(ctx, v),
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: c.toolbar,
                    border: Border(top: BorderSide(color: c.border)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      LedgerButton(
                        label: 'Cancelar',
                        onTap: () => Navigator.pop(ctx),
                      ),
                      const SizedBox(width: 6),
                      LedgerButton(
                        label: confirmLabel,
                        primary: true,
                        onTap: () => Navigator.pop(ctx, controller.text),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    },
  );
  controller.dispose();
  return res;
}

/// Classic dialog for creating or updating a monthly category budget.
Future<FinanceBudget?> showLedgerBudgetDialog(
  BuildContext context, {
  FinanceBudget? editing,
}) {
  return showDialog<FinanceBudget>(
    context: context,
    builder: (ctx) => _LedgerBudgetDialog(editing: editing),
  );
}

class _LedgerBudgetDialog extends StatefulWidget {
  const _LedgerBudgetDialog({this.editing});

  final FinanceBudget? editing;

  @override
  State<_LedgerBudgetDialog> createState() => _LedgerBudgetDialogState();
}

class _LedgerBudgetDialogState extends State<_LedgerBudgetDialog> {
  late String _category;
  late final TextEditingController _limit;
  String? _error;

  @override
  void initState() {
    super.initState();
    _category = widget.editing?.category ?? financeCategories.first;
    _limit = TextEditingController(
      text: widget.editing == null
          ? ''
          : widget.editing!.limit.toStringAsFixed(2).replaceAll('.', ','),
    );
  }

  @override
  void dispose() {
    _limit.dispose();
    super.dispose();
  }

  void _save() {
    final parsed = double.tryParse(
      _limit.text.trim().replaceAll('.', '').replaceAll(',', '.'),
    );
    if (parsed == null || parsed <= 0) {
      setState(() => _error = 'Informe um limite mensal maior que zero.');
      return;
    }
    Navigator.pop(
      context,
      FinanceBudget(
        id:
            widget.editing?.id ??
            'bud_${DateTime.now().microsecondsSinceEpoch}',
        category: _category,
        limit: parsed,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    return Theme(
      data: buildLedgerClassicTheme(Theme.of(context), dark: c.dark),
      child: Dialog(
        backgroundColor: c.bg,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(3),
          side: BorderSide(color: c.border),
        ),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                height: 34,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(
                  color: c.head,
                  border: Border(bottom: BorderSide(color: c.border)),
                ),
                alignment: Alignment.centerLeft,
                child: Text(
                  widget.editing == null
                      ? 'NOVO ORÇAMENTO MENSAL'
                      : 'EDITAR ORÇAMENTO',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: c.ink,
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    LedgerSelectField<String>(
                      label: 'Categoria',
                      value: financeCategories.contains(_category)
                          ? _category
                          : financeCategories.first,
                      options: [
                        for (final cat in financeCategories)
                          (value: cat, label: cat),
                      ],
                      onChanged: (v) => setState(() => _category = v),
                    ),
                    const SizedBox(height: 10),
                    LedgerTextField(
                      controller: _limit,
                      label: 'Limite mensal (R\$)',
                      hint: '0,00',
                      autofocus: true,
                      mono: true,
                      keyboardType: const TextInputType.numberWithOptions(
                        decimal: true,
                      ),
                      onSubmitted: (_) => _save(),
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 6),
                      Text(
                        _error!,
                        style: TextStyle(fontSize: 11.5, color: c.red),
                      ),
                    ],
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: c.toolbar,
                  border: Border(top: BorderSide(color: c.border)),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    LedgerButton(
                      label: 'Cancelar',
                      onTap: () => Navigator.pop(context),
                    ),
                    const SizedBox(width: 6),
                    LedgerButton(label: 'Salvar', primary: true, onTap: _save),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
