import 'dart:ui' show PointerDeviceKind;

import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/presentation/widgets/app_select_field.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_inputs.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../application/transaction_builder.dart';
import '../../domain/models.dart';
import '../extensions/transaction_style.dart';
import 'form_fields.dart';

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
                padding: EdgeInsets.fromLTRB(
                  20,
                  isWide ? 18 : 10,
                  20,
                  16,
                ),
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
              fontFamily: 'Georgia',
              fontSize: 21,
              fontWeight: FontWeight.w700,
              letterSpacing: -.3,
              color: dark
                  ? SaldoBrandColors.beige50
                  : SaldoBrandColors.forestDeep,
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

  Widget _buildCategoryPicker(
    BuildContext context,
    bool dark, {
    required bool isWide,
  }) {
    if (isWide) {
      return _buildDesktopCategoryGrid(context, dark);
    }
    return _buildMobileCategoryStrip(context, dark);
  }

  Widget _buildDesktopCategoryGrid(BuildContext context, bool dark) {
    final colors = Theme.of(context).colorScheme;
    final tileBg = dark
        ? SaldoBrandColors.darkSurface
        : SaldoBrandColors.white;

    return LayoutBuilder(
      builder: (context, constraints) {
        const spacing = 8.0;
        final columns = constraints.maxWidth >= 420 ? 5 : 4;
        final itemWidth =
            (constraints.maxWidth - (spacing * (columns - 1))) / columns;

        return Wrap(
          spacing: spacing,
          runSpacing: spacing,
          children: [
            for (final category in financeCategories)
              Builder(
                builder: (context) {
                  final selected = _category == category;
                  return SizedBox(
                    width: itemWidth,
                    child: Material(
                      color: selected ? colors.primary : tileBg,
                      borderRadius: BorderRadius.circular(12),
                      child: InkWell(
                        onTap: () => setState(() => _category = category),
                        borderRadius: BorderRadius.circular(12),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 140),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 10,
                          ),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: selected
                                  ? colors.primary
                                  : saldoHairlineBorder(context),
                            ),
                            boxShadow: selected || dark
                                ? null
                                : [
                                    BoxShadow(
                                      color: SaldoBrandColors.forestDeep
                                          .withValues(alpha: .04),
                                      blurRadius: 2,
                                      offset: const Offset(0, 1),
                                    ),
                                  ],
                          ),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                categoryIconFor(category),
                                size: 20,
                                color: selected
                                    ? colors.onPrimary
                                    : colors.onSurface,
                              ),
                              const SizedBox(height: 6),
                              Text(
                                category,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: selected
                                      ? FontWeight.w700
                                      : FontWeight.w500,
                                  color: selected
                                      ? colors.onPrimary
                                      : colors.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
          ],
        );
      },
    );
  }

  Widget _buildMobileCategoryStrip(BuildContext context, bool dark) {
    final colors = Theme.of(context).colorScheme;
    final tileBg = dark
        ? SaldoBrandColors.darkSurface
        : SaldoBrandColors.white;
    return ScrollConfiguration(
      behavior: ScrollConfiguration.of(context).copyWith(
        dragDevices: const {
          PointerDeviceKind.touch,
          PointerDeviceKind.mouse,
          PointerDeviceKind.trackpad,
          PointerDeviceKind.stylus,
        },
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (var i = 0; i < financeCategories.length; i++) ...[
              if (i > 0) const SizedBox(width: 10),
              Builder(
                builder: (context) {
                  final category = financeCategories[i];
                  final selected = _category == category;
                  return InkWell(
                    onTap: () => setState(() => _category = category),
                    borderRadius: BorderRadius.circular(13),
                    child: SizedBox(
                      width: 68,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          AnimatedContainer(
                            duration: const Duration(milliseconds: 150),
                            width: 50,
                            height: 50,
                            decoration: BoxDecoration(
                              color: selected ? colors.primary : tileBg,
                              borderRadius: BorderRadius.circular(13),
                              border: Border.all(
                                color: selected
                                    ? colors.primary
                                    : saldoHairlineBorder(context),
                              ),
                              boxShadow: selected || dark
                                  ? null
                                  : [
                                      BoxShadow(
                                        color: SaldoBrandColors.forestDeep
                                            .withValues(alpha: .04),
                                        blurRadius: 2,
                                        offset: const Offset(0, 1),
                                      ),
                                    ],
                            ),
                            child: Icon(
                              categoryIconFor(category),
                              size: 21,
                              color: selected
                                  ? colors.onPrimary
                                  : colors.onSurface,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            category,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: selected
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                              color: selected
                                  ? colors.onSurface
                                  : colors.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ],
          ],
        ),
      ),
    );
  }

  bool _isSameDay(DateTime a, DateTime b) =>
      a.year == b.year && a.month == b.month && a.day == b.day;

  Widget _buildGroupedDetails(BuildContext context) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final yesterday = today.subtract(const Duration(days: 1));
    final hasGroupError = _accountError != null || _targetAccountError != null;

    return SaldoGroupedSection(
      title: 'Detalhes',
      hasError: hasGroupError,
      children: [
        SaldoGroupedRow(
          label: 'Conta / cartão *',
          errorText: _accountError,
          trailing: AppSelectField<String>(
            inline: true,
            value: _accountId.isEmpty ? null : _accountId,
            label: 'Conta/cartão *',
            hint: 'Selecionar',
            options: widget.accounts
                .map((item) => AppSelectOption(value: item.id, label: item.name))
                .toList(),
            onChanged: (value) => setState(() {
              _accountId = value;
              _accountError = null;
              if (_targetAccountId == value) _targetAccountId = null;
              _targetAccountError = _validateTargetAccount();
            }),
          ),
        ),
        if (_type == 'transfer')
          SaldoGroupedRow(
            label: 'Conta de destino *',
            errorText: _targetAccountError,
            trailing: AppSelectField<String>(
              inline: true,
              value: _targetAccountId,
              label: 'Conta de destino *',
              hint: 'Selecionar',
              options: widget.accounts
                  .where((item) => item.id != _accountId && !item.isCard)
                  .map(
                    (item) => AppSelectOption(value: item.id, label: item.name),
                  )
                  .toList(),
              onChanged: (value) => setState(() {
                _targetAccountId = value;
                _targetAccountError = _validateTargetAccount();
              }),
            ),
          ),
        SaldoGroupedRow(
          label: 'Data',
          trailing: Wrap(
            spacing: 6,
            runSpacing: 4,
            crossAxisAlignment: WrapCrossAlignment.center,
            alignment: WrapAlignment.end,
            children: [
              _QuickDatePill(
                label: 'Hoje',
                selected: _isSameDay(_date, today),
                onTap: () => setState(() {
                  _date = today;
                  _dueDate = today;
                }),
              ),
              _QuickDatePill(
                label: 'Ontem',
                selected: _isSameDay(_date, yesterday),
                onTap: () => setState(() {
                  _date = yesterday;
                  _dueDate = yesterday;
                }),
              ),
              DateButton(
                inline: true,
                label: 'Data',
                value: _date,
                onChanged: (value) => setState(() => _date = value),
              ),
            ],
          ),
        ),
        SaldoGroupedRow(
          label: 'Vencimento',
          trailing: DateButton(
            inline: true,
            label: 'Vencimento',
            value: _dueDate,
            onChanged: (value) => setState(() => _dueDate = value),
          ),
        ),
        SaldoGroupedRow(
          label: 'Situação',
          trailing: AppSelectField<String>(
            inline: true,
            value: _status,
            label: 'Situação',
            options: const [
              AppSelectOption(value: 'paid', label: 'Pago/recebido'),
              AppSelectOption(value: 'pending', label: 'Pendente'),
              AppSelectOption(value: 'planned', label: 'Previsto'),
            ],
            onChanged: (value) => setState(() => _status = value),
          ),
        ),
      ],
    );
  }

  String? _validateTargetAccount() {
    if (_type != 'transfer') return null;
    if (_targetAccountId == null || _targetAccountId!.isEmpty) {
      return _submitted ? 'Selecione a conta de destino.' : null;
    }
    if (_targetAccountId == _accountId) {
      return 'A conta de destino deve ser diferente.';
    }
    return null;
  }

  Widget _buildRepetition() => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const SaldoFieldLabel('Repetição'),
      const SizedBox(height: 8),
      Wrap(
        spacing: 8,
        runSpacing: 6,
        children: [
          for (final option in const [
            ('single', 'Única'),
            ('installment', 'Parcelada'),
            ('recurring', 'Recorrente'),
          ])
            ChoiceChip(
              label: Text(option.$2),
              selected: _repeatMode == option.$1,
              onSelected: (_) => setState(() => _repeatMode = option.$1),
            ),
        ],
      ),
      if (_repeatMode == 'installment') _buildInstallments(),
      if (_repeatMode == 'recurring') _buildRecurrence(),
    ],
  );

  Widget _buildInstallments() {
    final remaining = (_installmentCount - _initialInstallment + 1).clamp(
      1,
      60,
    );
    final seriesTotal = _parsedAmount * remaining;
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: NumberField(
                  label: 'Total de parcelas',
                  value: _installmentCount,
                  min: 2,
                  max: 60,
                  onChanged: (value) => setState(() {
                    _installmentCount = value;
                    if (_initialInstallment > value) {
                      _initialInstallment = value;
                    }
                  }),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: NumberField(
                  label: 'Parcela inicial',
                  value: _initialInstallment,
                  min: 1,
                  max: _installmentCount,
                  onChanged: (value) =>
                      setState(() => _initialInstallment = value),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          SurfacePanel(
            padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
            radius: 11,
            child: Text(
              seriesTotal > 0
                  ? 'Será salvo de $_initialInstallment/$_installmentCount até '
                        '$_installmentCount/$_installmentCount ($remaining× de '
                        '${money(_parsedAmount)} · total ${money(seriesTotal)}).'
                  : 'Será salvo de $_initialInstallment/$_installmentCount até '
                        '$_installmentCount/$_installmentCount. O valor informado é o '
                        'valor de cada parcela.',
              style: TextStyle(
                fontSize: 12.5,
                color: Theme.of(context).colorScheme.onSurfaceVariant,
                fontFeatures: SaldoTextStyles.tabularFeatures,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRecurrence() => Padding(
    padding: const EdgeInsets.only(top: 12),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        AppSelectField<String>(
          value: _recurrence,
          label: 'Frequência',
          options: const [
            AppSelectOption(value: 'daily', label: 'Diária'),
            AppSelectOption(value: 'weekly', label: 'Semanal'),
            AppSelectOption(value: 'monthly', label: 'Mensal'),
            AppSelectOption(value: 'yearly', label: 'Anual'),
          ],
          onChanged: (value) => setState(() => _recurrence = value),
        ),
        const SizedBox(height: 10),
        SurfacePanel(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
          radius: 11,
          child: Text(
            'As próximas ocorrências serão exibidas como previsões. '
            'Um lançamento real só será criado quando chegar a data.',
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ),
      ],
    ),
  );
}

class _QuickDatePill extends StatelessWidget {
  const _QuickDatePill({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Material(
      color: selected
          ? colors.primaryContainer
          : (dark ? SaldoBrandColors.darkSurfaceHigh : SaldoBrandColors.beige100),
      borderRadius: BorderRadius.circular(8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
              color: selected
                  ? colors.onPrimaryContainer
                  : colors.onSurfaceVariant,
            ),
          ),
        ),
      ),
    );
  }
}

class _SheetHandle extends StatelessWidget {
  const _SheetHandle();

  @override
  Widget build(BuildContext context) => Center(
    child: Container(
      width: 40,
      height: 4,
      decoration: BoxDecoration(
        color: Theme.of(context).dividerColor,
        borderRadius: BorderRadius.circular(8),
      ),
    ),
  );
}
