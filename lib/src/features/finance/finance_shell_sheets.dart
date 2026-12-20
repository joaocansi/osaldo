part of 'finance_shell.dart';

/// Modal, sheet, voice-capture, and command-palette launchers shared across
/// the Classic and Modern shells.
extension _FinanceShellSheets on _FinanceShellState {
  Future<void> _openMobileMoreSheet() async {
    final selected = await showModalBottomSheet<int>(
      context: context,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: Wrap(
          children: [
            ListTile(
              leading: const Icon(Icons.account_balance_outlined),
              title: const Text('Contas'),
              selected: _page == FinancePageIndex.accounts,
              onTap: () => Navigator.pop(context, FinancePageIndex.accounts),
            ),
            ListTile(
              leading: const Icon(Icons.credit_card_outlined),
              title: const Text('Cartões'),
              selected: _page == FinancePageIndex.cards,
              onTap: () => Navigator.pop(context, FinancePageIndex.cards),
            ),
            ListTile(
              leading: const Icon(Icons.calendar_today_outlined),
              title: const Text('Fixos & Parcelas'),
              selected: _page == FinancePageIndex.fixed,
              onTap: () => Navigator.pop(context, FinancePageIndex.fixed),
            ),
            ListTile(
              leading: const Icon(Icons.donut_small_outlined),
              title: const Text('Orçamento'),
              selected: _page == FinancePageIndex.budgets,
              onTap: () => Navigator.pop(context, FinancePageIndex.budgets),
            ),
            ListTile(
              leading: const Icon(Icons.bar_chart_rounded),
              title: const Text('Análises'),
              selected: _page == FinancePageIndex.analytics,
              onTap: () => Navigator.pop(context, FinancePageIndex.analytics),
            ),
            ListTile(
              leading: const Icon(Icons.auto_awesome_outlined),
              title: const Text('Assistente'),
              selected: _page == FinancePageIndex.assistant,
              onTap: () => Navigator.pop(context, FinancePageIndex.assistant),
            ),
            ListTile(
              leading: const Icon(Icons.settings_outlined),
              title: const Text('Configurações'),
              selected: _page == FinancePageIndex.settings,
              onTap: () => Navigator.pop(context, FinancePageIndex.settings),
            ),
          ],
        ),
      ),
    );
    if (selected != null && mounted) _selectPage(selected);
  }

  Future<void> _pickDashboardMonth() async {
    final selected = await showDatePicker(
      context: context,
      initialDate: _controller.selectedMonth,
      firstDate: DateTime(1),
      lastDate: DateTime(9999, 12, 31),
      initialDatePickerMode: DatePickerMode.year,
      helpText: 'Escolha o mês',
    );
    if (selected != null) _controller.selectMonth(monthStart(selected));
  }

  String _shortMonthChip(DateTime month) {
    final full = monthLabel(month);
    final parts = full.split(' ');
    if (parts.length < 2) return full;
    final abbr = parts.first.length >= 3
        ? parts.first.substring(0, 3)
        : parts.first;
    return '$abbr ${parts.last}';
  }

  Future<bool> _openTransaction([
    FinanceTransaction? editing,
    TransactionDraft? initialDraft,
  ]) async {
    if (!_allowMutation()) return false;
    if (editing?.isCardPayment == true) {
      final card = _controller.accounts
          .where((account) => account.id == editing!.targetAccountId)
          .firstOrNull;
      if (card == null) {
        _showFinanceError(
          'O cart\u00e3o associado ao pagamento n\u00e3o foi encontrado.',
        );
        return false;
      }
      await _openInvoicePayment(
        _controller.invoiceSummary(card, editing!.dueDate),
        editing: editing,
      );
      return false;
    }
    if (editing == null && _controller.accounts.isEmpty) {
      _selectPage(2);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Crie uma conta ou cartão antes do primeiro lançamento.',
          ),
        ),
      );
      return false;
    }
    final effectiveDraft =
        initialDraft ??
        (editing == null &&
                _page == FinancePageIndex.transactions &&
                _transactionsViewMode == TransactionsViewMode.calendar &&
                _selectedCalendarDate != null
            ? TransactionDraft.template(date: _selectedCalendarDate)
            : null);
    final result = _useClassicUi
        ? await showLedgerTransactionDialog(
            context,
            accounts: _controller.accounts,
            editing: editing,
            initialDraft: effectiveDraft,
          )
        : await showAdaptiveSheet<TransactionSaveResult>(
            context: context,
            builder: (_) => TransactionEditor(
              accounts: _controller.accounts,
              editing: editing,
              initialDraft: effectiveDraft,
            ),
          );
    if (result == null || result.items.isEmpty) return false;
    var applyToFuture = false;
    if (editing != null && (editing.isInstallment || editing.isRecurring)) {
      final scope = await _askTransactionEditScope(editing);
      if (scope == null) return false;
      applyToFuture = scope;
    }
    try {
      await _controller.saveTransaction(
        items: result.items,
        draft: result.draft,
        editing: editing,
        applyToFuture: applyToFuture,
      );
    } on InvoicePaymentException catch (error) {
      _showFinanceError(error.message);
      return false;
    }
    _sync.markLocalChange();
    if (!mounted) return true;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Lançamento salvo localmente.'),
        behavior: SnackBarBehavior.floating,
      ),
    );
    return true;
  }

  Future<void> _openPrimaryQuickEntry() async {
    if (_settings.ai.isAIQuickEntry) {
      await _openAIQuickEntry();
    } else {
      await _openTransaction();
    }
  }

  Future<void> _openAlternativeQuickEntry() async {
    if (_settings.ai.isAIQuickEntry) {
      await _openTransaction();
    } else {
      await _openAIQuickEntry();
    }
  }

  bool _canStartInlineVoice() {
    if (!_allowMutation()) return false;
    if (_controller.accounts.isEmpty) {
      _selectPage(FinancePageIndex.accounts);
      _showVoiceMessage(
        'Crie uma conta ou cartão antes do primeiro lançamento.',
      );
      return false;
    }
    if (!_settings.hasAIKey) {
      _showVoiceMessage(
        'Configure sua chave de IA em Configurações para falar com o Saldo.',
        openSettings: true,
      );
      return false;
    }
    return true;
  }

  void _showVoiceMessage(String message, {bool openSettings = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(message),
          behavior: SnackBarBehavior.floating,
          action: openSettings
              ? SnackBarAction(
                  label: 'Configurar',
                  onPressed: () => _selectPage(FinancePageIndex.settings),
                )
              : null,
        ),
      );
  }

  void _startInlineVoice({required bool holdGesture}) {
    _inlineVoice.startListening(
      canStart: _canStartInlineVoice,
      onMessage: _showVoiceMessage,
      holdGesture: holdGesture,
    );
  }

  void _stopAndProcessInlineVoice() {
    _inlineVoice.stopAndProcess(
      processAudio: (audio) =>
          _assistant.ask(prompt: '', settings: _settings.ai, audio: audio),
      onResult: (result) => _openAIQuickEntry(initialResult: result),
      onMessage: _showVoiceMessage,
    );
  }

  void _cancelInlineVoice() {
    _inlineVoice.cancelListening();
  }

  void _toggleInlineVoice() {
    if (_inlineVoice.isListening) {
      _stopAndProcessInlineVoice();
    } else if (_inlineVoice.isIdle) {
      _startInlineVoice(holdGesture: false);
    }
  }

  Future<void> _openAIQuickEntry({AIGatewayResult? initialResult}) async {
    if (!_allowMutation()) return;
    if (_controller.accounts.isEmpty) {
      _selectPage(2);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Crie uma conta ou cartão antes do primeiro lançamento.',
          ),
        ),
      );
      return;
    }
    final action = await showAdaptiveSheet<AIQuickEntryAction>(
      context: context,
      desktopWidth: 480,
      builder: (_) => AIQuickEntrySheet(
        service: _assistant,
        settings: _settings.ai,
        hasAIKey: _settings.hasAIKey,
        accounts: _controller.accounts,
        onConfirmDraft: _saveDraftDirectly,
        initialResult: initialResult,
      ),
    );
    if (!mounted || action == null) return;
    switch (action) {
      case AIQuickEntryOpenManual(:final draft):
        await _openTransaction(null, draft);
      case AIQuickEntryOpenSettings():
        _selectPage(FinancePageIndex.settings);
    }
  }

  void _openCommandPalette() {
    if (_controller.isLoading || _settings.loading) return;
    showCommandPalette(
      context: context,
      accounts: _controller.accounts,
      transactions: _controller.transactions,
      onSelectPage: _selectPage,
      onNewTransaction: _openTransaction,
      onToggleTheme: _toggleTheme,
      onOpenAccount: _openAccount,
      onEditTransaction: _openTransaction,
      dark: widget.dark,
    );
  }
}
