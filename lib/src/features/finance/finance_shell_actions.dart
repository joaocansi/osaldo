part of 'finance_shell.dart';

/// User-initiated mutations executed from either the Classic or Modern shells
/// (saving/deleting transactions, paying invoices, managing accounts/budgets,
/// and triggering factory reset).
///
/// Every mutating action checks [_allowMutation] first so concurrent factory
/// resets cannot race with user edits, and notifies [_sync.markLocalChange] on
/// success.
extension _FinanceShellActions on _FinanceShellState {
  Future<bool> _saveDraftDirectly(TransactionDraft draft) async {
    if (!_allowMutation()) return false;
    final items = const TransactionBuilder().build(draft, _controller.accounts);
    if (items.isEmpty) return false;
    try {
      await _controller.saveTransaction(items: items, draft: draft);
    } on InvoicePaymentException catch (error) {
      _showFinanceError(error.message);
      return false;
    }
    _sync.markLocalChange();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Lançamento salvo localmente.'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
    return true;
  }

  Future<void> _deleteTransaction(
    FinanceTransaction transaction,
    bool futureGroup,
  ) async {
    if (!_allowMutation()) return;
    if (transaction.isCardPayment) {
      await _deleteInvoicePayment(transaction);
      return;
    }
    final confirmed = _useClassicUi
        ? await showLedgerConfirmDialog(
            context,
            title: futureGroup
                ? 'Excluir esta e as próximas?'
                : 'Excluir transação?',
            message: futureGroup
                ? '“${transaction.name}” e todas as ocorrências posteriores desta série serão excluídas. Esta ação não pode ser desfeita.'
                : '“${transaction.name}” será excluída somente desta data. Esta ação não pode ser desfeita.',
            confirmLabel: 'Excluir',
            danger: true,
          )
        : (await showDialog<bool>(
              context: context,
              builder: (context) => AlertDialog(
                title: Text(
                  futureGroup
                      ? 'Excluir esta e as próximas?'
                      : 'Excluir transação?',
                ),
                content: Text(
                  futureGroup
                      ? '“${transaction.name}” e todas as ocorrências posteriores desta série serão excluídas. Esta ação não pode ser desfeita.'
                      : '“${transaction.name}” será excluída somente desta data. Esta ação não pode ser desfeita.',
                ),
                actions: [
                  TextButton(
                    onPressed: () => Navigator.pop(context, false),
                    child: const Text('Cancelar'),
                  ),
                  FilledButton(
                    onPressed: () => Navigator.pop(context, true),
                    child: const Text('Excluir'),
                  ),
                ],
              ),
            ) ??
            false);
    if (!confirmed) return;
    try {
      await _controller.deleteTransaction(
        transaction,
        futureGroup: futureGroup,
      );
    } on InvoicePaymentException catch (error) {
      _showFinanceError(error.message);
      return;
    }
    _sync.markLocalChange();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            futureGroup
                ? 'Esta ocorrência e as próximas foram excluídas.'
                : 'Transação excluída.',
          ),
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
  }

  Future<bool?> _askTransactionEditScope(FinanceTransaction transaction) =>
      _useClassicUi
      ? showLedgerScopeDialog(
          context,
          isInstallment: transaction.isInstallment,
        )
      : showDialog<bool>(
          context: context,
          builder: (context) => AlertDialog(
            title: const Text('Aplicar alteração'),
            content: Text(
              transaction.isInstallment
                  ? 'Esta transação faz parte de um parcelamento. Onde deseja aplicar as alterações?'
                  : 'Esta transação faz parte de uma recorrência. Onde deseja aplicar as alterações?',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: const Text('Cancelar'),
              ),
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Somente esta'),
              ),
              FilledButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Esta e as próximas'),
              ),
            ],
          ),
        );

  Future<void> _openInvoicePayment(
    CardInvoiceSummary summary, {
    FinanceTransaction? editing,
  }) async {
    if (!_allowMutation()) return;
    final result = _useClassicUi
        ? await showLedgerInvoicePaymentDialog(
            context,
            summary: summary,
            accounts: _controller.accounts,
            editing: editing,
            validate: (draft) =>
                _controller.validateInvoicePayment(draft, editing: editing),
          )
        : await showAdaptiveSheet<InvoicePaymentSaveResult>(
            context: context,
            desktopWidth: 460,
            builder: (_) => InvoicePaymentSheet(
              summary: summary,
              accounts: _controller.accounts,
              editing: editing,
              validate: (draft) =>
                  _controller.validateInvoicePayment(draft, editing: editing),
            ),
          );
    if (result == null) return;
    try {
      await _controller.saveInvoicePayment(
        result.draft,
        editing: editing,
        negativeBalanceConfirmed: result.negativeBalanceConfirmed,
      );
    } on InvoicePaymentException catch (error) {
      _showFinanceError(error.message);
      return;
    }
    _sync.markLocalChange();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          editing == null
              ? 'Pagamento registrado localmente.'
              : 'Pagamento atualizado localmente.',
        ),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Future<void> _deleteInvoicePayment(FinanceTransaction payment) async {
    if (!_allowMutation()) return;
    final confirmed = _useClassicUi
        ? await showLedgerConfirmDialog(
            context,
            title: 'Estornar pagamento?',
            message:
                'O valor de ${money(payment.amount)} voltar\u00e1 para a conta de '
                'origem e a fatura ser\u00e1 reaberta.',
            confirmLabel: 'Estornar',
            danger: true,
          )
        : (await showDialog<bool>(
              context: context,
              builder: (context) => AlertDialog(
                title: const Text('Estornar pagamento?'),
                content: Text(
                  'O valor de ${money(payment.amount)} voltar\u00e1 para a conta de '
                  'origem e a fatura ser\u00e1 reaberta.',
                ),
                actions: [
                  TextButton(
                    onPressed: () => Navigator.pop(context, false),
                    child: const Text('Cancelar'),
                  ),
                  FilledButton(
                    onPressed: () => Navigator.pop(context, true),
                    child: const Text('Estornar'),
                  ),
                ],
              ),
            ) ??
            false);
    if (!confirmed) return;
    await _controller.deleteInvoicePayment(payment);
    _sync.markLocalChange();
  }

  void _showFinanceError(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
    );
  }

  Future<void> _deleteAccount(FinanceAccount account) async {
    if (!_allowMutation()) return;
    final linked = _controller.transactionsLinkedTo(account);
    final entity = account.isCard ? 'cartão' : 'conta';
    final confirmed = _useClassicUi
        ? await showLedgerConfirmDialog(
            context,
            title: 'Excluir $entity?',
            message: linked.isEmpty
                ? '“${account.name}” será excluído permanentemente.'
                : '“${account.name}” possui ${linked.length} ${linked.length == 1 ? 'transação vinculada' : 'transações vinculadas'}. Ao continuar, elas também serão excluídas, incluindo transferências ou pagamentos relacionados. Esta ação não pode ser desfeita.',
            confirmLabel: linked.isEmpty ? 'Excluir' : 'Excluir tudo',
            danger: true,
          )
        : (await showDialog<bool>(
              context: context,
              builder: (context) => AlertDialog(
                title: Text('Excluir $entity?'),
                content: Text(
                  linked.isEmpty
                      ? '“${account.name}” será excluído permanentemente.'
                      : '“${account.name}” possui ${linked.length} ${linked.length == 1 ? 'transação vinculada' : 'transações vinculadas'}. Ao continuar, elas também serão excluídas, incluindo transferências ou pagamentos relacionados. Esta ação não pode ser desfeita.',
                ),
                actions: [
                  TextButton(
                    onPressed: () => Navigator.pop(context, false),
                    child: const Text('Cancelar'),
                  ),
                  FilledButton(
                    onPressed: () => Navigator.pop(context, true),
                    child: Text(linked.isEmpty ? 'Excluir' : 'Excluir tudo'),
                  ),
                ],
              ),
            ) ??
            false);
    if (!confirmed || !mounted) return;
    final deleted = await _controller.deleteAccount(
      account,
      deleteLinkedTransactions: linked.isNotEmpty,
    );
    if (!deleted) return;
    _sync.markLocalChange();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          linked.isEmpty
              ? 'O cadastro “${account.name}” foi excluído.'
              : 'O cadastro “${account.name}” e seus lançamentos foram excluídos.',
        ),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Future<void> _markAsPaid(FinanceTransaction transaction) async {
    if (!_allowMutation()) return;
    await _controller.markAsPaid(transaction);
    _sync.markLocalChange();
  }

  Future<void> _addAccount(FinanceAccount account) async {
    if (!_allowMutation()) return;
    await _controller.addAccount(account);
    _sync.markLocalChange();
  }

  Future<void> _updateAccount(FinanceAccount account) async {
    if (!_allowMutation()) return;
    await _controller.updateAccount(account);
    _sync.markLocalChange();
  }

  Future<FinanceAccount?> _openAccountDraft(AccountDraft draft) async {
    if (!_allowMutation()) return null;
    final account = _useClassicUi
        ? await showLedgerAccountDialog(context, initialDraft: draft)
        : await showAccountEditor(context, initialDraft: draft);
    if (!mounted || account == null || !_allowMutation()) return null;
    try {
      await _addAccount(account);
      return account;
    } catch (_) {
      if (mounted) {
        _showFinanceError('Não foi possível salvar a conta. Tente novamente.');
      }
      return null;
    }
  }

  Future<void> _saveBudget(FinanceBudget budget) async {
    if (!_allowMutation()) return;
    await _controller.saveBudget(budget);
    _sync.markLocalChange();
  }

  Future<void> _deleteBudget(FinanceBudget budget) async {
    if (!_allowMutation()) return;
    await _controller.deleteBudget(budget);
    _sync.markLocalChange();
  }

  Future<void> _factoryReset() async {
    await widget.dependencies.factoryResetService.execute(_sync);
    widget.onFactoryReset();
  }

  void _toggleTheme() {
    if (!_allowMutation()) return;
    widget.onTheme();
    _sync.markLocalChange();
  }

  bool _allowMutation() {
    if (_sync.status != SyncStatus.resetting) return true;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Aguarde o reset do aplicativo terminar.'),
        behavior: SnackBarBehavior.floating,
      ),
    );
    return false;
  }
}
