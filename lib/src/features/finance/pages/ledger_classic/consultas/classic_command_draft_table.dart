part of '../../ledger_classic_consultas.dart';

/// Compact tabular preview for a proposed transaction draft inside the
/// floating Ctrl+K command dialog, allowing direct save or full edit.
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
