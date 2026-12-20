part of '../../ledger_classic_consultas.dart';

/// Opção 1: Classic command palette (`Ctrl+K`) floating over the Razão.
/// Accepts natural-language entries or financial queries without chat clutter.
Future<void> showLedgerCommandDialog(
  BuildContext context, {
  required AssistantService service,
  required AISettings settings,
  required List<FinanceAccount> accounts,
  required Future<void> Function(TransactionDraft draft) onSaveDraftDirectly,
  required Future<void> Function(TransactionDraft draft) onEditDraft,
  required Future<void> Function(AccountDraft draft) onAccountDraft,
}) {
  return showDialog<void>(
    context: context,
    barrierColor: Colors.black.withValues(alpha: .55),
    builder: (_) => _LedgerCommandDialog(
      service: service,
      settings: settings,
      accounts: accounts,
      onSaveDraftDirectly: onSaveDraftDirectly,
      onEditDraft: onEditDraft,
      onAccountDraft: onAccountDraft,
    ),
  );
}

class _LedgerCommandDialog extends StatefulWidget {
  const _LedgerCommandDialog({
    required this.service,
    required this.settings,
    required this.accounts,
    required this.onSaveDraftDirectly,
    required this.onEditDraft,
    required this.onAccountDraft,
  });

  final AssistantService service;
  final AISettings settings;
  final List<FinanceAccount> accounts;
  final Future<void> Function(TransactionDraft draft) onSaveDraftDirectly;
  final Future<void> Function(TransactionDraft draft) onEditDraft;
  final Future<void> Function(AccountDraft draft) onAccountDraft;

  @override
  State<_LedgerCommandDialog> createState() => _LedgerCommandDialogState();
}

class _LedgerCommandDialogState extends State<_LedgerCommandDialog> {
  final _ctrl = TextEditingController();
  bool _loading = false;
  String? _error;
  AIGatewayResult? _result;
  final Set<int> _savedDraftIndexes = {};

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _run() async {
    final text = _ctrl.text.trim();
    if (text.isEmpty || _loading) return;
    setState(() {
      _loading = true;
      _error = null;
      _result = null;
      _savedDraftIndexes.clear();
    });
    try {
      final res = await widget.service.ask(
        prompt: text,
        settings: widget.settings,
      );
      if (!mounted) return;
      setState(() {
        _result = res;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  String _accountName(String id) =>
      widget.accounts.where((a) => a.id == id).firstOrNull?.name ?? '—';

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final bg = dark ? const Color(0xff0F131B) : const Color(0xffFFFFFF);
    final inputBg = dark ? const Color(0xff0B0E14) : const Color(0xffF8FAFC);
    final footBg = dark ? const Color(0xff131822) : const Color(0xffF1F5F9);
    final border = dark ? const Color(0xff354156) : const Color(0xffBFC7D2);
    final grid = dark ? const Color(0xff1E2636) : const Color(0xffE5E7EB);
    final ink = dark ? const Color(0xffE8ECF4) : const Color(0xff111827);
    final muted = dark ? const Color(0xff8E98AA) : const Color(0xff4B5563);
    final green = dark ? const Color(0xff34D399) : const Color(0xff047857);
    final red = dark ? const Color(0xffF87171) : const Color(0xffB91C1C);

    return Theme(
      data: buildLedgerClassicTheme(Theme.of(context), dark: dark),
      child: Dialog(
        alignment: Alignment.topCenter,
        insetPadding: const EdgeInsets.fromLTRB(24, 72, 24, 24),
        backgroundColor: bg,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(4),
          side: BorderSide(color: border),
        ),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 660, maxHeight: 540),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Command input bar
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: inputBg,
                  border: Border(bottom: BorderSide(color: border)),
                ),
                child: Row(
                  spacing: 8,
                  children: [
                    Text(
                      '>',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: muted,
                      ),
                    ),
                    Expanded(
                      child: TextField(
                        controller: _ctrl,
                        autofocus: true,
                        onSubmitted: (_) => _run(),
                        style: TextStyle(fontSize: 13.5, color: ink),
                        decoration: InputDecoration(
                          hintText:
                              'Ex.: aluguel 2100 todo dia 5 no itaú · ou · quanto gastei em dez?',
                          hintStyle: TextStyle(fontSize: 13, color: muted),
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          filled: false,
                          contentPadding: const EdgeInsets.symmetric(
                            vertical: 6,
                          ),
                        ),
                      ),
                    ),
                    FilledButton(
                      onPressed: _loading ? null : _run,
                      child: Text(_loading ? 'Aguarde…' : 'Executar ↵'),
                    ),
                  ],
                ),
              ),
              // Result area
              if (_loading)
                Padding(
                  padding: const EdgeInsets.all(18),
                  child: Row(
                    spacing: 10,
                    children: [
                      const SizedBox(
                        width: 14,
                        height: 14,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                      Text(
                        'Processando consulta nos seus dados locais…',
                        style: TextStyle(fontSize: 12.5, color: muted),
                      ),
                    ],
                  ),
                )
              else if (_error != null)
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Text(
                    _error!,
                    style: TextStyle(fontSize: 12.5, color: red),
                  ),
                )
              else if (_result != null)
                Flexible(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      spacing: 12,
                      children: [
                        if (_result!.drafts.isNotEmpty) ...[
                          Text(
                            _result!.drafts.length == 1
                                ? 'LANÇAMENTO IDENTIFICADO'
                                : 'LANÇAMENTOS IDENTIFICADOS (${_result!.drafts.length})',
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.4,
                              color: muted,
                            ),
                          ),
                          for (var i = 0; i < _result!.drafts.length; i++)
                            _CommandDraftTable(
                              draft: _result!.drafts[i],
                              accountName: _accountName(
                                _result!.drafts[i].accountId,
                              ),
                              saved: _savedDraftIndexes.contains(i),
                              border: border,
                              grid: grid,
                              headBg: footBg,
                              ink: ink,
                              muted: muted,
                              green: green,
                              red: red,
                              onEdit: () async {
                                final d = _result!.drafts[i];
                                Navigator.pop(context);
                                await widget.onEditDraft(d);
                              },
                              onSave: () async {
                                await widget.onSaveDraftDirectly(
                                  _result!.drafts[i],
                                );
                                if (mounted) {
                                  setState(() => _savedDraftIndexes.add(i));
                                }
                              },
                            ),
                        ],
                        if (_result!.accountDrafts.isNotEmpty)
                          for (final accDraft in _result!.accountDrafts)
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: footBg,
                                border: Border.all(color: border),
                                borderRadius: BorderRadius.circular(3),
                              ),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      'Nova conta: ${accDraft.name} (${accountKindLabel(accDraft.kind)})',
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w700,
                                        color: ink,
                                      ),
                                    ),
                                  ),
                                  FilledButton(
                                    onPressed: () async {
                                      Navigator.pop(context);
                                      await widget.onAccountDraft(accDraft);
                                    },
                                    child: const Text('Revisar e criar'),
                                  ),
                                ],
                              ),
                            ),
                        if (_result!.message.trim().isNotEmpty &&
                            _result!.drafts.isEmpty)
                          MarkdownBody(
                            data: _result!.message,
                            selectable: true,
                            styleSheet: _classicMarkdownStyle(
                              context,
                              ink: ink,
                              muted: muted,
                              border: border,
                              headBg: footBg,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              // Classic status footer
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: footBg,
                  border: Border(top: BorderSide(color: border)),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Aceita lançamentos e perguntas sobre contas, faturas e meses futuros.',
                        style: TextStyle(fontSize: 11, color: muted),
                      ),
                    ),
                    Text(
                      'ESC fechar',
                      style: TextStyle(fontSize: 11, color: muted),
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

