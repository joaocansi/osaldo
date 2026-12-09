import 'dart:ui' show PointerDeviceKind;

import 'package:flutter/material.dart';
import 'package:core/core.dart';

import '../../../ui/app_theme.dart';
import '../../../ui/widgets/app_select_field.dart';
import '../../../ui/widgets/design_system.dart';
import '../../../ui/widgets/saldo_inputs.dart';
import '../../../ui/widgets/saldo_mark.dart';
import '../extensions/transaction_style.dart';
import 'form_fields.dart';

part 'transaction_editor_categories.dart';
part 'transaction_editor_details.dart';

class TransactionSaveResult {
  const TransactionSaveResult(this.items, {required this.draft});

  final List<FinanceTransaction> items;
  final TransactionDraft draft;
}

class TransactionEditor extends StatefulWidget {
  const TransactionEditor({
    super.key,
    required this.accounts,
    this.editing,
    this.initialDraft,
  });

  final List<FinanceAccount> accounts;
  final FinanceTransaction? editing;
  final TransactionDraft? initialDraft;

  @override
  State<TransactionEditor> createState() => _TransactionEditorState();
}

class _TransactionEditorState extends State<TransactionEditor> {
  static const _builder = TransactionBuilder();

  late final TextEditingController _nameController;
  late final TextEditingController _amountController;
  late final TextEditingController _notesController;
  final _formKey = GlobalKey<FormState>();

  late String _type;
  late String _category;
  late String _accountId;
  late String _status;
  late String _recurrence;
  late DateTime _date;
  late DateTime _dueDate;
  String _repeatMode = 'single';
  String? _targetAccountId;
  int _installmentCount = 2;
  int _initialInstallment = 1;
  bool _submitted = false;
  String? _accountError;
  String? _targetAccountError;

  @override
  void initState() {
    super.initState();
    final transaction = widget.editing;
    final draft = widget.initialDraft;
    _nameController = TextEditingController(
      text: transaction?.name ?? draft?.name ?? '',
    );
    _amountController = TextEditingController(
      text: transaction != null
          ? formatBrInputAmount(transaction.amount)
          : (draft == null ? '' : formatBrInputAmount(draft.amount)),
    );
    _notesController = TextEditingController(
      text: transaction?.notes ?? draft?.notes ?? '',
    );
    _type = transaction?.type ?? draft?.type ?? 'expense';
    _category =
        transaction?.category ?? draft?.category ?? financeCategories.first;
    final selectedAccountId = transaction?.accountId ?? draft?.accountId;
    _accountId = widget.accounts.any((item) => item.id == selectedAccountId)
        ? selectedAccountId!
        : (widget.accounts.firstOrNull?.id ?? '');
    _targetAccountId = transaction?.targetAccountId ?? draft?.targetAccountId;
    _status = transaction?.status ?? draft?.status ?? 'paid';
    _recurrence = transaction?.recurrence ?? draft?.recurrence ?? 'monthly';
    _date = transaction?.date ?? draft?.date ?? DateTime.now();
    _dueDate = transaction?.dueDate ?? draft?.dueDate ?? DateTime.now();

    if (draft != null) {
      _repeatMode = draft.mode;
      _installmentCount = draft.installmentCount;
      _initialInstallment = draft.initialInstallment;
    }

    if (transaction?.isInstallment == true) {
      _repeatMode = 'installment';
      _installmentCount = transaction!.installmentCount;
      _initialInstallment = transaction.installmentNumber;
    } else if (transaction?.isRecurring == true) {
      _repeatMode = 'recurring';
    }
  }

  @override
  void dispose() {
    _nameController.dispose();
    _amountController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  double get _parsedAmount => parseBrAmount(_amountController.text) ?? 0;

  void _submit() {
    final amount = _parsedAmount;
    setState(() {
      _submitted = true;
      _accountError = _accountId.isEmpty
          ? 'Selecione uma conta ou cartão.'
          : null;
      _targetAccountError = _validateTargetAccount();
    });
    if (!_formKey.currentState!.validate() ||
        _accountError != null ||
        _targetAccountError != null) {
      return;
    }

    final draft = TransactionDraft(
      name: _nameController.text.trim(),
      amount: amount,
      category: _category,
      type: _type,
      accountId: _accountId,
      targetAccountId: _targetAccountId,
      date: _date,
      dueDate: _dueDate,
      status: _status,
      mode: _repeatMode,
      recurrence: _recurrence,
      installmentCount: _installmentCount,
      initialInstallment: _initialInstallment,
      notes: _notesController.text.trim(),
    );
    final transactions = _builder.build(
      draft,
      widget.accounts,
      editing: widget.editing,
    );
    Navigator.pop(context, TransactionSaveResult(transactions, draft: draft));
  }

  @override
  Widget build(BuildContext context) {
    final isWide = MediaQuery.sizeOf(context).width >= 760;
    if (isWide) {
      return _buildFormSurface(context, scrollController: null, isWide: true);
    }
    return DraggableScrollableSheet(
      initialChildSize: .92,
      minChildSize: .55,
      maxChildSize: .96,
      builder: (_, scrollController) => _buildFormSurface(
        context,
        scrollController: scrollController,
        isWide: false,
      ),
    );
  }

  Widget _buildFormSurface(
    BuildContext context, {
    required ScrollController? scrollController,
    required bool isWide,
  }) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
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
        child: Column(
          children: [
            Expanded(
              child: ListView(
                controller: scrollController,
                padding: EdgeInsets.fromLTRB(20, isWide ? 18 : 10, 20, 16),
                children: [
                  if (!isWide) ...[
                    const _SheetHandle(),
                    const SizedBox(height: 10),
                  ],
                  _buildHeader(context),
                  const SizedBox(height: 14),
                  _buildTypeSwitcher(context, dark),
                  const SizedBox(height: 16),
                  _buildHeroAmountField(context),
                  const SizedBox(height: 16),
                  SaldoTextFormField(
                    fieldKey: const ValueKey('tx-name-field'),
                    label: 'Nome da transação *',
                    controller: _nameController,
                    hintText: _type == 'income'
                        ? 'Ex.: Salário, Freelance, Reembolso'
                        : _type == 'transfer'
                        ? 'Ex.: Reserva mensal'
                        : 'Ex.: Supermercado, Aluguel, Farmácia',
                    textCapitalization: TextCapitalization.sentences,
                    validator: (value) {
                      final name = value?.trim() ?? '';
                      if (name.isEmpty) return 'Informe o nome da transação.';
                      if (name.length > 160) {
                        return 'Use no máximo 160 caracteres.';
                      }
                      return null;
                    },
                  ),
                  if (_type != 'transfer') ...[
                    const SizedBox(height: 16),
                    const SaldoFieldLabel('Categoria'),
                    const SizedBox(height: 8),
                    _buildCategoryPicker(context, dark, isWide: isWide),
                  ],
                  const SizedBox(height: 18),
                  _buildGroupedDetails(context),
                  if (widget.editing == null && _type != 'transfer') ...[
                    const SizedBox(height: 16),
                    _buildRepetition(),
                  ],
                  const SizedBox(height: 16),
                  SaldoTextField(
                    label: 'Observação',
                    controller: _notesController,
                    hintText: 'Anotação opcional…',
                    minLines: 2,
                    maxLines: 3,
                  ),
                ],
              ),
            ),
            Container(
              padding: EdgeInsets.fromLTRB(
                20,
                12,
                20,
                MediaQuery.viewInsetsOf(context).bottom + 16,
              ),
              decoration: BoxDecoration(
                color: theme.scaffoldBackgroundColor,
                border: Border(
                  top: BorderSide(color: saldoHairlineBorder(context)),
                ),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(
                    height: 48,
                    child: FilledButton(
                      onPressed: _submit,
                      style: FilledButton.styleFrom(
                        backgroundColor: colors.primary,
                        foregroundColor: colors.onPrimary,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(isWide ? 12 : 24),
                        ),
                      ),
                      child: const Text(
                        'Salvar localmente',
                        style: TextStyle(
                          fontSize: 15.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 6),
                  Center(
                    child: Text(
                      'Salvo localmente no dispositivo',
                      style: TextStyle(
                        fontSize: 12,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Row(
      children: [
        Expanded(
          child: Text(
            widget.editing == null ? 'Novo lançamento' : 'Editar lançamento',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w800,
              letterSpacing: -.35,
              color: dark ? SaldoBrandColors.sageDark : SaldoBrandColors.ink,
            ),
          ),
        ),
        IconButton(
          tooltip: 'Fechar',
          onPressed: () => Navigator.pop(context),
          icon: const Icon(Icons.close_rounded, size: 20),
        ),
      ],
    );
  }

  Widget _buildTypeSwitcher(BuildContext context, bool dark) {
    final colors = Theme.of(context).colorScheme;
    final trackBg = dark
        ? SaldoBrandColors.darkSurfaceHigh
        : SaldoBrandColors.beige100;
    final activeBg = colors.primary;
    final activeFg = colors.onPrimary;

    const options = [
      ('expense', 'Despesa'),
      ('income', 'Receita'),
      ('transfer', 'Transferir'),
    ];

    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: trackBg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: saldoHairlineBorder(context)),
      ),
      child: Row(
        children: [
          for (final option in options)
            Expanded(
              child: GestureDetector(
                onTap: () => setState(() {
                  _type = option.$1;
                  _targetAccountError = _validateTargetAccount();
                }),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 160),
                  padding: const EdgeInsets.symmetric(vertical: 9),
                  decoration: BoxDecoration(
                    color: _type == option.$1 ? activeBg : Colors.transparent,
                    borderRadius: BorderRadius.circular(9),
                  ),
                  child: Text(
                    option.$2,
                    textAlign: TextAlign.center,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 13.5,
                      fontWeight: _type == option.$1
                          ? FontWeight.w700
                          : FontWeight.w500,
                      color: _type == option.$1
                          ? activeFg
                          : colors.onSurfaceVariant,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildHeroAmountField(BuildContext context) {
    final financeColors = FinanceColors.of(context);
    final colors = Theme.of(context).colorScheme;
    final kicker = switch (_type) {
      'income' => 'Valor da receita *',
      'transfer' => 'Valor da transferência *',
      _ =>
        _repeatMode == 'installment'
            ? 'Valor por parcela *'
            : 'Valor da despesa *',
    };
    final accent = switch (_type) {
      'income' => financeColors.income,
      'expense' => colors.onSurface,
      _ => colors.primary,
    };

    Widget? footer;
    if (_repeatMode == 'installment' && _parsedAmount > 0) {
      final remaining = (_installmentCount - _initialInstallment + 1).clamp(
        1,
        60,
      );
      final total = _parsedAmount * remaining;
      footer = Text(
        '$remaining× de ${money(_parsedAmount)} · Total ${money(total)}',
        style: TextStyle(
          fontSize: 12.5,
          fontWeight: FontWeight.w600,
          color: colors.onSurfaceVariant,
          fontFeatures: SaldoTextStyles.tabularFeatures,
        ),
      );
    }

    return SaldoAmountHeroField(
      key: const ValueKey('tx-amount-field'),
      controller: _amountController,
      kicker: kicker,
      accentColor: accent,
      footer: footer,
      onChanged: (_) => setState(() {}),
      validator: (value) {
        final text = value?.trim() ?? '';
        if (text.isEmpty) return 'Informe o valor.';
        final parsed = parseBrAmount(text);
        if (parsed == null || parsed <= 0) {
          return 'Informe um valor maior que zero.';
        }
        return null;
      },
    );
  }

  void _update(VoidCallback fn) => setState(fn);
}
