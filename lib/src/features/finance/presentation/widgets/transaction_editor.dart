import 'package:flutter/material.dart';

import '../../../../core/presentation/widgets/app_select_field.dart';
import '../../../../core/presentation/widgets/design_system.dart';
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
      text:
          transaction?.amount.toStringAsFixed(2) ??
          (draft == null ? '' : draft.amount.toStringAsFixed(2)),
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

  double get _parsedAmount =>
      double.tryParse(_amountController.text.trim().replaceAll(',', '.')) ?? 0;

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
        child: ListView(
          controller: scrollController,
          padding: EdgeInsets.fromLTRB(
            20,
            isWide ? 18 : 10,
            20,
            MediaQuery.viewInsetsOf(context).bottom + 28,
          ),
          children: [
            if (!isWide) ...[const _SheetHandle(), const SizedBox(height: 10)],
            _buildHeader(context),
            const SizedBox(height: 12),
            _buildTypeSwitcher(context, dark),
            const SizedBox(height: 16),
            _buildHeroAmountField(context),
            if (_type != 'transfer') ...[
              const SizedBox(height: 16),
              _buildCategoryStrip(context, dark),
            ],
            const SizedBox(height: 16),
            _buildAccountSelector(),
            if (_type == 'transfer') _buildTargetAccount(),
            const SizedBox(height: 10),
            TextFormField(
              controller: _nameController,
              textCapitalization: TextCapitalization.sentences,
              validator: (value) {
                final name = value?.trim() ?? '';
                if (name.isEmpty) return 'Informe o nome da transação.';
                if (name.length > 160) {
                  return 'Use no máximo 160 caracteres.';
                }
                return null;
              },
              decoration: const InputDecoration(
                labelText: 'Nome da transação *',
                prefixIcon: Icon(Icons.edit_note_rounded, size: 20),
              ),
            ),
            const SizedBox(height: 14),
            _buildDates(),
            const SizedBox(height: 10),
            _buildStatus(),
            if (widget.editing == null && _type != 'transfer') ...[
              const SizedBox(height: 14),
              _buildRepetition(),
            ],
            const SizedBox(height: 12),
            TextField(
              controller: _notesController,
              minLines: 2,
              maxLines: 3,
              decoration: const InputDecoration(
                labelText: 'Observação',
                prefixIcon: Icon(Icons.notes_rounded, size: 20),
              ),
            ),
            const SizedBox(height: 18),
            SizedBox(
              height: 50,
              child: FilledButton(
                onPressed: _submit,
                style: FilledButton.styleFrom(
                  backgroundColor: colors.primary,
                  foregroundColor: colors.onPrimary,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(isWide ? 12 : 26),
                  ),
                ),
                child: const Text(
                  'Salvar localmente',
                  style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700),
                ),
              ),
            ),
            const SizedBox(height: 6),
            Center(
              child: Text(
                'Salvo localmente no dispositivo',
                style: TextStyle(fontSize: 11, color: colors.onSurfaceVariant),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) => Row(
    children: [
      Expanded(
        child: Text(
          widget.editing == null ? 'Novo lançamento' : 'Editar lançamento',
          style: const TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w700,
            letterSpacing: -.3,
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
        borderRadius: BorderRadius.circular(999),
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
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    option.$2,
                    textAlign: TextAlign.center,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 13,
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
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: saldoHairlineBorder(context)),
      ),
      child: TextFormField(
        controller: _amountController,
        onChanged: (_) => setState(() {}),
        textAlign: TextAlign.center,
        keyboardType: const TextInputType.numberWithOptions(decimal: true),
        style: SaldoTextStyles.money(
          context,
          fontSize: 32,
          fontWeight: FontWeight.w700,
        ),
        validator: (value) {
          final text = value?.trim() ?? '';
          if (text.isEmpty) return 'Informe o valor.';
          final parsed = double.tryParse(text.replaceAll(',', '.'));
          if (parsed == null || parsed <= 0) {
            return 'Informe um valor maior que zero.';
          }
          return null;
        },
        decoration: InputDecoration(
          labelText: 'Valor *',
          hintText: '0,00',
          prefixText: 'R\$ ',
          prefixStyle: SaldoTextStyles.money(
            context,
            fontSize: 24,
            fontWeight: FontWeight.w600,
            color: colors.onSurfaceVariant,
          ),
          filled: false,
          border: InputBorder.none,
          enabledBorder: InputBorder.none,
          focusedBorder: InputBorder.none,
          errorBorder: InputBorder.none,
          focusedErrorBorder: InputBorder.none,
          contentPadding: const EdgeInsets.symmetric(vertical: 6),
        ),
      ),
    );
  }

  Widget _buildCategoryStrip(BuildContext context, bool dark) {
    final colors = Theme.of(context).colorScheme;
    final tileBg = dark
        ? SaldoBrandColors.darkSurfaceHigh
        : SaldoBrandColors.beige100;
    return SingleChildScrollView(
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
                return GestureDetector(
                  onTap: () => setState(() => _category = category),
                  child: SizedBox(
                    width: 68,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 150),
                          width: 52,
                          height: 52,
                          decoration: BoxDecoration(
                            color: selected ? colors.primary : tileBg,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(
                              color: selected
                                  ? colors.primary
                                  : saldoHairlineBorder(context),
                            ),
                          ),
                          child: Icon(
                            categoryIconFor(category),
                            size: 22,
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
    );
  }

  Widget _buildAccountSelector() => AppSelectField<String>(
    value: _accountId.isEmpty ? null : _accountId,
    label: 'Conta/cartão *',
    errorText: _accountError,
    options: widget.accounts
        .map((item) => AppSelectOption(value: item.id, label: item.name))
        .toList(),
    onChanged: (value) => setState(() {
      _accountId = value;
      _accountError = null;
      if (_targetAccountId == value) _targetAccountId = null;
      _targetAccountError = _validateTargetAccount();
    }),
  );

  Widget _buildTargetAccount() => Padding(
    padding: const EdgeInsets.only(top: 10),
    child: AppSelectField<String>(
      value: _targetAccountId,
      label: 'Conta de destino *',
      errorText: _targetAccountError,
      options: widget.accounts
          .where((item) => item.id != _accountId && !item.isCard)
          .map((item) => AppSelectOption(value: item.id, label: item.name))
          .toList(),
      onChanged: (value) => setState(() {
        _targetAccountId = value;
        _targetAccountError = _validateTargetAccount();
      }),
    ),
  );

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

  Widget _buildDates() => Row(
    children: [
      Expanded(
        child: DateButton(
          label: 'Data',
          value: _date,
          onChanged: (value) => setState(() => _date = value),
        ),
      ),
      const SizedBox(width: 10),
      Expanded(
        child: DateButton(
          label: 'Vencimento',
          value: _dueDate,
          onChanged: (value) => setState(() => _dueDate = value),
        ),
      ),
    ],
  );

  Widget _buildStatus() => AppSelectField<String>(
    value: _status,
    label: 'Situação',
    options: const [
      AppSelectOption(value: 'paid', label: 'Pago/recebido'),
      AppSelectOption(value: 'pending', label: 'Pendente'),
      AppSelectOption(value: 'planned', label: 'Previsto'),
    ],
    onChanged: (value) => setState(() => _status = value),
  );

  Widget _buildRepetition() => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const _SectionKicker('REPETIÇÃO'),
      const SizedBox(height: 8),
      Wrap(
        spacing: 7,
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
      padding: const EdgeInsets.only(top: 10),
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
          const SizedBox(height: 8),
          SurfacePanel(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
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
                fontSize: 11.5,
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
    padding: const EdgeInsets.only(top: 10),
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
        const SizedBox(height: 8),
        SurfacePanel(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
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

class _SectionKicker extends StatelessWidget {
  const _SectionKicker(this.label);

  final String label;

  @override
  Widget build(BuildContext context) => Text(
    label,
    style: SaldoTextStyles.monoMeta(
      context,
      fontSize: 10.5,
      letterSpacing: 0.8,
    ),
  );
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
