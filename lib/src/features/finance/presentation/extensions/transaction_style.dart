import 'package:flutter/material.dart';

import '../../../../app/app_theme.dart';
import '../../domain/entities/finance_transaction.dart';

IconData categoryIconFor(String category) => switch (category) {
  'Alimentação' => Icons.restaurant_rounded,
  'Moradia' => Icons.home_outlined,
  'Transporte' => Icons.directions_car_outlined,
  'Lazer' => Icons.local_activity_outlined,
  'Saúde' => Icons.medical_services_outlined,
  'Educação' => Icons.school_outlined,
  'Assinaturas' => Icons.subscriptions_outlined,
  'Compras' => Icons.shopping_bag_outlined,
  'Salário' => Icons.account_balance_wallet_outlined,
  _ => Icons.receipt_long_outlined,
};

extension TransactionStyle on FinanceTransaction {
  IconData get icon => isCardPayment
      ? Icons.account_balance_wallet_outlined
      : isTransfer
      ? Icons.swap_horiz_rounded
      : categoryIconFor(category);

  Color color(BuildContext context) {
    final colors = FinanceColors.of(context);
    return isCardPayment
        ? colors.transfer
        : isIncome
        ? colors.income
        : isTransfer
        ? colors.transfer
        : switch (category) {
            'Alimentação' => colors.food,
            'Transporte' => colors.installment,
            'Lazer' => colors.leisure,
            'Moradia' => colors.transfer,
            _ => colors.expense,
          };
  }
}
