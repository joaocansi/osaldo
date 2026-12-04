import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:uuid/uuid.dart';

import '../../../../core/presentation/widgets/app_select_field.dart';
import '../../../../core/presentation/widgets/design_system.dart';
import '../../../../core/presentation/widgets/saldo_inputs.dart';
import '../../../../core/presentation/widgets/saldo_mark.dart';
import '../../application/account_draft.dart';
import '../../domain/entities/finance_account.dart';

Future<FinanceAccount?> showAccountEditor(
  BuildContext context, {
  AccountDraft? initialDraft,
  FinanceAccount? editing,
}) => showDialog<FinanceAccount>(
  context: context,
  builder: (_) => AccountEditor(initialDraft: initialDraft, editing: editing),
);

class AccountEditor extends StatefulWidget {
  const AccountEditor({super.key, this.initialDraft, this.editing});
  final AccountDraft? initialDraft;
  final FinanceAccount? editing;

  @override
  State<AccountEditor> createState() => _AccountEditorState();
}

class _AccountEditorState extends State<AccountEditor> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name;
  late final TextEditingController _value;
  late final TextEditingController _closing;
  late final TextEditingController _due;
  late final TextEditingController _lastFour;
  late String _kind;
  late String _cardBrand;
  bool _submitted = false;

  @override
  void initState() {
    super.initState();
    final editing = widget.editing;
    final draft = widget.initialDraft;
    _kind = editing?.kind ?? draft?.kind ?? 'account';
    _cardBrand = editing?.cardBrand ?? 'mastercard';
    _name = TextEditingController(text: editing?.name ?? draft?.name ?? '');
    _value = TextEditingController(
      text: editing != null
          ? formatBrInputAmount(
              editing.isCard ? editing.limit : editing.openingBalance,
            )
          : draft == null
          ? ''
          : formatBrInputAmount(
              (_kind == 'card' ? draft.limitCents : draft.openingBalanceCents) /
                  100,
            ),
    );
    _closing = TextEditingController(
      text: (editing?.closingDay ?? draft?.closingDay ?? 4).toString(),
    );
    _due = TextEditingController(
      text: (editing?.dueDay ?? draft?.dueDay ?? 10).toString(),
    );
    _lastFour = TextEditingController(text: editing?.lastFourDigits ?? '');
  }

  @override
  void dispose() {
    _name.dispose();
    _value.dispose();
    _closing.dispose();
    _due.dispose();
    _lastFour.dispose();
    super.dispose();
  }

  double? _amount(String text) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return _kind == 'card' ? null : 0;
    return parseBrAmount(trimmed);
  }

  String? _day(String? text) {
    final day = int.tryParse(text ?? '');
    return day == null || day < 1 || day > 31
        ? 'Informe um dia de 1 a 31.'
        : null;
  }

  void _save() {
    setState(() => _submitted = true);
    if (!_formKey.currentState!.validate()) return;
    final amount = _amount(_value.text)!;
    final digits = sanitizeLastFourDigits(_lastFour.text);
    Navigator.pop(
      context,
      FinanceAccount(
        id: widget.editing?.id ?? const Uuid().v4(),
        name: _name.text.trim(),
        kind: _kind,
        openingBalance: _kind == 'card' ? 0 : amount,
        limit: _kind == 'card' ? amount : 0,
        closingDay: _kind == 'card' ? int.parse(_closing.text) : 4,
        dueDay: _kind == 'card' ? int.parse(_due.text) : 10,
        archived: widget.editing?.archived ?? false,
        cardBrand: _kind == 'card' ? _cardBrand : null,
        lastFourDigits: _kind == 'card' ? digits : null,
      ),
    );
  }

  IconData get _kindIcon => switch (_kind) {
    'card' => Icons.credit_card_rounded,
    'cash' => Icons.account_balance_wallet_rounded,
    _ => Icons.account_balance_rounded,
  };

  String get _kindLabel => switch (_kind) {
    'card' => 'cartão',
    'cash' => 'carteira',
    _ => 'conta',
  };

  String get _title {
    if (widget.editing != null) return 'Editar $_kindLabel';
    if (widget.initialDraft != null) return 'Revisar $_kindLabel';
    return switch (_kind) {
      'card' => 'Novo cartão',
      'cash' => 'Nova carteira',
      _ => 'Nova conta',
    };
  }

  @override
  Widget build(BuildContext context) {
    final isCard = _kind == 'card';
    return AlertDialog(
      title: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.primaryContainer,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              _kindIcon,
              size: 22,
              color: Theme.of(context).colorScheme.onPrimaryContainer,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(child: Text(_title)),
        ],
      ),
      content: SizedBox(
        width: 460,
        child: SingleChildScrollView(
          child: Form(
            key: _formKey,
            autovalidateMode: _submitted
                ? AutovalidateMode.onUserInteraction
                : AutovalidateMode.disabled,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (isCard) ...[
                  _LiveCardPreview(
                    name: _name.text.trim().isEmpty
                        ? 'Seu cartão'
                        : _name.text.trim(),
                    brand: _cardBrand,
                    lastFourDigits: sanitizeLastFourDigits(_lastFour.text),
                  ),
                  const SizedBox(height: 16),
                ],
                SaldoTextFormField(
                  label: 'Nome',
                  controller: _name,
                  onChanged: (_) {
                    if (isCard) setState(() {});
                  },
                  hintText: isCard
                      ? 'Ex.: Nubank Ultravioleta, Inter'
                      : _kind == 'cash'
                      ? 'Ex.: Carteira, Dinheiro em casa'
                      : 'Ex.: Itaú, Nubank, Conta corrente',
                  inputFormatters: [LengthLimitingTextInputFormatter(160)],
                  validator: (value) => value == null || value.trim().isEmpty
                      ? 'Informe o nome.'
                      : RegExp(r'[\x00-\x1f\x7f]').hasMatch(value)
                      ? 'Use um nome válido.'
                      : null,
                ),
                const SizedBox(height: 14),
                AppSelectField<String>(
                  value: _kind,
                  label: 'Tipo',
                  options: const [
                    AppSelectOption(value: 'account', label: 'Conta'),
                    AppSelectOption(value: 'cash', label: 'Carteira/dinheiro'),
                    AppSelectOption(value: 'card', label: 'Cartão de crédito'),
                  ],
                  onChanged: (kind) => setState(() => _kind = kind),
                ),
                if (isCard) ...[
                  const SizedBox(height: 14),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        flex: 3,
                        child: AppSelectField<String>(
                          key: const ValueKey('account-card-brand-field'),
                          value: _cardBrand,
                          label: 'Bandeira',
                          options: [
                            for (final entry in cardBrandOptions.entries)
                              AppSelectOption(
                                value: entry.key,
                                label: entry.value,
                              ),
                          ],
                          onChanged: (brand) =>
                              setState(() => _cardBrand = brand),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        flex: 2,
                        child: SaldoTextFormField(
                          key: const ValueKey('account-card-last4-field'),
                          label: 'Últimos 4 dígitos',
                          controller: _lastFour,
                          hintText: '1234',
                          keyboardType: TextInputType.number,
                          onChanged: (_) => setState(() {}),
                          inputFormatters: [
                            FilteringTextInputFormatter.digitsOnly,
                            LengthLimitingTextInputFormatter(4),
                          ],
                          validator: (value) {
                            final digits = (value ?? '').trim();
                            if (digits.isEmpty) return null;
                            if (digits.length != 4) {
                              return 'Informe 4 dígitos.';
                            }
                            return null;
                          },
                        ),
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 14),
                SaldoTextFormField(
                  label: isCard ? 'Limite total' : 'Saldo inicial',
                  controller: _value,
                  prefixText: 'R\$',
                  hintText: '0,00',
                  keyboardType: const TextInputType.numberWithOptions(
                    decimal: true,
                    signed: true,
                  ),
                  validator: (text) {
                    final value = _amount(text ?? '');
                    return value == null || isCard && value <= 0
                        ? isCard
                              ? 'Informe um limite maior que zero.'
                              : 'Informe um saldo válido.'
                        : null;
                  },
                ),
                if (isCard) ...[
                  const SizedBox(height: 14),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: SaldoTextFormField(
                          label: 'Dia de fechamento',
                          controller: _closing,
                          hintText: '1 a 31',
                          keyboardType: TextInputType.number,
                          validator: _day,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: SaldoTextFormField(
                          label: 'Dia de vencimento',
                          controller: _due,
                          hintText: '1 a 31',
                          keyboardType: TextInputType.number,
                          validator: _day,
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancelar'),
        ),
        FilledButton(onPressed: _save, child: const Text('Salvar')),
      ],
    );
  }
}

class _LiveCardPreview extends StatelessWidget {
  const _LiveCardPreview({
    required this.name,
    required this.brand,
    this.lastFourDigits,
  });

  final String name;
  final String brand;
  final String? lastFourDigits;

  @override
  Widget build(BuildContext context) {
    final brandName = cardBrandLabel(brand);
    final masked = lastFourDigits != null && lastFourDigits!.isNotEmpty
        ? '•••• ${lastFourDigits!}'
        : '•••• ••••';
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [SaldoBrandColors.forestDeep, SaldoBrandColors.moss],
        ),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: Colors.white.withValues(alpha: .14),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 30,
                height: 22,
                decoration: BoxDecoration(
                  color: const Color(0xffE6D5A9).withValues(alpha: .88),
                  borderRadius: BorderRadius.circular(5),
                  border: Border.all(
                    color: Colors.white.withValues(alpha: .3),
                    width: .8,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Icon(
                Icons.wifi_rounded,
                size: 16,
                color: Colors.white.withValues(alpha: .65),
              ),
              const Spacer(),
              Text(
                brandName,
                style: const TextStyle(
                  color: SaldoBrandColors.white,
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                  letterSpacing: .3,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Text(
            name,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              color: SaldoBrandColors.white,
              fontSize: 17,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            masked,
            style: TextStyle(
              color: SaldoBrandColors.beige50.withValues(alpha: .85),
              fontSize: 13.5,
              fontWeight: FontWeight.w600,
              letterSpacing: 1.1,
              fontFeatures: SaldoTextStyles.tabularFeatures,
            ),
          ),
        ],
      ),
    );
  }
}
