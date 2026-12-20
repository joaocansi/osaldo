import 'package:core/core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_markdown_plus/flutter_markdown_plus.dart';

import 'ledger_classic_modules.dart';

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

class _CommandDraftTable extends StatelessWidget {
  const _CommandDraftTable({
    required this.draft,
    required this.accountName,
    required this.saved,
    required this.border,
    required this.grid,
    required this.headBg,
    required this.ink,
    required this.muted,
    required this.green,
    required this.red,
    required this.onEdit,
    required this.onSave,
  });

  final TransactionDraft draft;
  final String accountName;
  final bool saved;
  final Color border, grid, headBg, ink, muted, green, red;
  final VoidCallback onEdit;
  final VoidCallback onSave;

  @override
  Widget build(BuildContext context) {
    final isInc = draft.type == 'income';
    final isTr = draft.type == 'transfer';
    final typeLbl = isInc ? 'Receita' : (isTr ? 'Transf.' : 'Despesa');
    final recLbl = draft.mode == 'recurring'
        ? 'Mensal · Dia ${draft.dueDate.day.toString().padLeft(2, '0')}'
        : draft.mode == 'installment'
        ? '${draft.installmentCount}x parcelas'
        : shortDate(draft.date);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        Container(
          decoration: BoxDecoration(
            border: Border.all(color: border),
            borderRadius: BorderRadius.circular(3),
          ),
          child: Column(
            children: [
              Container(
                color: headBg,
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 5,
                ),
                child: Row(
                  children: [
                    Expanded(
                      flex: 3,
                      child: Text(
                        'DESCRIÇÃO',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: muted,
                        ),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        'TIPO',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: muted,
                        ),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        'CONTA',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: muted,
                        ),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        'DATA / REPET.',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: muted,
                        ),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        'VALOR',
                        textAlign: TextAlign.right,
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: muted,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                decoration: BoxDecoration(
                  border: Border(top: BorderSide(color: grid)),
                ),
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 8,
                ),
                child: Row(
                  children: [
                    Expanded(
                      flex: 3,
                      child: Text(
                        draft.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                          color: ink,
                        ),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        typeLbl,
                        style: TextStyle(fontSize: 12, color: muted),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        accountName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(fontSize: 12, color: ink),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        recLbl,
                        style: TextStyle(fontSize: 12, color: muted),
                      ),
                    ),
                    Expanded(
                      flex: 2,
                      child: Text(
                        '${isInc ? '+' : (isTr ? '' : '-')}${money(draft.amount)}',
                        textAlign: TextAlign.right,
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                          color: isInc ? green : (isTr ? ink : red),
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Row(
          mainAxisAlignment: MainAxisAlignment.end,
          spacing: 8,
          children: [
            if (saved)
              Text(
                'Salvo no Razão.',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: green,
                ),
              )
            else ...[
              OutlinedButton(
                onPressed: onEdit,
                child: const Text('Editar campos'),
              ),
              FilledButton(
                onPressed: onSave,
                child: const Text('Salvar no Razão'),
              ),
            ],
          ],
        ),
      ],
    );
  }
}

/// Opção 2: Clean, plain-document "Consultas" tab (zero chat bubbles, zero
/// colored left-bars, zero sparkles, zero token counters).
class LedgerClassicConsultasTab extends StatefulWidget {
  const LedgerClassicConsultasTab({
    super.key,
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
  State<LedgerClassicConsultasTab> createState() =>
      _LedgerClassicConsultasTabState();
}

class _QueryEntry {
  _QueryEntry({required this.question, this.result, this.error});
  final String question;
  final AIGatewayResult? result;
  final String? error;
  final Set<int> savedDrafts = {};
}

class _LedgerClassicConsultasTabState extends State<LedgerClassicConsultasTab> {
  final _ctrl = TextEditingController();
  final _scroll = ScrollController();
  final List<_QueryEntry> _entries = [];
  bool _running = false;

  @override
  void dispose() {
    _ctrl.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _execute([String? preset]) async {
    final text = (preset ?? _ctrl.text).trim();
    if (text.isEmpty || _running) return;
    _ctrl.clear();
    setState(() => _running = true);

    final history = <AIConversationMessage>[
      for (final e in _entries) ...[
        AIConversationMessage(role: 'user', content: e.question),
        if (e.result != null)
          AIConversationMessage(role: 'assistant', content: e.result!.message),
      ],
    ];

    try {
      final res = await widget.service.ask(
        prompt: text,
        settings: widget.settings,
        history: history,
      );
      if (!mounted) return;
      setState(() {
        _entries.insert(0, _QueryEntry(question: text, result: res));
        _running = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _entries.insert(0, _QueryEntry(question: text, error: e.toString()));
        _running = false;
      });
    }
  }

  String _accountName(String id) =>
      widget.accounts.where((a) => a.id == id).firstOrNull?.name ?? '—';

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final bg = dark ? const Color(0xff0B0E14) : const Color(0xffFFFFFF);
    final toolbar = dark ? const Color(0xff131822) : const Color(0xffF5F7FA);
    final boxBg = dark ? const Color(0xff121722) : const Color(0xffF8FAFC);
    final border = dark ? const Color(0xff273042) : const Color(0xffBFC7D2);
    final divider = dark ? const Color(0xff1C2332) : const Color(0xffE5E7EB);
    final ink = dark ? const Color(0xffE8ECF4) : const Color(0xff111827);
    final muted = dark ? const Color(0xff8E98AA) : const Color(0xff4B5563);
    final green = dark ? const Color(0xff34D399) : const Color(0xff047857);
    final red = dark ? const Color(0xffF87171) : const Color(0xffB91C1C);

    return Container(
      color: bg,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Plain query input bar at top
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: toolbar,
              border: Border(bottom: BorderSide(color: border)),
            ),
            child: Row(
              spacing: 8,
              children: [
                Expanded(
                  child: SizedBox(
                    height: 34,
                    child: TextField(
                      controller: _ctrl,
                      onSubmitted: (_) => _execute(),
                      style: TextStyle(fontSize: 13, color: ink),
                      decoration: InputDecoration(
                        hintText:
                            'Pergunte sobre seus dados ou digite um lançamento…',
                        hintStyle: TextStyle(fontSize: 12.5, color: muted),
                      ),
                    ),
                  ),
                ),
                FilledButton(
                  onPressed: _running ? null : () => _execute(),
                  child: Text(_running ? 'Consultando…' : 'Executar'),
                ),
                if (_entries.isNotEmpty)
                  OutlinedButton(
                    onPressed: _running
                        ? null
                        : () => setState(() => _entries.clear()),
                    child: const Text('Limpar'),
                  ),
              ],
            ),
          ),
          // Plain document log
          Expanded(
            child: _entries.isEmpty && !_running
                ? Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 520),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        spacing: 12,
                        children: [
                          Text(
                            'Consultas diretas sobre seus dados locais',
                            style: TextStyle(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w700,
                              color: ink,
                            ),
                          ),
                          Text(
                            'Faça uma pergunta ou digite um lançamento em linguagem natural. Nenhuma alteração é salva sem sua confirmação.',
                            textAlign: TextAlign.center,
                            style: TextStyle(fontSize: 12.5, color: muted),
                          ),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            alignment: WrapAlignment.center,
                            children: [
                              for (final q in const [
                                'Onde gastei mais neste mês?',
                                'Qual meu saldo projetado para o próximo mês?',
                                'Quais faturas estão em aberto?',
                              ])
                                OutlinedButton(
                                  onPressed: () => _execute(q),
                                  child: Text(q),
                                ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  )
                : ListView.separated(
                    controller: _scroll,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 24,
                      vertical: 18,
                    ),
                    itemCount: _entries.length + (_running ? 1 : 0),
                    separatorBuilder: (_, _) =>
                        Divider(height: 28, color: divider),
                    itemBuilder: (_, idx) {
                      if (_running && idx == 0) {
                        return Row(
                          spacing: 10,
                          children: [
                            const SizedBox(
                              width: 14,
                              height: 14,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            ),
                            Text(
                              'Consultando dados…',
                              style: TextStyle(fontSize: 13, color: muted),
                            ),
                          ],
                        );
                      }
                      final entry = _entries[_running ? idx - 1 : idx];
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        spacing: 10,
                        children: [
                          Text(
                            '> ${entry.question}',
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w700,
                              color: ink,
                            ),
                          ),
                          if (entry.error != null)
                            Text(
                              entry.error!,
                              style: TextStyle(fontSize: 12.5, color: red),
                            )
                          else if (entry.result != null) ...[
                            if (entry.result!.message.trim().isNotEmpty)
                              MarkdownBody(
                                data: entry.result!.message,
                                selectable: true,
                                styleSheet: _classicMarkdownStyle(
                                  context,
                                  ink: ink,
                                  muted: muted,
                                  border: border,
                                  headBg: toolbar,
                                ),
                              ),
                            for (
                              var i = 0;
                              i < entry.result!.drafts.length;
                              i++
                            )
                              _PlainDraftStrip(
                                draft: entry.result!.drafts[i],
                                accountName: _accountName(
                                  entry.result!.drafts[i].accountId,
                                ),
                                saved: entry.savedDrafts.contains(i),
                                bg: boxBg,
                                border: border,
                                ink: ink,
                                muted: muted,
                                green: green,
                                red: red,
                                onEdit: () =>
                                    widget.onEditDraft(entry.result!.drafts[i]),
                                onSave: () async {
                                  await widget.onSaveDraftDirectly(
                                    entry.result!.drafts[i],
                                  );
                                  if (mounted) {
                                    setState(() => entry.savedDrafts.add(i));
                                  }
                                },
                              ),
                            for (final acc in entry.result!.accountDrafts)
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 12,
                                  vertical: 8,
                                ),
                                decoration: BoxDecoration(
                                  color: boxBg,
                                  border: Border.all(color: border),
                                  borderRadius: BorderRadius.circular(3),
                                ),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        'Nova conta: ${acc.name} · ${accountKindLabel(acc.kind)}',
                                        style: TextStyle(
                                          fontSize: 12.5,
                                          fontWeight: FontWeight.w600,
                                          color: ink,
                                        ),
                                      ),
                                    ),
                                    FilledButton(
                                      onPressed: () =>
                                          widget.onAccountDraft(acc),
                                      child: const Text('Criar conta'),
                                    ),
                                  ],
                                ),
                              ),
                          ],
                        ],
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}

class _PlainDraftStrip extends StatelessWidget {
  const _PlainDraftStrip({
    required this.draft,
    required this.accountName,
    required this.saved,
    required this.bg,
    required this.border,
    required this.ink,
    required this.muted,
    required this.green,
    required this.red,
    required this.onEdit,
    required this.onSave,
  });

  final TransactionDraft draft;
  final String accountName;
  final bool saved;
  final Color bg, border, ink, muted, green, red;
  final VoidCallback onEdit;
  final VoidCallback onSave;

  @override
  Widget build(BuildContext context) {
    final isInc = draft.type == 'income';
    final isTr = draft.type == 'transfer';
    final meta = [
      accountName,
      isInc ? 'Receita' : (isTr ? 'Transferência' : 'Despesa'),
      if (draft.mode == 'recurring')
        'Mensal (dia ${draft.dueDate.day.toString().padLeft(2, '0')})'
      else if (draft.mode == 'installment')
        '${draft.installmentCount}x parcelas'
      else
        shortDate(draft.date),
    ].join(' · ');

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
      decoration: BoxDecoration(
        color: bg,
        border: Border.all(color: border),
        borderRadius: BorderRadius.circular(3),
      ),
      child: Row(
        spacing: 12,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 2,
              children: [
                Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(
                        text: '${draft.name} · ',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: ink,
                        ),
                      ),
                      TextSpan(
                        text:
                            '${isInc ? '+' : (isTr ? '' : '-')}${money(draft.amount)}',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: isInc ? green : (isTr ? ink : red),
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ],
                  ),
                ),
                Text(meta, style: TextStyle(fontSize: 11.5, color: muted)),
              ],
            ),
          ),
          if (saved)
            Text(
              'Salvo',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: green,
              ),
            )
          else ...[
            OutlinedButton(onPressed: onEdit, child: const Text('Editar')),
            FilledButton(onPressed: onSave, child: const Text('Salvar')),
          ],
        ],
      ),
    );
  }
}

MarkdownStyleSheet _classicMarkdownStyle(
  BuildContext context, {
  required Color ink,
  required Color muted,
  required Color border,
  required Color headBg,
}) => MarkdownStyleSheet.fromTheme(Theme.of(context)).copyWith(
  p: TextStyle(fontSize: 13, height: 1.5, color: ink),
  strong: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: ink),
  tableBorder: TableBorder.all(color: border, width: 1),
  tableHead: TextStyle(
    fontSize: 11,
    fontWeight: FontWeight.w700,
    color: muted,
  ),
  tableBody: TextStyle(
    fontSize: 12.5,
    color: ink,
    fontFeatures: const [FontFeature.tabularFigures()],
  ),
  tableCellsPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
);
