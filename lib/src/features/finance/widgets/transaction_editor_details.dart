part of 'transaction_editor.dart';

extension _TransactionEditorDetails on _TransactionEditorState {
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
                .map(
                  (item) => AppSelectOption(value: item.id, label: item.name),
                )
                .toList(),
            onChanged: (value) => _update(() {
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
              onChanged: (value) => _update(() {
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
                onTap: () => _update(() {
                  _date = today;
                  _dueDate = today;
                }),
              ),
              _QuickDatePill(
                label: 'Ontem',
                selected: _isSameDay(_date, yesterday),
                onTap: () => _update(() {
                  _date = yesterday;
                  _dueDate = yesterday;
                }),
              ),
              DateButton(
                inline: true,
                label: 'Data',
                value: _date,
                onChanged: (value) => _update(() => _date = value),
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
            onChanged: (value) => _update(() => _dueDate = value),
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
            onChanged: (value) => _update(() => _status = value),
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
              showCheckmark: false,
              label: Text(option.$2),
              selected: _repeatMode == option.$1,
              onSelected: (_) => _update(() => _repeatMode = option.$1),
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
                  onChanged: (value) => _update(() {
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
                      _update(() => _initialInstallment = value),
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
          onChanged: (value) => _update(() => _recurrence = value),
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
          : (dark
                ? SaldoBrandColors.darkSurfaceHigh
                : SaldoBrandColors.beige100),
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
