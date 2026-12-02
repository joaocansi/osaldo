import 'package:flutter/material.dart';

import '../features/ai/presentation/voice_assistant_sheet.dart';
import '../features/finance/presentation/accounts_page.dart';
import '../features/finance/presentation/cards_page.dart';
import '../features/finance/presentation/overview_page.dart';
import '../features/finance/presentation/transactions_page.dart';
import '../features/finance/presentation/widgets/finance_dialogs.dart';
import '../features/settings/presentation/settings_page.dart';
import 'app_controller.dart';
import 'app_theme.dart';

class OsaldoShell extends StatefulWidget {
  const OsaldoShell({super.key, required this.controller});

  final AppController controller;

  @override
  State<OsaldoShell> createState() => _OsaldoShellState();
}

class _OsaldoShellState extends State<OsaldoShell> {
  int _selectedIndex = 0;

  static const List<({String label, String subtitle, IconData icon})> _navItems =
      <({String label, String subtitle, IconData icon})>[
    (
      label: 'Visão Geral',
      subtitle: 'Acompanhe seu saldo, cartões e categorias por mês',
      icon: Icons.dashboard_outlined,
    ),
    (
      label: 'Contas',
      subtitle: 'Gerencie contas bancárias, carteiras e reservas',
      icon: Icons.account_balance_wallet_outlined,
    ),
    (
      label: 'Cartões',
      subtitle: 'Controle limites, faturas e compras dos seus cartões',
      icon: Icons.credit_card_outlined,
    ),
    (
      label: 'Extrato',
      subtitle: 'Todas as movimentações organizadas por mês',
      icon: Icons.receipt_long_outlined,
    ),
    (
      label: 'Configurações',
      subtitle: 'Configure sua IA (OpenRouter) e sincronização com Google Drive',
      icon: Icons.settings_outlined,
    ),
  ];

  void _openVoiceAssistant() {
    showVoiceAssistantDialog(
      context: context,
      controller: widget.controller,
      onOpenAiSettings: () => setState(() => _selectedIndex = 4),
    );
  }

  Widget _buildActivePage() {
    switch (_selectedIndex) {
      case 0:
        return OverviewPage(
          controller: widget.controller,
          onOpenVoiceAssistant: _openVoiceAssistant,
          onOpenTransactions: () {
            widget.controller.setStatementMonth(widget.controller.overviewMonth);
            setState(() => _selectedIndex = 3);
          },
          onOpenSettings: () => setState(() => _selectedIndex = 4),
        );
      case 1:
        return AccountsPage(controller: widget.controller);
      case 2:
        return CardsPage(controller: widget.controller);
      case 3:
        return TransactionsPage(controller: widget.controller);
      case 4:
      default:
        return SettingsPage(controller: widget.controller);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final isDesktop = MediaQuery.sizeOf(context).width >= 860;
        final current = _navItems[_selectedIndex];

        return Scaffold(
          body: Row(
            children: <Widget>[
              if (isDesktop)
                _DesktopSidebar(
                  selectedIndex: _selectedIndex,
                  items: _navItems,
                  accountsCount: widget.controller.accounts.length,
                  cardsCount: widget.controller.cards.length,
                  aiReady: widget.controller.aiConfig.isReady,
                  driveConnected: widget.controller.driveConfig.isConnected,
                  onSelect: (idx) => setState(() => _selectedIndex = idx),
                ),
              Expanded(
                child: Column(
                  children: <Widget>[
                    // Topbar limpa
                    Container(
                      width: double.infinity,
                      padding: EdgeInsets.symmetric(
                        horizontal: isDesktop ? 28 : 18,
                        vertical: 18,
                      ),
                      decoration: const BoxDecoration(
                        color: OsaldoColors.offWhite,
                        border: Border(bottom: BorderSide(color: OsaldoColors.beige200)),
                      ),
                      child: SafeArea(
                        bottom: false,
                        child: Wrap(
                          spacing: 12,
                          runSpacing: 10,
                          alignment: WrapAlignment.spaceBetween,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: <Widget>[
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: <Widget>[
                                Text(
                                  current.label,
                                  style: Theme.of(context).textTheme.headlineMedium,
                                ),
                                Text(
                                  current.subtitle,
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                              ],
                            ),
                            Wrap(
                              spacing: 10,
                              runSpacing: 8,
                              children: <Widget>[
                                OutlinedButton.icon(
                                  onPressed: _openVoiceAssistant,
                                  icon: const Icon(Icons.mic_rounded, size: 20),
                                  label: const Text('Falar com IA'),
                                ),
                                FilledButton.icon(
                                  onPressed: () =>
                                      showCreateTransactionDialog(context, widget.controller),
                                  icon: const Icon(Icons.add, size: 20),
                                  label: const Text('Nova transação'),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                    Expanded(
                      child: widget.controller.isLoading
                          ? const Center(child: CircularProgressIndicator())
                          : Align(
                              alignment: Alignment.topLeft,
                              child: ConstrainedBox(
                                constraints: const BoxConstraints(maxWidth: 1320),
                                child: _buildActivePage(),
                              ),
                            ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          bottomNavigationBar: isDesktop
              ? null
              : NavigationBar(
                  backgroundColor: OsaldoColors.white,
                  indicatorColor: OsaldoColors.green100,
                  selectedIndex: _selectedIndex,
                  onDestinationSelected: (idx) => setState(() => _selectedIndex = idx),
                  destinations: _navItems
                      .map(
                        (item) => NavigationDestination(
                          icon: Icon(item.icon),
                          label: item.label,
                        ),
                      )
                      .toList(),
                ),
          floatingActionButton: isDesktop
              ? null
              : FloatingActionButton.extended(
                  backgroundColor: OsaldoColors.green800,
                  foregroundColor: OsaldoColors.white,
                  onPressed: _openVoiceAssistant,
                  icon: const Icon(Icons.mic_rounded),
                  label: const Text('Falar com IA'),
                ),
        );
      },
    );
  }
}

class _DesktopSidebar extends StatelessWidget {
  const _DesktopSidebar({
    required this.selectedIndex,
    required this.items,
    required this.accountsCount,
    required this.cardsCount,
    required this.aiReady,
    required this.driveConnected,
    required this.onSelect,
  });

  final int selectedIndex;
  final List<({String label, String subtitle, IconData icon})> items;
  final int accountsCount;
  final int cardsCount;
  final bool aiReady;
  final bool driveConnected;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 268,
      decoration: const BoxDecoration(
        color: OsaldoColors.beige100,
        border: Border(right: BorderSide(color: OsaldoColors.beige200)),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Row(
            children: <Widget>[
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(13),
                  gradient: const LinearGradient(
                    colors: <Color>[OsaldoColors.green800, OsaldoColors.green700],
                  ),
                ),
                child: const Icon(Icons.eco_rounded, color: OsaldoColors.white, size: 24),
              ),
              const SizedBox(width: 12),
              const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    'O Saldo',
                    style: TextStyle(
                      fontSize: 21,
                      fontWeight: FontWeight.w700,
                      color: OsaldoColors.green900,
                    ),
                  ),
                  Text(
                    'Local-first · Voz IA',
                    style: TextStyle(fontSize: 13.5, color: OsaldoColors.muted),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 28),
          ...List<Widget>.generate(items.length, (i) {
            final item = items[i];
            final active = i == selectedIndex;
            final badge = i == 1
                ? accountsCount
                : i == 2
                    ? cardsCount
                    : null;

            return Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: InkWell(
                borderRadius: BorderRadius.circular(10),
                hoverColor: OsaldoColors.white,
                onTap: () => onSelect(i),
                child: Container(
                  constraints: const BoxConstraints(minHeight: 50),
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    color: active ? OsaldoColors.green800 : Colors.transparent,
                    borderRadius: BorderRadius.circular(10),
                    boxShadow: active ? osaldoCardShadow : null,
                  ),
                  child: Row(
                    children: <Widget>[
                      Icon(
                        item.icon,
                        size: 20,
                        color: active ? OsaldoColors.white : OsaldoColors.gray800,
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Text(
                          item.label,
                          style: TextStyle(
                            fontSize: 15.5,
                            fontWeight: FontWeight.w600,
                            color: active ? OsaldoColors.white : OsaldoColors.gray800,
                          ),
                        ),
                      ),
                      if (badge != null && badge > 0)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
                          decoration: BoxDecoration(
                            color: active
                                ? Colors.white.withValues(alpha: 0.2)
                                : OsaldoColors.beige200,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            '$badge',
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w600,
                              fontFeatures: tabularNumbers,
                              color: active ? OsaldoColors.white : OsaldoColors.green900,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            );
          }),
          const Spacer(),
          OsaldoCard(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                const Text(
                  'Local-first & Privado',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    color: OsaldoColors.green900,
                    fontSize: 15,
                  ),
                ),
                const SizedBox(height: 8),
                _StatusRow(label: 'IA por Voz', active: aiReady),
                const SizedBox(height: 4),
                _StatusRow(label: 'Google Drive', active: driveConnected),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusRow extends StatelessWidget {
  const _StatusRow({required this.label, required this.active});

  final String label;
  final bool active;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: <Widget>[
        Icon(
          active ? Icons.check_circle : Icons.radio_button_unchecked,
          size: 16,
          color: active ? OsaldoColors.income : OsaldoColors.muted,
        ),
        const SizedBox(width: 8),
        Text(
          label,
          style: const TextStyle(fontSize: 14, color: OsaldoColors.muted),
        ),
      ],
    );
  }
}
