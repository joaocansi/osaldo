import 'package:uuid/uuid.dart';

import '../../utils/core_notifier.dart';
import '../domain/models.dart';
import '../domain/repositories/finance_repository.dart';
import 'financial_planning_service.dart';
import 'recurrence_service.dart';
import 'transaction_builder.dart';

part 'finance_controller_invoices.dart';
part 'finance_controller_recurrences.dart';

/// Central state holder for Saldo's personal finance domain (100% pure Dart).
///
/// Coordinates accounts, credit cards, transactions, recurrence rules, monthly
/// budgets, invoice payment validation, and cash-flow projections. Specialized
/// invoice and recurrence operations live in the companion part files:
/// - `finance_controller_invoices.dart`
/// - `finance_controller_recurrences.dart`
class FinanceController extends CoreNotifier {
  FinanceController(this._repository, {DateTime Function()? clock, Uuid? uuid})
    : _clock = clock ?? DateTime.now,
      _uuid = uuid ?? const Uuid() {
    _selectedMonth = monthStart(_clock());
  }

  final FinanceRepository _repository;
  final DateTime Function() _clock;
  final Uuid _uuid;
  static const _recurrenceService = RecurrenceService();

  List<FinanceTransaction> _transactions = [];
  List<FinanceRecurrence> _recurrences = [];
  List<FinanceAccount> _accounts = [];
  List<FinanceBudget> _budgets = [];
  Map<String, DateTime> _invoiceTrackingStarts = {};
  bool _isLoading = true;
  late DateTime _selectedMonth;

  List<FinanceTransaction> get transactions =>
      List.unmodifiable(_transactionsWithProjections());
  List<FinanceRecurrence> get recurrences => List.unmodifiable(_recurrences);
  List<FinanceAccount> get accounts => List.unmodifiable(_accounts);
  List<FinanceBudget> get budgets => List.unmodifiable(_budgets);
  bool get isLoading => _isLoading;
  DateTime get selectedMonth => _selectedMonth;

  Future<void> initialize() async {
    await reload();
    _isLoading = false;
    notifyListeners();
  }

  Future<void> reload() async {
    final loadedAccounts = await _repository.readAccounts();
    var loadedTransactions = await _repository.readTransactions();
    final loadedBudgets = await _repository.readBudgets();
    final trackingStarts = await _repository.readCardInvoiceTrackingStarts();
    final recurrenceRepository = _recurrenceRepository;
    var loadedRecurrences = recurrenceRepository == null
        ? <FinanceRecurrence>[]
        : await recurrenceRepository.readRecurrences();

    final accountIdsByLegacyName = {
      for (final account in loadedAccounts) account.name: account.id,
    };
    loadedTransactions = loadedTransactions.map((transaction) {
      final accountId =
          accountIdsByLegacyName[transaction.accountId] ??
          transaction.accountId;
      return accountId == transaction.accountId
          ? transaction
          : transaction.copyWith(accountId: accountId);
    }).toList();

    final defaultTrackingStart = monthStart(_clock());
    for (final card in loadedAccounts.where((account) => account.isCard)) {
      if (trackingStarts.containsKey(card.id)) continue;
      trackingStarts[card.id] = defaultTrackingStart;
      await _repository.saveCardInvoiceTrackingStart(
        card.id,
        defaultTrackingStart,
      );
    }

    if (recurrenceRepository != null) {
      final migration = _migrateLegacyRecurrences(
        loadedTransactions,
        loadedRecurrences,
      );
      loadedTransactions = migration.transactions;
      loadedRecurrences = migration.recurrences;
      if (migration.changed) {
        await recurrenceRepository.saveRecurrences(loadedRecurrences);
        await _repository.saveTransactions(loadedTransactions);
      }
      final materialized = _materializeDueOccurrences(
        loadedRecurrences,
        loadedTransactions,
      );
      if (materialized.length != loadedTransactions.length) {
        loadedTransactions = materialized;
        await _repository.saveTransactions(loadedTransactions);
      }
    }

    _accounts = loadedAccounts;
    _transactions = loadedTransactions;
    _recurrences = loadedRecurrences;
    _budgets = loadedBudgets;
    _invoiceTrackingStarts = trackingStarts;
    notifyListeners();
  }

  void selectMonth(DateTime month) {
    _selectedMonth = monthStart(month);
    notifyListeners();
  }

  Future<void> saveTransaction({
    required List<FinanceTransaction> items,
    TransactionDraft? draft,
    FinanceTransaction? editing,
    bool applyToFuture = false,
  }) async {
    if (items.isEmpty) return;
    if (editing == null &&
        draft?.mode == 'recurring' &&
        _recurrenceRepository != null) {
      await _createRecurrence(items.first);
      return;
    }
    if (editing?.isRecurring == true && _recurrenceRepository != null) {
      await _saveRecurringTransaction(
        items.first,
        editing: editing!,
        applyToFuture: applyToFuture,
      );
      return;
    }
    var next = List<FinanceTransaction>.of(_transactions);
    if (editing == null) {
      next.addAll(items);
    } else if (applyToFuture &&
        (editing.seriesId != null || editing.installmentGroupId != null)) {
      final groupId = editing.seriesId ?? editing.installmentGroupId;
      final template = items.first;
      next = next.map((transaction) {
        final sameGroup =
            (transaction.seriesId ?? transaction.installmentGroupId) == groupId;
        if (!sameGroup || transaction.dueDate.isBefore(editing.dueDate)) {
          return transaction;
        }
        return transaction.copyWith(
          name: template.name,
          category: template.category,
          amount: template.amount,
          type: template.type,
          accountId: template.accountId,
          targetAccountId: template.targetAccountId,
          clearTargetAccountId: template.targetAccountId == null,
          status: template.status,
          notes: template.notes,
        );
      }).toList();
    } else {
      next = next
          .map(
            (transaction) =>
                transaction.id == editing.id ? items.first : transaction,
          )
          .toList();
    }
    _assertNoInvoiceOverpayment(next);
    next.sort((a, b) => b.dueDate.compareTo(a.dueDate));
    _transactions = next;
    notifyListeners();
    await _repository.saveTransactions(_transactions);
  }

  Future<void> deleteTransaction(
    FinanceTransaction transaction, {
    bool futureGroup = false,
  }) async {
    if (transaction.isRecurring && _recurrenceRepository != null) {
      await _deleteRecurringTransaction(transaction, futureGroup: futureGroup);
      return;
    }
    final next = List<FinanceTransaction>.of(_transactions);
    if (futureGroup &&
        (transaction.seriesId != null ||
            transaction.installmentGroupId != null)) {
      final groupId = transaction.seriesId ?? transaction.installmentGroupId;
      next.removeWhere(
        (item) =>
            (item.seriesId ?? item.installmentGroupId) == groupId &&
            !item.dueDate.isBefore(transaction.dueDate),
      );
    } else {
      next.removeWhere((item) => item.id == transaction.id);
    }
    _assertNoInvoiceOverpayment(next);
    _transactions = next;
    notifyListeners();
    await _repository.saveTransactions(_transactions);
  }

  Future<void> markAsPaid(FinanceTransaction transaction) async {
    if (transaction.isProjection) {
      _transactions.add(transaction.copyWith(status: 'paid', projected: false));
      _transactions.sort((a, b) => b.dueDate.compareTo(a.dueDate));
      notifyListeners();
      await _repository.saveTransactions(_transactions);
      return;
    }
    _transactions = _transactions
        .map(
          (item) =>
              item.id == transaction.id ? item.copyWith(status: 'paid') : item,
        )
        .toList();
    notifyListeners();
    await _repository.saveTransactions(_transactions);
  }

  Future<void> addAccount(FinanceAccount account) async {
    _accounts.add(account);
    if (account.isCard) {
      final trackingStart = monthStart(_clock());
      _invoiceTrackingStarts[account.id] = trackingStart;
      await _repository.saveCardInvoiceTrackingStart(account.id, trackingStart);
    }
    notifyListeners();
    await _repository.saveAccounts(_accounts);
  }

  Future<void> updateAccount(FinanceAccount account) async {
    final index = _accounts.indexWhere((item) => item.id == account.id);
    if (index == -1) {
      await addAccount(account);
      return;
    }
    _accounts[index] = account;
    if (account.isCard && !_invoiceTrackingStarts.containsKey(account.id)) {
      final trackingStart = monthStart(_clock());
      _invoiceTrackingStarts[account.id] = trackingStart;
      await _repository.saveCardInvoiceTrackingStart(account.id, trackingStart);
    }
    notifyListeners();
    await _repository.saveAccounts(_accounts);
  }

  List<FinanceTransaction> transactionsLinkedTo(FinanceAccount account) =>
      transactions
          .where(
            (transaction) =>
                transaction.accountId == account.id ||
                transaction.targetAccountId == account.id,
          )
          .toList(growable: false);

  Future<bool> deleteAccount(
    FinanceAccount account, {
    bool deleteLinkedTransactions = false,
  }) async {
    final hasTransactions =
        _transactions.any(
          (transaction) =>
              transaction.accountId == account.id ||
              transaction.targetAccountId == account.id,
        ) ||
        _recurrences.any(
          (rule) =>
              rule.template.accountId == account.id ||
              rule.template.targetAccountId == account.id,
        );
    if (hasTransactions && !deleteLinkedTransactions) return false;

    if (deleteLinkedTransactions) {
      _transactions.removeWhere(
        (transaction) =>
            transaction.accountId == account.id ||
            transaction.targetAccountId == account.id,
      );
      await _repository.saveTransactions(_transactions);
      _recurrences.removeWhere(
        (rule) =>
            rule.template.accountId == account.id ||
            rule.template.targetAccountId == account.id,
      );
      await _recurrenceRepository?.saveRecurrences(_recurrences);
    }
    _accounts.removeWhere((item) => item.id == account.id);
    _invoiceTrackingStarts.remove(account.id);
    notifyListeners();
    await _repository.saveAccounts(_accounts);
    return true;
  }

  Future<void> saveBudget(FinanceBudget budget) async {
    _budgets.removeWhere((item) => item.category == budget.category);
    _budgets.add(budget);
    notifyListeners();
    await _repository.saveBudgets(_budgets);
  }

  Future<void> deleteBudget(FinanceBudget budget) async {
    _budgets.removeWhere((item) => item.id == budget.id);
    notifyListeners();
    await _repository.saveBudgets(_budgets);
  }

  RecurrenceRepository? get _recurrenceRepository {
    final repository = _repository;
    return repository is RecurrenceRepository
        ? repository as RecurrenceRepository
        : null;
  }

  static int _toCents(double value) => (value * 100).round();
  static DateTime _dateOnly(DateTime value) =>
      DateTime(value.year, value.month, value.day);
  static String _monthKey(DateTime value) =>
      '${value.year.toString().padLeft(4, '0')}-'
      '${value.month.toString().padLeft(2, '0')}';
  static bool _isMonthBefore(DateTime value, DateTime other) =>
      value.year < other.year ||
      (value.year == other.year && value.month < other.month);
}
