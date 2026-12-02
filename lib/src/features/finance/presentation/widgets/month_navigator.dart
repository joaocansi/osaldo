import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../../../core/format/formatters.dart';

class MonthNavigator extends StatelessWidget {
  const MonthNavigator({
    super.key,
    required this.selectedMonth,
    required this.availableMonths,
    required this.onChanged,
    this.allowAll = false,
    this.label = 'Período',
  });

  final String selectedMonth; // 'YYYY-MM' ou 'ALL'
  final List<String> availableMonths;
  final ValueChanged<String> onChanged;
  final bool allowAll;
  final String label;

  @override
  Widget build(BuildContext context) {
    final current = currentMonthKey();
    final options = <String>{
      current,
      if (selectedMonth != 'ALL') selectedMonth,
      ...availableMonths,
    }.toList()
      ..sort((a, b) => b.compareTo(a));

    final isAll = selectedMonth == 'ALL';

    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Wrap(
          spacing: 12,
          runSpacing: 10,
          crossAxisAlignment: WrapCrossAlignment.center,
          alignment: WrapAlignment.spaceBetween,
          children: <Widget>[
            Row(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                const Icon(Icons.calendar_month_outlined, color: OsaldoColors.green800),
                const SizedBox(width: 8),
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    color: OsaldoColors.green900,
                  ),
                ),
              ],
            ),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: <Widget>[
                OutlinedButton.icon(
                  onPressed: () {
                    if (isAll) {
                      onChanged(options.first);
                    } else {
                      onChanged(shiftMonthKey(selectedMonth, -1));
                    }
                  },
                  icon: const Icon(Icons.chevron_left, size: 20),
                  label: const Text('Anterior'),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(
                    color: OsaldoColors.green50,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: OsaldoColors.green200, width: 1.4),
                  ),
                  child: DropdownButtonHideUnderline(
                    child: DropdownButton<String>(
                      value: selectedMonth,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                        color: OsaldoColors.green900,
                      ),
                      items: <DropdownMenuItem<String>>[
                        if (allowAll)
                          const DropdownMenuItem<String>(
                            value: 'ALL',
                            child: Text('Todos os meses'),
                          ),
                        ...options.map(
                          (m) => DropdownMenuItem<String>(
                            value: m,
                            child: Text(formatMonthLabel(m)),
                          ),
                        ),
                      ],
                      onChanged: (val) {
                        if (val != null) onChanged(val);
                      },
                    ),
                  ),
                ),
                OutlinedButton.icon(
                  onPressed: () {
                    if (isAll) {
                      onChanged(current);
                    } else {
                      onChanged(shiftMonthKey(selectedMonth, 1));
                    }
                  },
                  icon: const Icon(Icons.chevron_right, size: 20),
                  label: const Text('Próximo'),
                ),
                if (allowAll && !isAll)
                  TextButton(
                    onPressed: () => onChanged('ALL'),
                    child: const Text('Ver todos'),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
