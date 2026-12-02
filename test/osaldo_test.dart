import 'package:flutter_test/flutter_test.dart';
import 'package:osaldo/src/core/database/local_database.dart';
import 'package:osaldo/src/core/security/secret_store.dart';
import 'package:osaldo/src/features/ai/application/voice_command_orchestrator.dart';
import 'package:osaldo/src/features/ai/data/ai_settings_repository.dart';
import 'package:osaldo/src/features/ai/data/openrouter_ai_client.dart';
import 'package:osaldo/src/features/ai/domain/ai_models.dart';
import 'package:osaldo/src/features/finance/data/finance_repository.dart';
import 'package:osaldo/src/features/finance/domain/finance_models.dart';
import 'package:osaldo/src/features/sync/security/sync_cipher.dart';
import 'package:sqflite/sqflite.dart';

void main() {
  group('O Saldo — Domínio Financeiro Local-First', () {
    late LocalDatabase localDb;
    late FinanceRepository repo;

    setUp(() async {
      localDb = await LocalDatabase.open(customPath: inMemoryDatabasePath);
      repo = FinanceRepository(localDb);
    });

    tearDown(() async {
      await localDb.close();
    });

    test('cria contas e cartões, atualiza saldos/limites e reverte ao excluir', () async {
      final acc = await repo.createAccount(
        name: 'Carteira',
        kind: AccountKind.cash,
        initialBalanceCents: 100000, // R$ 1.000,00
      );

      final txAcc = await repo.createTransaction(
        targetType: TransactionTargetType.account,
        targetId: acc.id,
        date: '2026-12-02',
        description: 'Almoço',
        amountCents: 4850,
        direction: TransactionDirection.expense,
        category: 'Alimentação',
      );

      final updatedAcc = await repo.getAccountById(acc.id);
      expect(updatedAcc?.balanceCents, 95150);

      await repo.deleteTransaction(txAcc.id);
      final revertedAcc = await repo.getAccountById(acc.id);
      expect(revertedAcc?.balanceCents, 100000);

      final card = await repo.createCard(
        name: 'Nubank',
        brand: CardBrand.mastercard,
        creditLimitCents: 500000,
      );

      await repo.createTransaction(
        targetType: TransactionTargetType.card,
        targetId: card.id,
        date: '2026-12-02',
        description: 'Supermercado',
        amountCents: 35000,
        direction: TransactionDirection.expense,
        category: 'Alimentação',
      );

      final updatedCard = await repo.getCardById(card.id);
      expect(updatedCard?.currentBalanceCents, 35000);
      expect(updatedCard?.availableLimitCents, 465000);
    });

    test('executa e desfaz múltiplas ações interpretadas pela IA de voz', () async {
      final acc = await repo.createAccount(
        name: 'Conta Itaú',
        kind: AccountKind.checking,
        initialBalanceCents: 200000,
      );
      final card = await repo.createCard(
        name: 'Cartão Nubank',
        brand: CardBrand.mastercard,
        creditLimitCents: 400000,
      );

      const modelJson = '''
      ```json
      {
        "transcript": "Gastei 55 reais no jantar no cartão Nubank e recebi 300 reais de pix no Itaú",
        "summary": "Registrei 1 compra no cartão Nubank e 1 entrada na Conta Itaú.",
        "actions": [
          {
            "type": "CREATE_TRANSACTION",
            "targetType": "CARD",
            "targetName": "Nubank",
            "date": "2026-12-02",
            "description": "Jantar",
            "amount": 55.0,
            "direction": "EXPENSE",
            "category": "Alimentação",
            "paymentMethod": "Crédito à vista"
          },
          {
            "type": "CREATE_TRANSACTION",
            "targetType": "ACCOUNT",
            "targetName": "Itaú",
            "date": "2026-12-02",
            "description": "PIX recebido",
            "amount": 300.0,
            "direction": "INCOME",
            "category": "Renda",
            "paymentMethod": "PIX"
          }
        ]
      }
      ```
      ''';

      final parsed = OpenRouterAiClient.parseModelJsonResponse(modelJson);
      expect(parsed.plannedActions.length, 2);
      expect(parsed.plannedActions.first.type, AiActionType.createTransaction);

      final orchestrator = VoiceCommandOrchestrator(
        financeRepository: repo,
        settingsRepository: AiSettingsRepository(secretStore: InMemorySecretStore()),
        aiClient: OpenRouterAiClient(),
      );

      final executed = await orchestrator.executePlannedResult(parsed);
      expect(executed.wasExecuted, isTrue);
      expect(executed.executedRecords.length, 2);

      expect((await repo.getCardById(card.id))?.currentBalanceCents, 5500);
      expect((await repo.getAccountById(acc.id))?.balanceCents, 230000);

      // Desfaz a primeira ação (compra no cartão)
      await orchestrator.undoExecutedAction(executed.executedRecords.first);
      expect((await repo.getCardById(card.id))?.currentBalanceCents, 0);
    });

    test('criptografa e descriptografa snapshot do Drive com AES-256-GCM e faz merge LWW',
        () async {
      final cipher = SyncCipher();
      final acc = await repo.createAccount(
        name: 'Reserva',
        kind: AccountKind.savings,
        initialBalanceCents: 150000,
      );

      final snapshot = await repo.exportSnapshot();
      final encrypted = await cipher.encryptJson(
        snapshot.toJson(),
        passphrase: 'senha-super-segura',
      );

      // Senha errada deve falhar
      await expectLater(
        () => cipher.decryptJson(encrypted, passphrase: 'senha-errada-123'),
        throwsA(isA<SyncCipherException>()),
      );

      // Senha correta restaura em outro banco vazio
      final decrypted = await cipher.decryptJson(encrypted, passphrase: 'senha-super-segura');
      final restoredSnapshot = FinanceSnapshot.fromJson(decrypted);

      final secondDb = await LocalDatabase.open(customPath: inMemoryDatabasePath);
      try {
        final secondRepo = FinanceRepository(secondDb);
        final report = await secondRepo.mergeSnapshot(restoredSnapshot);
        expect(report.accountsMerged, 1);

        final mergedAcc = await secondRepo.getAccountById(acc.id);
        expect(mergedAcc?.name, 'Reserva');
        expect(mergedAcc?.balanceCents, 150000);
      } finally {
        await secondDb.close();
      }
    });
  });
}
