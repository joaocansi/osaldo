import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../../ui/app_theme.dart';
import '../widgets/transaction_editor.dart';

/// Builds a sharp, utilitarian Ledger Classic [ThemeData] (3px radii, 1px
/// borders, zero shadows, compact controls) so every nested screen and modal
/// matches the classic desktop accounting aesthetic.
ThemeData buildLedgerClassicTheme(ThemeData base, {required bool dark}) {
  final border = dark ? const Color(0xff273042) : const Color(0xffBFC7D2);
  final surface = dark ? const Color(0xff10141C) : const Color(0xffFFFFFF);
  final canvas = dark ? const Color(0xff0B0E14) : const Color(0xffEAEFF4);
  final inputFill = dark ? const Color(0xff0A0D13) : const Color(0xffFFFFFF);
  final primary = dark ? const Color(0xffF4F5F7) : const Color(0xff1E3A5F);
  final onPrimary = dark ? const Color(0xff0C0F14) : const Color(0xffFFFFFF);
  final shape3 = RoundedRectangleBorder(borderRadius: BorderRadius.circular(3));
  final inputBorder = OutlineInputBorder(
    borderRadius: BorderRadius.circular(3),
    borderSide: BorderSide(color: border),
  );

  return base.copyWith(
    scaffoldBackgroundColor: canvas,
    canvasColor: surface,
    colorScheme: base.colorScheme.copyWith(
      primary: primary,
      onPrimary: onPrimary,
      surface: surface,
      outline: border,
      outlineVariant: border,
    ),
    cardTheme: CardThemeData(
      elevation: 0,
      color: surface,
      surfaceTintColor: Colors.transparent,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(3),
        side: BorderSide(color: border),
      ),
    ),
    dialogTheme: DialogThemeData(
      elevation: 4,
      backgroundColor: surface,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(3),
        side: BorderSide(color: border),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: ButtonStyle(
        backgroundColor: WidgetStatePropertyAll(primary),
        foregroundColor: WidgetStatePropertyAll(onPrimary),
        minimumSize: const WidgetStatePropertyAll(Size(0, 32)),
        padding: const WidgetStatePropertyAll(
          EdgeInsets.symmetric(horizontal: 12, vertical: 0),
        ),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
        textStyle: const WidgetStatePropertyAll(
          TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
        ),
        shape: WidgetStatePropertyAll(shape3),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: ButtonStyle(
        minimumSize: const WidgetStatePropertyAll(Size(0, 32)),
        padding: const WidgetStatePropertyAll(
          EdgeInsets.symmetric(horizontal: 12, vertical: 0),
        ),
        side: WidgetStatePropertyAll(BorderSide(color: border)),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
        textStyle: const WidgetStatePropertyAll(
          TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
        ),
        shape: WidgetStatePropertyAll(shape3),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: inputFill,
      isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      border: inputBorder,
      enabledBorder: inputBorder,
      focusedBorder: inputBorder.copyWith(
        borderSide: BorderSide(
          color: dark ? const Color(0xff60A5FA) : const Color(0xff1E3A5F),
          width: 1.5,
        ),
      ),
    ),
    chipTheme: base.chipTheme.copyWith(
      shape: shape3,
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
    ),
  );
}

/// Classic compact desktop accounting dialog for creating or editing a
/// transaction (replaces the rounded mobile-style sheet in Ledger Classic mode).
Future<TransactionSaveResult?> showLedgerTransactionDialog(
  BuildContext context, {
  required List<FinanceAccount> accounts,
  FinanceTransaction? editing,
  TransactionDraft? initialDraft,
}) {
  return showDialog<TransactionSaveResult>(
    context: context,
    builder: (dialogCtx) => _LedgerTransactionDialog(
      accounts: accounts,
      editing: editing,
      initialDraft: initialDraft,
    ),
  );
}

class _LedgerTransactionDialog extends StatefulWidget {
  const _LedgerTransactionDialog({
    required this.accounts,
    this.editing,
    this.initialDraft,
  });

  final List<FinanceAccount> accounts;
  final FinanceTransaction? editing;
  final TransactionDraft? initialDraft;

  @override
  State<_LedgerTransactionDialog> createState() =>
      _LedgerTransactionDialogState();
}

class _LedgerTransactionDialogState extends State<_LedgerTransactionDialog> {
  late String _type;
  late String _category;
  late String _accountId;
  String? _targetAccountId;
  late String _status;
  late String _mode; // single | installment | recurring
  late DateTime _date;
  late DateTime _dueDate;
  late final TextEditingController _nameCtrl;
  late final TextEditingController _amountCtrl;
  late final TextEditingController _installmentsCtrl;
  late final TextEditingController _notesCtrl;
  String? _error;

  @override
  void initState() {
    super.initState();
    final e = widget.editing;
    final d = widget.initialDraft;
    _type = e?.type ?? d?.type ?? 'expense';
    _category = e?.category ?? d?.category ?? financeCategories.first;
    if (!financeCategories.contains(_category)) {
      _category = financeCategories.first;
    }
    final firstId = widget.accounts.isNotEmpty ? widget.accounts.first.id : '';
    _accountId = e?.accountId ?? (d?.accountId.isNotEmpty == true ? d!.accountId : firstId);
    if (widget.accounts.every((a) => a.id != _accountId)) {
      _accountId = firstId;
    }
    _targetAccountId = e?.targetAccountId ?? d?.targetAccountId;
    _status = e?.status ?? d?.status ?? 'paid';
    _mode = e != null
        ? (e.isInstallment
              ? 'installment'
              : (e.isRecurring ? 'recurring' : 'single'))
        : (d?.mode ?? 'single');
    _date = e?.date ?? d?.date ?? DateTime.now();
    _dueDate = e?.dueDate ?? d?.dueDate ?? _date;
    _nameCtrl = TextEditingController(text: e?.name ?? d?.name ?? '');
    final initialAmount = e?.amount ?? d?.amount ?? 0;
    _amountCtrl = TextEditingController(
      text: initialAmount > 0
          ? initialAmount.toStringAsFixed(2).replaceAll('.', ',')
          : '',
    );
    _installmentsCtrl = TextEditingController(
      text: '${e?.installmentCount ?? d?.installmentCount ?? 2}',
    );
    _notesCtrl = TextEditingController(text: e?.notes ?? d?.notes ?? '');
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _amountCtrl.dispose();
    _installmentsCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  double? _parseAmount(String raw) {
    final cleaned = raw
        .trim()
        .replaceAll('R\$', '')
        .replaceAll(' ', '')
        .replaceAll('.', '')
        .replaceAll(',', '.');
    return double.tryParse(cleaned);
  }

  void _submit() {
    final name = _nameCtrl.text.trim();
    final amount = _parseAmount(_amountCtrl.text);
    if (name.isEmpty) {
      setState(() => _error = 'Informe a descrição do lançamento.');
      return;
    }
    if (amount == null || amount <= 0) {
      setState(() => _error = 'Informe um valor maior que zero.');
      return;
    }
    if (_accountId.isEmpty) {
      setState(() => _error = 'Selecione uma conta ou cartão.');
      return;
    }
    if (_type == 'transfer' &&
        (_targetAccountId == null || _targetAccountId == _accountId)) {
      setState(() => _error = 'Selecione uma conta de destino diferente.');
      return;
    }

    final instCount = _mode == 'installment'
        ? (int.tryParse(_installmentsCtrl.text.trim()) ?? 2).clamp(2, 120)
        : 1;

    final draft = TransactionDraft(
      name: name,
      amount: amount,
      category: _type == 'transfer' ? 'Transferência' : _category,
      type: _type,
      accountId: _accountId,
      targetAccountId: _type == 'transfer' ? _targetAccountId : null,
      date: _date,
      dueDate: _dueDate,
      status: _status,
      mode: _mode,
      recurrence: _mode == 'recurring' ? 'monthly' : 'none',
      installmentCount: instCount,
      initialInstallment: widget.editing?.installmentNumber ?? 1,
      notes: _notesCtrl.text.trim(),
    );

    final items = const TransactionBuilder().build(
      draft,
      widget.accounts,
      editing: widget.editing,
    );
    Navigator.pop(context, TransactionSaveResult(items, draft: draft));
  }

  Future<void> _pickDate(bool isDue) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: isDue ? _dueDate : _date,
      firstDate: DateTime(2000),
      lastDate: DateTime(2100),
    );
    if (picked != null) {
      setState(() {
        if (isDue) {
          _dueDate = picked;
        } else {
          _date = picked;
          if (_dueDate.isBefore(picked)) _dueDate = picked;
        }
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final border = dark ? const Color(0xff273042) : const Color(0xffBFC7D2);
    final headerBg = dark ? const Color(0xff181F2C) : const Color(0xffE5EAF0);
    final footerBg = dark ? const Color(0xff131822) : const Color(0xffF5F7FA);
    final ink = dark ? const Color(0xffE8ECF4) : const Color(0xff111827);
    final muted = dark ? const Color(0xff929CAE) : const Color(0xff4B5563);
    final cashAccounts = widget.accounts
        .where((a) => !a.isCard)
        .toList(growable: false);

    return Theme(
      data: buildLedgerClassicTheme(Theme.of(context), dark: dark),
      child: Dialog(
      insetPadding: const EdgeInsets.all(24),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 560),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Classic window title bar
            Container(
              height: 36,
              padding: const EdgeInsets.symmetric(horizontal: 14),
              decoration: BoxDecoration(
                color: headerBg,
                border: Border(bottom: BorderSide(color: border)),
              ),
              child: Row(
                children: [
                  Text(
                    widget.editing == null
                        ? 'NOVO LANÇAMENTO'
                        : 'EDITAR LANÇAMENTO',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.5,
                      color: ink,
                    ),
                  ),
                  const Spacer(),
                  IconButton(
                    visualDensity: VisualDensity.compact,
                    constraints: const BoxConstraints.tightFor(
                      width: 26,
                      height: 26,
                    ),
                    padding: EdgeInsets.zero,
                    onPressed: () => Navigator.pop(context),
                    icon: Icon(Icons.close_rounded, size: 16, color: muted),
                  ),
                ],
              ),
            ),
            // Form grid
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 12,
                children: [
                  // Type selector strip
                  Row(
                    children: [
                      for (final opt in const [
                        ('expense', 'Despesa (-)'),
                        ('income', 'Receita (+)'),
                        ('transfer', 'Transferência (⇄)'),
                      ])
                        Expanded(
                          child: InkWell(
                            onTap: () => setState(() => _type = opt.$1),
                            child: Container(
                              height: 30,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: _type == opt.$1
                                    ? (dark
                                          ? const Color(0xff23314A)
                                          : const Color(0xff1E3A5F))
                                    : Colors.transparent,
                                border: Border.all(color: border),
                              ),
                              child: Text(
                                opt.$2,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: _type == opt.$1
                                      ? Colors.white
                                      : muted,
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                  Row(
                    spacing: 10,
                    children: [
                      Expanded(
                        flex: 3,
                        child: _FieldBox(
                          label: 'DESCRIÇÃO *',
                          child: TextField(
                            controller: _nameCtrl,
                            autofocus: true,
                            style: TextStyle(fontSize: 13, color: ink),
                            decoration: const InputDecoration(
                              hintText: 'Ex.: Supermercado, Aluguel, Salário',
                            ),
                            onSubmitted: (_) => _submit(),
                          ),
                        ),
                      ),
                      Expanded(
                        flex: 2,
                        child: _FieldBox(
                          label: 'VALOR (R\$) *',
                          child: TextField(
                            controller: _amountCtrl,
                            keyboardType: const TextInputType.numberWithOptions(
                              decimal: true,
                            ),
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w700,
                              color: ink,
                              fontFeatures: const [
                                FontFeature.tabularFigures(),
                              ],
                            ),
                            decoration: const InputDecoration(
                              hintText: '0,00',
                              prefixText: 'R\$ ',
                            ),
                            onSubmitted: (_) => _submit(),
                          ),
                        ),
                      ),
                    ],
                  ),
                  Row(
                    spacing: 10,
                    children: [
                      Expanded(
                        child: _FieldBox(
                          label: _type == 'transfer'
                              ? 'CONTA DE ORIGEM *'
                              : 'CONTA / CARTÃO *',
                          child: DropdownButtonFormField<String>(
                            initialValue: _accountId.isEmpty ? null : _accountId,
                            isExpanded: true,
                            style: TextStyle(fontSize: 12.5, color: ink),
                            items: [
                              for (final a in (_type == 'transfer'
                                  ? cashAccounts
                                  : widget.accounts))
                                DropdownMenuItem(
                                  value: a.id,
                                  child: Text(a.name),
                                ),
                            ],
                            onChanged: (v) {
                              if (v != null) setState(() => _accountId = v);
                            },
                          ),
                        ),
                      ),
                      Expanded(
                        child: _type == 'transfer'
                            ? _FieldBox(
                                label: 'CONTA DE DESTINO *',
                                child: DropdownButtonFormField<String>(
                                  initialValue: _targetAccountId,
                                  isExpanded: true,
                                  style: TextStyle(fontSize: 12.5, color: ink),
                                  items: [
                                    for (final a in cashAccounts)
                                      if (a.id != _accountId)
                                        DropdownMenuItem(
                                          value: a.id,
                                          child: Text(a.name),
                                        ),
                                  ],
                                  onChanged: (v) =>
                                      setState(() => _targetAccountId = v),
                                ),
                              )
                            : _FieldBox(
                                label: 'CATEGORIA',
                                child: DropdownButtonFormField<String>(
                                  initialValue: _category,
                                  isExpanded: true,
                                  style: TextStyle(fontSize: 12.5, color: ink),
                                  items: [
                                    for (final c in financeCategories)
                                      DropdownMenuItem(
                                        value: c,
                                        child: Text(c),
                                      ),
                                  ],
                                  onChanged: (v) {
                                    if (v != null) {
                                      setState(() => _category = v);
                                    }
                                  },
                                ),
                              ),
                      ),
                    ],
                  ),
                  Row(
                    spacing: 10,
                    children: [
                      Expanded(
                        child: _FieldBox(
                          label: 'DATA',
                          child: OutlinedButton(
                            onPressed: () => _pickDate(false),
                            child: Align(
                              alignment: Alignment.centerLeft,
                              child: Text(shortDate(_date)),
                            ),
                          ),
                        ),
                      ),
                      Expanded(
                        child: _FieldBox(
                          label: 'VENCIMENTO',
                          child: OutlinedButton(
                            onPressed: () => _pickDate(true),
                            child: Align(
                              alignment: Alignment.centerLeft,
                              child: Text(shortDate(_dueDate)),
                            ),
                          ),
                        ),
                      ),
                      Expanded(
                        child: _FieldBox(
                          label: 'SITUAÇÃO',
                          child: DropdownButtonFormField<String>(
                            initialValue: _status,
                            isExpanded: true,
                            style: TextStyle(fontSize: 12.5, color: ink),
                            items: const [
                              DropdownMenuItem(
                                value: 'paid',
                                child: Text('Pago / Recebido'),
                              ),
                              DropdownMenuItem(
                                value: 'pending',
                                child: Text('Pendente'),
                              ),
                              DropdownMenuItem(
                                value: 'planned',
                                child: Text('Previsto'),
                              ),
                            ],
                            onChanged: (v) {
                              if (v != null) setState(() => _status = v);
                            },
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (widget.editing == null)
                    Row(
                      spacing: 10,
                      children: [
                        Expanded(
                          flex: 2,
                          child: _FieldBox(
                            label: 'REPETIÇÃO',
                            child: DropdownButtonFormField<String>(
                              initialValue: _mode,
                              isExpanded: true,
                              style: TextStyle(fontSize: 12.5, color: ink),
                              items: const [
                                DropdownMenuItem(
                                  value: 'single',
                                  child: Text('Única'),
                                ),
                                DropdownMenuItem(
                                  value: 'recurring',
                                  child: Text('Fixa mensal (Recorrente)'),
                                ),
                                DropdownMenuItem(
                                  value: 'installment',
                                  child: Text('Parcelada'),
                                ),
                              ],
                              onChanged: (v) {
                                if (v != null) setState(() => _mode = v);
                              },
                            ),
                          ),
                        ),
                        if (_mode == 'installment')
                          Expanded(
                            child: _FieldBox(
                              label: 'PARCELAS',
                              child: TextField(
                                controller: _installmentsCtrl,
                                keyboardType: TextInputType.number,
                                style: TextStyle(fontSize: 13, color: ink),
                              ),
                            ),
                          )
                        else
                          Expanded(
                            flex: 2,
                            child: _FieldBox(
                              label: 'OBSERVAÇÃO',
                              child: TextField(
                                controller: _notesCtrl,
                                style: TextStyle(fontSize: 12.5, color: ink),
                                decoration: const InputDecoration(
                                  hintText: 'Opcional…',
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  if (_error != null)
                    Text(
                      _error!,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: FinanceColors.of(context).expense,
                      ),
                    ),
                ],
              ),
            ),
            // Classic dialog footer
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: footerBg,
                border: Border(top: BorderSide(color: border)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.end,
                spacing: 8,
                children: [
                  OutlinedButton(
                    onPressed: () => Navigator.pop(context),
                    child: const Text('Cancelar'),
                  ),
                  FilledButton(
                    onPressed: _submit,
                    child: Text(
                      widget.editing == null
                          ? 'Salvar lançamento'
                          : 'Salvar alterações',
                    ),
                  ),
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

class _FieldBox extends StatelessWidget {
  const _FieldBox({required this.label, required this.child});

  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).brightness == Brightness.dark
        ? const Color(0xff929CAE)
        : const Color(0xff4B5563);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 4,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w700,
            letterSpacing: 0.4,
            color: muted,
          ),
        ),
        child,
      ],
    );
  }
}
