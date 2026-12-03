import 'package:flutter/material.dart';

import '../../../../core/presentation/widgets/app_select_field.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_inputs.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../domain/models.dart';
import 'form_fields.dart';

class InvoicePaymentSaveResult {
  const InvoicePaymentSaveResult({
    required this.draft,
    required this.negativeBalanceConfirmed,
  });

  final InvoicePaymentDraft draft;
  final bool negativeBalanceConfirmed;
}

class InvoicePaymentSheet extends StatefulWidget {
  const InvoicePaymentSheet({
    super.key,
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
  State<InvoicePaymentSheet> createState() => _InvoicePaymentSheetState();
}

class _InvoicePaymentSheetState extends State<InvoicePaymentSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _amountController;
  late final TextEditingController _notesController;
  late String? _sourceAccountId;
  late DateTime _paymentDate;
  bool _submitted = false;
  InvoicePaymentValidation? _validation;

  List<FinanceAccount> get _availableAccounts => widget.accounts
      .where((account) => !account.isCard && !account.archived)
      .toList();

  @override
  void initState() {
    super.initState();
    final editing = widget.editing;
    final initialCents = editing == null
        ? widget.summary.remainingCents
        : (editing.amount * 100).round();
    _amountController = TextEditingController(
      text: formatBrInputAmount(initialCents / 100),
    );
    _notesController = TextEditingController(text: editing?.notes ?? '');
    _sourceAccountId = editing?.accountId ?? _availableAccounts.firstOrNull?.id;
    _paymentDate = editing?.date ?? DateTime.now();
    _refreshValidation();
  }

  @override
  void dispose() {
    _amountController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  InvoicePaymentDraft _draft() => InvoicePaymentDraft(
    cardId: widget.summary.card.id,
    invoicePeriod: widget.summary.period,
    sourceAccountId: _sourceAccountId ?? '',
    amountCents: _parseCents(_amountController.text),
    paymentDate: _paymentDate,
    notes: _notesController.text.trim(),
  );

  void _refreshValidation() {
    _validation = widget.validate(_draft());
  }

  Future<void> _submit() async {
    setState(() {
      _submitted = true;
      _refreshValidation();
    });
    if (!_formKey.currentState!.validate() || !_validation!.isValid) return;

    var negativeConfirmed = false;
    if (_validation!.requiresNegativeBalanceConfirmation) {
      negativeConfirmed =
          await showDialog<bool>(
            context: context,
            builder: (context) => AlertDialog(
              title: const Text('Saldo ficar\u00e1 negativo'),
              content: Text(
                'Saldo atual: ${money(_validation!.sourceBalanceCents / 100)}\n'
                'Saldo ap\u00f3s o pagamento: '
                '${money(_validation!.resultingBalanceCents / 100)}\n\n'
                'Deseja registrar mesmo assim?',
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context, false),
                  child: const Text('Cancelar'),
                ),
                FilledButton(
                  onPressed: () => Navigator.pop(context, true),
                  child: const Text('Continuar'),
                ),
              ],
            ),
          ) ??
          false;
      if (!negativeConfirmed || !mounted) return;
    }
    Navigator.pop(
      context,
      InvoicePaymentSaveResult(
        draft: _draft(),
        negativeBalanceConfirmed: negativeConfirmed,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isWide = MediaQuery.sizeOf(context).width >= 760;
    if (isWide) {
      return _buildSheetContent(context, scrollController: null, isWide: true);
    }
    return DraggableScrollableSheet(
      initialChildSize: .88,
      minChildSize: .58,
      maxChildSize: .96,
      builder: (context, scrollController) => _buildSheetContent(
        context,
        scrollController: scrollController,
        isWide: false,
      ),
    );
  }

  Widget _buildSheetContent(
    BuildContext context, {
    required ScrollController? scrollController,
    required bool isWide,
  }) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final showBalancePreview =
        _sourceAccountId != null && _validation?.sourceError == null;

    return Material(
      color: theme.scaffoldBackgroundColor,
      borderRadius: isWide
          ? BorderRadius.zero
          : const BorderRadius.vertical(top: Radius.circular(24)),
      child: Form(
        key: _formKey,
        autovalidateMode: _submitted
            ? AutovalidateMode.onUserInteraction
            : AutovalidateMode.disabled,
        child: ListView(
          controller: scrollController,
          padding: EdgeInsets.fromLTRB(
            18,
            isWide ? 16 : 10,
            18,
            MediaQuery.viewInsetsOf(context).bottom + 24,
          ),
          children: [
            if (!isWide) ...[
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: colors.outlineVariant,
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
              ),
              const SizedBox(height: 10),
            ],
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        widget.editing == null
                            ? 'Pagar fatura'
                            : 'Editar pagamento',
                        style: TextStyle(
                          fontFamily: 'Georgia',
                          fontSize: 20,
                          fontWeight: FontWeight.w700,
                          letterSpacing: -.3,
                          color: dark
                              ? SaldoBrandColors.beige50
                              : SaldoBrandColors.forestDeep,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${widget.summary.card.name} · ${monthLabel(widget.summary.period)}',
                        style: TextStyle(
                          fontSize: 12.5,
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  tooltip: 'Fechar',
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close_rounded, size: 20),
                ),
              ],
            ),
            const SizedBox(height: 10),
            _InvoiceValues(summary: widget.summary),
            const SizedBox(height: 10),
            SaldoAmountHeroField(
              controller: _amountController,
              kicker: 'Valor do pagamento *',
              compact: true,
              onChanged: (_) => setState(_refreshValidation),
              validator: (_) => _validation?.amountError,
              footer: showBalancePreview
                  ? Text(
                      'Saldo atual: '
                      '${money((_validation?.sourceBalanceCents ?? 0) / 100)} · '
                      'Depois: '
                      '${money((_validation?.resultingBalanceCents ?? 0) / 100)}',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: (_validation?.resultingBalanceCents ?? 0) < 0
                            ? colors.error
                            : colors.onSurfaceVariant,
                        fontFeatures: SaldoTextStyles.tabularFeatures,
                      ),
                    )
                  : null,
            ),
            const SizedBox(height: 10),
            if (_availableAccounts.isEmpty)
              Card(
                color: colors.errorContainer,
                child: const Padding(
                  padding: EdgeInsets.all(12),
                  child: Text(
                    'Crie uma conta ou carteira antes de pagar a fatura.',
                  ),
                ),
              )
            else
              SaldoGroupedSection(
                hasError:
                    _submitted &&
                    (_validation?.sourceError != null ||
                        _validation?.dateError != null),
                children: [
                  SaldoGroupedRow(
                    label: 'Conta de origem *',
                    errorText: _submitted ? _validation?.sourceError : null,
                    trailing: AppSelectField<String>(
                      inline: true,
                      value: _sourceAccountId,
                      label: 'Conta de origem *',
                      options: _availableAccounts
                          .map(
                            (account) => AppSelectOption(
                              value: account.id,
                              label: account.name,
                            ),
                          )
                          .toList(),
                      onChanged: (value) => setState(() {
                        _sourceAccountId = value;
                        _refreshValidation();
                      }),
                    ),
                  ),
                  SaldoGroupedRow(
                    label: 'Data do pagamento',
                    errorText: _submitted ? _validation?.dateError : null,
                    trailing: DateButton(
                      inline: true,
                      label: 'Data do pagamento',
                      value: _paymentDate,
                      onChanged: (value) => setState(() {
                        _paymentDate = value;
                        _refreshValidation();
                      }),
                    ),
                  ),
                ],
              ),
            if (_submitted && _validation?.generalError != null)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(
                  _validation!.generalError!,
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                    color: colors.error,
                  ),
                ),
              ),
            const SizedBox(height: 10),
            SaldoTextField(
              label: 'Observação',
              controller: _notesController,
              hintText: 'Anotação opcional…',
              minLines: 1,
              maxLines: 2,
            ),
            const SizedBox(height: 14),
            FilledButton.icon(
              onPressed: _availableAccounts.isEmpty ? null : _submit,
              icon: const Icon(Icons.check_rounded),
              label: Padding(
                padding: const EdgeInsets.symmetric(vertical: 11),
                child: Text(
                  widget.editing == null
                      ? 'Confirmar pagamento'
                      : 'Salvar alterações',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  int _parseCents(String value) {
    final amount = parseBrAmount(value);
    return amount == null ? 0 : (amount * 100).round();
  }
}

class _InvoiceValues extends StatelessWidget {
  const _InvoiceValues({required this.summary});

  final CardInvoiceSummary summary;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(14),
      child: Row(
        children: [
          Expanded(
            child: _Value(label: 'Total', cents: summary.totalCents),
          ),
          Expanded(
            child: _Value(label: 'Pago', cents: summary.paidCents),
          ),
          Expanded(
            child: _Value(label: 'Restante', cents: summary.remainingCents),
          ),
        ],
      ),
    ),
  );
}

class _Value extends StatelessWidget {
  const _Value({required this.label, required this.cents});

  final String label;
  final int cents;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(
        label,
        style: TextStyle(
          fontSize: 12,
          color: Theme.of(context).colorScheme.onSurfaceVariant,
        ),
      ),
      const SizedBox(height: 3),
      Text(
        money(cents / 100),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: SaldoTextStyles.money(
          context,
          fontSize: 14,
          fontWeight: FontWeight.w700,
        ),
      ),
    ],
  );
}
