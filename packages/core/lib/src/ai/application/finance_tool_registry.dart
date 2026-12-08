import 'dart:convert';

import '../../finance/application/account_draft.dart';
import '../../finance/application/account_reference_resolver.dart';
import '../../finance/application/finance_controller.dart';
import '../../finance/application/finance_intent_guards.dart';
import '../../finance/application/financial_planning_service.dart';
import '../../finance/application/transaction_builder.dart';
import '../../finance/domain/models.dart';
import '../domain/ai_chart.dart';
import '../domain/ai_conversation_context.dart';
import '../domain/ai_provider.dart';
import 'finance_chart_snapshot_builder.dart';
import 'finance_tool_definitions.dart';

part 'finance_tool_drafts.dart';
part 'finance_tool_queries.dart';

class ToolExecution {
  const ToolExecution(this.output, {this.draft, this.accountDraft, this.chart});
  final String output;
  final TransactionDraft? draft;
  final AccountDraft? accountDraft;
  final AIChartSnapshot? chart;
}

class ToolInputException implements Exception {
  const ToolInputException(this.code, this.message, [this.details = const {}]);

  final String code;
  final String message;
  final Map<String, dynamic> details;

  Map<String, dynamic> toJson() => {
    'code': code,
    'message': message,
    if (details.isNotEmpty) 'details': details,
  };

  @override
  String toString() => message;
}

class FinanceToolRegistry {
  FinanceToolRegistry(this._finance, {DateTime Function()? clock})
    : _clock = clock ?? DateTime.now,
      _chartBuilder = FinanceChartSnapshotBuilder(clock: clock);

  final FinanceController _finance;
  final DateTime Function() _clock;
  final FinanceChartSnapshotBuilder _chartBuilder;
  static const _accountResolver = AccountReferenceResolver();
  static const _transactionBuilder = TransactionBuilder();
  static const _planning = FinancialPlanningService();

  List<AIToolDefinition> get definitions => financeToolDefinitions;

  /// Refreshes the in-memory snapshot immediately before an assistant request.
  /// This matters after a Drive merge or a write from another application flow.
  Future<void> refresh() => _finance.reload();

  String describe(String name, Map<String, dynamic> args) {
    if (name == 'prepare_transaction') {
      return 'Preparando o rascunho do lançamento';
    }
    if (name == 'prepare_account') {
      return 'Preparando o cadastro da conta ou cartão';
    }
    if (name != 'query_finances') return 'Consultando dados locais';
    if (args['visualize'] == true) {
      return switch (args['operation']) {
        'compare_months' => 'Preparando o gráfico de entradas e saídas',
        'cash_flow' => 'Preparando o gráfico de evolução do caixa',
        'category_spending' => 'Preparando o gráfico de categorias',
        'budget_status' => 'Preparando o gráfico dos orçamentos',
        'invoices' => 'Preparando o gráfico das faturas',
        _ => 'Preparando a visualização local',
      };
    }
    return switch (args['operation']) {
      'accounts' => 'Buscando contas e cartões',
      'balance' => 'Atualizando os saldos das contas',
      'transactions' => 'Buscando transações',
      'month_summary' => 'Calculando o resumo do mês',
      'category_spending' => 'Somando gastos por categoria',
      'budget_status' => 'Verificando os orçamentos',
      'savings_plan' => 'Calculando o limite de gastos para a meta',
      'compare_months' => 'Comparando os meses registrados',
      'cash_flow' => 'Calculando a evolução acumulada do caixa',
      'invoices' => 'Verificando faturas e pagamentos',
      _ => 'Consultando dados locais',
    };
  }

  String modelContext(DateTime now) => jsonEncode({
    'current_date': _dateString(now),
    'currency': 'BRL',
    'accounts': [
      for (final account in _finance.accounts.where((a) => !a.archived).take(8))
        {'name': _short(account.name), 'kind': account.kind},
    ],
    'more_accounts': _finance.accounts.where((a) => !a.archived).length > 8,
  });

  String modelConversationContext(AIConversationContext context) {
    if (context.isEmpty) return '{}';

    Map<String, dynamic> transaction(AITransactionMemory memory) {
      final account = _activeAccount(memory.accountId);
      final target = memory.targetAccountId == null
          ? null
          : _activeAccount(memory.targetAccountId!);
      return {
        'name': _short(memory.name),
        'amount_cents': memory.amountCents,
        'category': memory.category,
        'type': memory.type,
        'purchase_date': _dateString(memory.purchaseDate),
        'state': memory.confirmed ? 'confirmed' : 'prepared',
        'account_ref': account?.name,
        'account_kind': account?.kind,
        'available': account != null,
        if (target != null) 'target_account_ref': target.name,
      };
    }

    Map<String, dynamic> account(AIAccountMemory memory) {
      final current = memory.accountId == null
          ? null
          : _activeAccount(memory.accountId!);
      return {
        'name': current?.name ?? _short(memory.name),
        'kind': current?.kind ?? memory.kind,
        'state': memory.confirmed ? 'confirmed' : 'prepared',
        'available': memory.confirmed ? current != null : true,
      };
    }

    return jsonEncode({
      if (context.recentTransactions.isNotEmpty) ...{
        'last_transaction': transaction(context.recentTransactions.first),
        'recent_transactions': context.recentTransactions
            .skip(1)
            .map(transaction)
            .toList(),
      },
      if (context.recentAccounts.isNotEmpty) ...{
        'last_account_created': account(context.recentAccounts.first),
        'recent_accounts_created': context.recentAccounts
            .skip(1)
            .map(account)
            .toList(),
      },
    });
  }

  FinanceAccount? _activeAccount(String id) => _finance.accounts
      .where((account) => account.id == id && !account.archived)
      .firstOrNull;

  Future<ToolExecution> execute(String name, Map<String, dynamic> args) async {
    return switch (name) {
      'query_finances' => _queryFinances(args),
      'list_accounts' => ToolExecution(jsonEncode(_accountsPayload(args))),
      'get_balance' => _getBalance(args),
      'get_transactions' => _getTransactions(args),
      'get_month_summary' => _getMonthSummary(args),
      'get_category_spending' => _getCategorySpending(args),
      'get_budget_status' => _getBudgetStatus(args),
      'prepare_transaction' => _prepareTransaction(args),
      'prepare_account' => _prepareAccount(args),
      _ => throw const FormatException('Tool não permitida.'),
    };
  }

  ToolExecution _queryFinances(Map<String, dynamic> args) {
    final operation = args['operation'];
    if (args.containsKey('visualize') && args['visualize'] is! bool) {
      throw const ToolInputException(
        'invalid_argument',
        'visualize precisa ser verdadeiro ou falso.',
      );
    }
    final visualize = args['visualize'] == true;
    final allowed = switch (operation) {
      'accounts' => {'search', 'offset', 'limit'},
      'balance' => {'account_ref', 'offset', 'limit'},
      'transactions' => {
        'account_ref',
        'search',
        'category',
        'type',
        'status',
        'from',
        'to',
        'month',
        'offset',
        'limit',
      },
      'month_summary' => {'month'},
      'category_spending' => {'month', 'account_ref'},
      'budget_status' => {'month', 'offset', 'limit'},
      'savings_plan' => {
        'month',
        'savings_target_cents',
        'monthly_income_cents',
      },
      'compare_months' || 'cash_flow' => {'month', 'months', 'account_ref'},
      'invoices' => {'month', 'months', 'account_ref', 'offset', 'limit'},
      _ => throw const ToolInputException(
        'invalid_operation',
        'Consulta não permitida.',
      ),
    };
    if (args.keys.any(
      (key) =>
          key != 'operation' && key != 'visualize' && !allowed.contains(key),
    )) {
      throw ToolInputException(
        'unsupported_filter',
        'Filtro não suportado nesta consulta.',
        {'allowed': allowed.toList()},
      );
    }
    const chartOperations = {
      'compare_months',
      'cash_flow',
      'category_spending',
      'budget_status',
      'invoices',
    };
    if (visualize && !chartOperations.contains(operation)) {
      throw const ToolInputException(
        'unsupported_visualization',
        'Esta consulta não possui um gráfico compatível.',
      );
    }
    for (final key in [
      'account_ref',
      'search',
      'category',
      'type',
      'status',
      'from',
      'to',
      'month',
    ]) {
      if (args.containsKey(key) &&
          (args[key] is! String || (args[key] as String).length > 160)) {
        throw ToolInputException('invalid_argument', 'Texto inválido.', {
          'field': key,
        });
      }
    }
    final month = args['month'] == null
        ? monthStart(_clock())
        : _month(args['month']);
    final execution = switch (operation) {
      'accounts' => ToolExecution(jsonEncode(_accountsPayload(args))),
      'balance' => _getBalance(args),
      'transactions' => _getTransactions(args),
      'month_summary' => _getMonthSummary({
        'month': FinancialPlanningService.monthKey(month),
      }),
      'category_spending' => _getCategorySpending({
        ...args,
        'month': FinancialPlanningService.monthKey(month),
      }),
      'budget_status' => _getBudgetStatus({
        ...args,
        'month': FinancialPlanningService.monthKey(month),
      }),
      'savings_plan' => ToolExecution(
        jsonEncode({
          'as_of': _dateTimeString(_clock()),
          ...FinanceToolRegistry._planning.savingsPlan(
            transactions: _finance.transactionsForMonth(month),
            month: month,
            today: _clock(),
            savingsTargetCents: _integer(
              args,
              'savings_target_cents',
              min: 0,
              max: 100000000000,
            ),
            monthlyIncomeCents: args.containsKey('monthly_income_cents')
                ? _integer(
                    args,
                    'monthly_income_cents',
                    min: 0,
                    max: 100000000000,
                  )
                : null,
          ),
        }),
      ),
      'compare_months' => _compareMonths(args, month),
      'cash_flow' => _cashFlow(args, month),
      'invoices' => _getInvoices(args, month),
      _ => throw const ToolInputException(
        'invalid_operation',
        'Consulta não permitida.',
      ),
    };
    if (!visualize) return execution;
    final decoded = jsonDecode(execution.output);
    if (decoded is! Map) return execution;
    return ToolExecution(
      execution.output,
      chart: _chartBuilder.build(
        operation.toString(),
        Map<String, dynamic>.from(decoded),
      ),
    );
  }
}
