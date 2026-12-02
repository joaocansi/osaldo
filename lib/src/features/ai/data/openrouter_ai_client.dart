import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;

import '../../../core/format/formatters.dart';
import '../../finance/domain/finance_models.dart';
import '../domain/ai_models.dart';

class AiClientException implements Exception {
  AiClientException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

class OpenRouterAiClient {
  OpenRouterAiClient({http.Client? httpClient})
      : _http = httpClient ?? http.Client();

  final http.Client _http;

  Map<String, String> _buildHeaders(String apiKey) => <String, String>{
        'Authorization': 'Bearer $apiKey',
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://github.com/joaocansi/osaldo',
        'X-Title': 'O Saldo',
      };

  Future<String> testConnection({
    required String baseUrl,
    required String model,
    required String apiKey,
  }) async {
    final uri = Uri.parse('${baseUrl.replaceAll(RegExp(r'/+$'), '')}/chat/completions');
    final response = await _http.post(
      uri,
      headers: _buildHeaders(apiKey),
      body: jsonEncode(<String, Object?>{
        'model': model,
        'max_tokens': 24,
        'messages': <Map<String, Object?>>[
          <String, Object?>{
            'role': 'user',
            'content': 'Responda apenas: OK',
          },
        ],
      }),
    );

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw AiClientException(
        _extractErrorMessage(response),
        statusCode: response.statusCode,
      );
    }

    return 'Conexão validada com sucesso usando $model.';
  }

  Future<AiCommandResult> interpretCommand({
    required AiConfig config,
    required String apiKey,
    required List<Account> accounts,
    required List<CreditCard> cards,
    Uint8List? audioBytes,
    String audioFormat = 'wav',
    String? textInput,
    DateTime? now,
  }) async {
    if (audioBytes == null && (textInput == null || textInput.trim().isEmpty)) {
      throw AiClientException('Envie um áudio ou digite um comando para a IA.');
    }

    final currentDate = todayIsoDate(now);
    final systemPrompt = _buildSystemPrompt(
      currentDate: currentDate,
      accounts: accounts,
      cards: cards,
    );

    final Object userContent;
    if (audioBytes != null) {
      final base64Audio = base64Encode(audioBytes);
      userContent = <Map<String, Object?>>[
        <String, Object?>{
          'type': 'text',
          'text':
              'Transcreva o áudio do usuário em português e retorne SOMENTE o JSON estruturado com as ações financeiras correspondentes.',
        },
        <String, Object?>{
          'type': 'input_audio',
          'input_audio': <String, Object?>{
            'data': base64Audio,
            'format': audioFormat,
          },
        },
      ];
    } else {
      userContent = textInput!.trim();
    }

    final uri = Uri.parse(
      '${config.baseUrl.replaceAll(RegExp(r'/+$'), '')}/chat/completions',
    );

    final body = <String, Object?>{
      'model': config.model,
      'temperature': 0.1,
      'response_format': <String, Object?>{'type': 'json_object'},
      'messages': <Map<String, Object?>>[
        <String, Object?>{'role': 'system', 'content': systemPrompt},
        <String, Object?>{'role': 'user', 'content': userContent},
      ],
    };

    final response = await _http.post(
      uri,
      headers: _buildHeaders(apiKey),
      body: jsonEncode(body),
    );

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw AiClientException(
        _extractErrorMessage(response),
        statusCode: response.statusCode,
      );
    }

    final decoded = jsonDecode(utf8.decode(response.bodyBytes)) as Map<String, dynamic>;
    final choices = decoded['choices'] as List<dynamic>?;
    if (choices == null || choices.isEmpty) {
      throw AiClientException('O modelo não retornou nenhuma resposta.');
    }

    final message = choices.first['message'] as Map<String, dynamic>?;
    final rawContent = _extractMessageText(message?['content']);
    if (rawContent.trim().isEmpty) {
      throw AiClientException('A resposta do modelo veio vazia.');
    }

    return parseModelJsonResponse(rawContent, fallbackTranscript: textInput ?? '');
  }

  String _extractMessageText(dynamic content) {
    if (content is String) return content;
    if (content is List) {
      return content
          .whereType<Map>()
          .map((part) => part['text']?.toString() ?? '')
          .join('\n');
    }
    return '';
  }

  String _extractErrorMessage(http.Response response) {
    try {
      final decoded = jsonDecode(utf8.decode(response.bodyBytes)) as Map<String, dynamic>;
      final err = decoded['error'];
      if (err is Map && err['message'] != null) {
        return 'Erro da IA (${response.statusCode}): ${err['message']}';
      }
      if (decoded['message'] != null) {
        return 'Erro da IA (${response.statusCode}): ${decoded['message']}';
      }
    } catch (_) {}
    return 'Falha ao chamar o provedor de IA (HTTP ${response.statusCode}).';
  }

  String _buildSystemPrompt({
    required String currentDate,
    required List<Account> accounts,
    required List<CreditCard> cards,
  }) {
    final accountsDesc = accounts.isEmpty
        ? 'Nenhuma conta cadastrada.'
        : accounts
            .map((a) =>
                '- id: "${a.id}", nome: "${a.name}", banco: "${a.institutionName}", tipo: "${a.kind.code}", saldo: ${formatCents(a.balanceCents)}')
            .join('\n');

    final cardsDesc = cards.isEmpty
        ? 'Nenhum cartão de crédito cadastrado.'
        : cards
            .map((c) =>
                '- id: "${c.id}", nome: "${c.name}", emissor: "${c.institutionName}", bandeira: "${c.brand.code}", limite: ${formatCents(c.creditLimitCents)}')
            .join('\n');

    return '''
Você é o assistente financeiro inteligente do aplicativo "O Saldo".
Sua tarefa é entender comandos de voz ou texto em português do Brasil e convertê-los em ações estruturadas JSON.

Data de hoje: $currentDate
Categorias válidas: ${commonCategories.join(', ')}

Contas disponíveis do usuário:
$accountsDesc

Cartões de crédito disponíveis do usuário:
$cardsDesc

REGRAS ESTRITAS:
1. Retorne SOMENTE um JSON válido (sem markdown, sem comentários).
2. Sempre preencha "transcript" (o que o usuário disse) e "summary" (resumo curto em português).
3. Use "actions" como lista de ações. Você pode retornar múltiplas ações se o usuário mencionar mais de um gasto/receita no mesmo áudio.
4. Para datas relativas ("ontem", "anteontem", "hoje"), calcule a data exata YYYY-MM-DD com base em $currentDate.
5. Para "CREATE_TRANSACTION":
   - Escolha "targetType": "CARD" quando o usuário mencionar "cartão", "crédito" ou o nome de um dos cartões listados. Caso contrário use "ACCOUNT".
   - Escolha o "targetId" exato da conta ou cartão correspondente. Se o usuário não especificar qual conta/cartão e existir apenas 1 conta (ou 1 cartão quando disser "no cartão"), use essa automaticamente.
   - Se o usuário mencionar um gasto/receita mas NÃO existir nenhuma conta/cartão compatível ou faltar o valor, use a ação "CLARIFY".
   - "amount" deve ser um número positivo em reais (ex: 48.50).
   - "direction": "EXPENSE" para gastos/pagamentos/compras ou "INCOME" para receitas/salário/pix recebido/estorno.
6. Para "CREATE_ACCOUNT": use "kind" entre CHECKING, SAVINGS, CASH, INVESTMENT, OTHER e "initialBalance" em reais (padrão 0).
7. Para "CREATE_CARD": use "brand" entre MASTERCARD, VISA, ELO, AMEX, HIPERCARD, OTHER, "creditLimit" em reais, "closingDay" (1-31) e "dueDay" (1-31).

FORMATO EXATO DO JSON:
{
  "transcript": "texto transcrito do que o usuário falou",
  "summary": "Resumo claro do que será feito",
  "actions": [
    {
      "type": "CREATE_TRANSACTION",
      "targetType": "ACCOUNT | CARD",
      "targetId": "uuid-da-conta-ou-cartao-ou-null",
      "targetName": "nome mencionado pelo usuário",
      "date": "YYYY-MM-DD",
      "description": "Descrição clara",
      "amount": 48.5,
      "direction": "EXPENSE | INCOME",
      "category": "Alimentação",
      "paymentMethod": "PIX | Débito | Crédito à vista | Dinheiro",
      "installmentNumber": null,
      "totalInstallments": null,
      "notes": null
    },
    {
      "type": "CREATE_ACCOUNT",
      "name": "Nome da conta",
      "institutionName": "Banco ou origem",
      "kind": "CHECKING",
      "initialBalance": 1000.0
    },
    {
      "type": "CREATE_CARD",
      "name": "Nome do cartão",
      "institutionName": "Banco emissor",
      "brand": "MASTERCARD",
      "lastFourDigits": "1234",
      "creditLimit": 5000.0,
      "closingDay": 20,
      "dueDay": 5
    },
    {
      "type": "CLARIFY",
      "question": "Pergunta clara em português quando faltar dado essencial"
    }
  ]
}
''';
  }

  /// Parser puro e testável do JSON retornado pelo LLM.
  static AiCommandResult parseModelJsonResponse(
    String rawText, {
    String fallbackTranscript = '',
  }) {
    String cleaned = rawText.trim();
    final fenceMatch = RegExp(r'```(?:json)?\s*([\s\S]*?)```').firstMatch(cleaned);
    if (fenceMatch != null) {
      cleaned = fenceMatch.group(1)!.trim();
    } else {
      final firstBrace = cleaned.indexOf('{');
      final lastBrace = cleaned.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        cleaned = cleaned.substring(firstBrace, lastBrace + 1);
      }
    }

    final Map<String, dynamic> map;
    try {
      map = jsonDecode(cleaned) as Map<String, dynamic>;
    } catch (_) {
      throw AiClientException(
        'A IA respondeu em um formato inesperado. Tente falar novamente ou trocar o modelo.',
      );
    }

    final transcript = (map['transcript'] as String?)?.trim().isNotEmpty == true
        ? (map['transcript'] as String).trim()
        : fallbackTranscript;
    final summary = (map['summary'] as String?)?.trim().isNotEmpty == true
        ? (map['summary'] as String).trim()
        : 'Comando interpretado pela IA.';

    final rawActions = (map['actions'] as List<dynamic>? ?? <dynamic>[]);
    final actions = <AiPlannedAction>[];

    for (final item in rawActions) {
      if (item is! Map) continue;
      final a = Map<String, dynamic>.from(item);
      final typeStr = (a['type'] as String? ?? '').toUpperCase();

      switch (typeStr) {
        case 'CREATE_TRANSACTION':
          final amountNum = (a['amount'] as num?)?.toDouble();
          final amountCents = amountNum != null ? (amountNum.abs() * 100).round() : 0;
          final direction = TransactionDirection.fromCode(a['direction'] as String?);
          final targetType = TransactionTargetType.fromCode(a['targetType'] as String?);
          final desc = (a['description'] as String?)?.trim() ?? 'Lançamento por voz';
          if (amountCents <= 0) {
            actions.add(
              AiPlannedAction(
                type: AiActionType.clarify,
                title: 'Valor não identificado',
                clarificationQuestion:
                    'Não consegui identificar o valor para "$desc". Pode repetir informando o valor?',
              ),
            );
          } else {
            actions.add(
              AiPlannedAction(
                type: AiActionType.createTransaction,
                title: '$desc (${formatCents(amountCents)})',
                targetType: targetType,
                targetId: (a['targetId'] as String?)?.trim(),
                targetNameHint: (a['targetName'] as String?)?.trim(),
                date: (a['date'] as String?)?.trim() ?? todayIsoDate(),
                description: desc,
                amountCents: amountCents,
                direction: direction,
                category: (a['category'] as String?)?.trim() ?? 'Outros',
                paymentMethod: (a['paymentMethod'] as String?)?.trim(),
                installmentNumber: (a['installmentNumber'] as num?)?.toInt(),
                totalInstallments: (a['totalInstallments'] as num?)?.toInt(),
                notes: (a['notes'] as String?)?.trim(),
              ),
            );
          }
          break;

        case 'CREATE_ACCOUNT':
          final name = (a['name'] as String?)?.trim() ?? 'Nova Conta';
          final balNum = (a['initialBalance'] as num?)?.toDouble() ?? 0;
          final balCents = (balNum * 100).round();
          actions.add(
            AiPlannedAction(
              type: AiActionType.createAccount,
              title: 'Criar conta "$name" (${formatCents(balCents)})',
              description: name,
              institutionName: (a['institutionName'] as String?)?.trim() ?? 'Controle Pessoal',
              accountKind: AccountKind.fromCode(a['kind'] as String?),
              amountCents: balCents,
            ),
          );
          break;

        case 'CREATE_CARD':
          final name = (a['name'] as String?)?.trim() ?? 'Novo Cartão';
          final limitNum = (a['creditLimit'] as num?)?.toDouble() ?? 0;
          final limitCents = (limitNum.abs() * 100).round();
          actions.add(
            AiPlannedAction(
              type: AiActionType.createCard,
              title: 'Criar cartão "$name" (limite ${formatCents(limitCents)})',
              description: name,
              institutionName: (a['institutionName'] as String?)?.trim() ?? 'Cartão Pessoal',
              cardBrand: CardBrand.fromCode(a['brand'] as String?),
              lastFourDigits: (a['lastFourDigits'] as String?)?.trim(),
              creditLimitCents: limitCents,
              closingDay: (a['closingDay'] as num?)?.toInt(),
              dueDay: (a['dueDay'] as num?)?.toInt(),
            ),
          );
          break;

        case 'CLARIFY':
        default:
          final q = (a['question'] as String?)?.trim() ??
              'Pode me dar mais detalhes (valor e em qual conta ou cartão lançar)?';
          actions.add(
            AiPlannedAction(
              type: AiActionType.clarify,
              title: 'Preciso de mais detalhes',
              clarificationQuestion: q,
            ),
          );
      }
    }

    return AiCommandResult(
      transcript: transcript,
      summary: summary,
      plannedActions: actions,
    );
  }
}
