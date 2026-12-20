import 'package:core/core.dart';
import 'package:flutter/material.dart';

import '../../widgets/invoice_payment_sheet.dart';
import '../ledger_classic_modules.dart';
import 'classic_palette.dart';
import 'ledger_classic_dialogs.dart';

/// Ledger Classic compact dialog for creating/editing a Cash Account or Credit Card.
Future<FinanceAccount?> showLedgerAccountDialog(
  BuildContext context, {
  FinanceAccount? editing,
  AccountDraft? initialDraft,
}) {
  return showDialog<FinanceAccount>(
    context: context,
    builder: (_) => _LedgerAccountDialog(
      editing: editing,
      initialDraft: initialDraft,
    ),
  );
}

class _LedgerAccountDialog extends StatefulWidget {
  const _LedgerAccountDialog({this.editing, this.initialDraft});

  final FinanceAccount? editing;
  final AccountDraft? initialDraft;

  @override
  State<_LedgerAccountDialog> createState() => _LedgerAccountDialogState();
}

class _LedgerAccountDialogState extends State<_LedgerAccountDialog> {
  static const _kinds = [
    ('account', 'Conta corrente'),
    ('digital', 'Conta digital'),
    ('savings', 'Poupança / Reserva'),
    ('investment', 'Investimentos'),
    ('cash', 'Carteira / Dinheiro'),
    ('benefit', 'Benefícios'),
    ('card', 'Cartão de crédito'),
  ];

  late String _kind;
  late final TextEditingController _name;
  late final TextEditingController _balanceOrLimit;
  late final TextEditingController _closingDay;
  late final TextEditingController _dueDay;
  late final TextEditingController _lastFour;
  String? _error;

  @override
  void initState() {
    super.initState();
    final e = widget.editing;
    final d = widget.initialDraft;
    _kind = e?.kind ?? canonicalAccountKind(d?.kind ?? 'account');
    _name = TextEditingController(text: e?.name ?? d?.name ?? '');
    final initialVal = _kind == 'card'
        ? (e?.limit ?? (d != null ? d.limitCents / 100 : 0.0))
        : (e?.openingBalance ?? (d != null ? d.openingBalanceCents / 100 : 0.0));
    _balanceOrLimit = TextEditingController(
      text: initialVal == 0
          ? ''
          : initialVal.toStringAsFixed(2).replaceAll('.', ','),
    );
    _closingDay = TextEditingController(
      text: '${e?.closingDay ?? d?.closingDay ?? 1}',
    );
    _dueDay = TextEditingController(text: '${e?.dueDay ?? d?.dueDay ?? 10}');
    _lastFour = TextEditingController(text: e?.lastFourDigits ?? '');
  }

  @override
  void dispose() {
    _name.dispose();
    _balanceOrLimit.dispose();
    _closingDay.dispose();
    _dueDay.dispose();
    _lastFour.dispose();
    super.dispose();
  }

  double _parseNum(String raw) =>
      double.tryParse(raw.trim().replaceAll('.', '').replaceAll(',', '.')) ?? 0;

  void _save() {
    final name = _name.text.trim();
    if (name.isEmpty) {
      setState(() => _error = 'Informe o nome da conta ou cartão.');
      return;
    }
    final isCard = _kind == 'card';
    final amount = _parseNum(_balanceOrLimit.text);
    final closing = (int.tryParse(_closingDay.text.trim()) ?? 1).clamp(1, 28);
    final due = (int.tryParse(_dueDay.text.trim()) ?? 10).clamp(1, 28);
    final account = FinanceAccount(
      id: widget.editing?.id ?? 'acc_${DateTime.now().microsecondsSinceEpoch}',
      name: name,
      kind: _kind,
      openingBalance: isCard ? 0 : amount,
      limit: isCard ? amount : 0,
      closingDay: closing,
      dueDay: due,
      archived: widget.editing?.archived ?? false,
      cardBrand: widget.editing?.cardBrand,
      lastFourDigits: isCard ? _lastFour.text.trim() : null,
      cardStyle: widget.editing?.cardStyle,
    );
    Navigator.pop(context, account);
  }

  @override
  Widget build(BuildContext context) {
    final c = LedgerPalette.of(context);
    final isCard = _kind == 'card';
    return Theme(
      data: buildLedgerClassicTheme(Theme.of(context), dark: c.dark),
      child: Dialog(
        backgroundColor: c.bg,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(3),
          side: BorderSide(color: c.border),
        ),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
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
                      ? (isCard ? 'NOVO CARTÃO DE CRÉDITO' : 'NOVA CONTA')
                      : 'EDITAR ${widget.editing!.name.toUpperCase()}',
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
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          flex: 3,
                          child: LedgerTextField(
                            controller: _name,
                            label: 'Nome',
                            hint: isCard ? 'Ex.: Itaú Black' : 'Ex.: Conta Itaú',
                            autofocus: true,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          flex: 2,
                          child: LedgerSelectField<String>(
                            label: 'Tipo',
                            value: _kinds.any((k) => k.$1 == _kind)
                                ? _kind
                                : 'account',
                            options: [
                              for (final k in _kinds)
                                (value: k.$1, label: k.$2),
                            ],
                            onChanged: widget.editing != null
                                ? null
                                : (v) => setState(() => _kind = v),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    LedgerTextField(
                      controller: _balanceOrLimit,
                      label: isCard
                          ? 'Limite total (R\$)'
                          : 'Saldo inicial (R\$)',
                      hint: '0,00',
                      mono: true,
                      keyboardType: const TextInputType.numberWithOptions(
                        decimal: true,
                        signed: true,
                      ),
                    ),
                    if (isCard) ...[
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: LedgerTextField(
                              controller: _closingDay,
                              label: 'Dia fechamento',
                              mono: true,
                              keyboardType: TextInputType.number,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: LedgerTextField(
                              controller: _dueDay,
                              label: 'Dia vencimento',
                              mono: true,
                              keyboardType: TextInputType.number,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: LedgerTextField(
                              controller: _lastFour,
                              label: 'Final (4 díg.)',
                              hint: '1234',
                              mono: true,
                              maxLength: 4,
                              keyboardType: TextInputType.number,
                            ),
                          ),
                        ],
                      ),
                    ],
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

/// Ledger Classic compact dialog for paying a credit card invoice.
Future<InvoicePaymentSaveResult?> showLedgerInvoicePaymentDialog(
  BuildContext context, {
  required CardInvoiceSummary summary,
  required List<FinanceAccount> accounts,
  required InvoicePaymentValidation Function(InvoicePaymentDraft draft)
  validate,
  FinanceTransaction? editing,
}) {
  return showDialog<InvoicePaymentSaveResult>(
    context: context,
    builder: (_) => _LedgerInvoicePaymentDialog(
      summary: summary,
      accounts: accounts,
      validate: validate,
      editing: editing,
    ),
  );
}

class _LedgerInvoicePaymentDialog extends StatefulWidget {
  const _LedgerInvoicePaymentDialog({
    required this.summary,
    required this.accounts,
    required this.validate,
    this.editing,
  });

  final CardInvoiceSummary summary;
  final List<FinanceAccount> accounts;
  final InvoicePaymentValidation Function(InvoicePaymentDraft draft) validate;
  final FinanceTransaction? editing;

  @override
  State<_LedgerInvoicePaymentDialog> createState() =>
      _LedgerInvoicePaymentDialogState();
}

class _LedgerInvoicePaymentDialogState
    extends State<_LedgerInvoicePaymentDialog> {
  late final TextEditingController _amount;
  late final TextEditingController _notes;
  String? _sourceId;
  late DateTime _date;
  String? _error;

  List<FinanceAccount> get _cashAccounts => widget.accounts
      .where((a) => !a.isCard && !a.archived)
      .toList(growable: false);

  @override
  void initState() {
    super.initState();
    final e = widget.editing;
    final initialCents =
        e == null ? widget.summary.remainingCents : (e.amount * 100).round();
    _amount = TextEditingController(
      text: (initialCents / 100).toStringAsFixed(2).replaceAll('.', ','),
    );
    _notes = TextEditingController(text: e?.notes ?? '');
    _sourceId = e?.accountId ?? _cashAccounts.firstOrNull?.id;
    _date = e?.date ?? DateTime.now();
  }

  @override
  void dispose() {
    _amount.dispose();
    _notes.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final parsed = double.tryParse(
      _amount.text.trim().replaceAll('.', '').replaceAll(',', '.'),
    );
    if (_sourceId == null || parsed == null || parsed <= 0) {
      setState(() => _error = 'Selecione a conta de origem e informe o valor.');
      return;
    }
    final draft = InvoicePaymentDraft(
      cardId: widget.summary.card.id,
      invoicePeriod: widget.summary.period,
      sourceAccountId: _sourceId!,
      amountCents: (parsed * 100).round(),
      paymentDate: _date,
      notes: _notes.text.trim(),
    );
    final check = widget.validate(draft);
    if (!check.isValid) {
      setState(
        () => _error =
            check.generalError ??
            check.amountError ??
            check.sourceError ??
            check.dateError ??
            'Dados inválidos para pagamento.',
      );
      return;
    }
    var negConfirmed = false;
    if (check.requiresNegativeBalanceConfirmation) {
      negConfirmed = await showLedgerConfirmDialog(
        context,
        title: 'Saldo ficará negativo',
        message:
            'Após este pagamento, o saldo da conta de origem ficará em ${money(check.resultingBalanceCents / 100)}. Deseja continuar?',
        confirmLabel: 'Confirmar pagamento',
      );
      if (!negConfirmed || !mounted) return;
    }
    if (!mounted) return;
    Navigator.pop(
      context,
      InvoicePaymentSaveResult(
        draft: draft,
        negativeBalanceConfirmed: negConfirmed,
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
          constraints: const BoxConstraints(maxWidth: 460),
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
                  'PAGAR FATURA · ${widget.summary.card.name.toUpperCase()} (${monthLabel(widget.summary.period)})',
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
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: c.rowOdd,
                        border: Border.all(color: c.grid),
                        borderRadius: BorderRadius.circular(3),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'Em aberto na fatura:',
                            style: TextStyle(fontSize: 12, color: c.muted),
                          ),
                          Text(
                            money(widget.summary.remaining),
                            style: c.mono(
                              size: 13,
                              weight: FontWeight.w700,
                              color: c.red,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    LedgerSelectField<String>(
                      label: 'Conta de origem',
                      value: _cashAccounts.any((a) => a.id == _sourceId)
                          ? _sourceId
                          : null,
                      options: [
                        for (final a in _cashAccounts)
                          (value: a.id, label: a.name),
                      ],
                      onChanged: (v) => setState(() => _sourceId = v),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: LedgerTextField(
                            controller: _amount,
                            label: 'Valor a pagar (R\$)',
                            mono: true,
                            keyboardType: const TextInputType.numberWithOptions(
                              decimal: true,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                'Data do pagamento',
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: c.muted,
                                ),
                              ),
                              const SizedBox(height: 4),
                              InkWell(
                                borderRadius: BorderRadius.circular(3),
                                onTap: () async {
                                  final picked = await showDatePicker(
                                    context: context,
                                    initialDate: _date,
                                    firstDate: DateTime(2000),
                                    lastDate: DateTime(2100),
                                  );
                                  if (picked != null) {
                                    setState(() => _date = picked);
                                  }
                                },
                                child: Container(
                                  height: 34,
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                  ),
                                  decoration: BoxDecoration(
                                    color: c.bg,
                                    borderRadius: BorderRadius.circular(3),
                                    border: Border.all(color: c.border),
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          shortDate(_date),
                                          style: c.mono(size: 13),
                                        ),
                                      ),
                                      Icon(
                                        Icons.calendar_today_outlined,
                                        size: 13,
                                        color: c.muted,
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    LedgerTextField(
                      controller: _notes,
                      label: 'Observação (opcional)',
                      hint: 'Ex.: Pagamento total',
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
                    LedgerButton(
                      label: 'Registrar pagamento',
                      primary: true,
                      onTap: _submit,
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
