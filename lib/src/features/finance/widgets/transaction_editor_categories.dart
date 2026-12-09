part of 'transaction_editor.dart';

extension _TransactionEditorCategories on _TransactionEditorState {
  Widget _buildCategoryPicker(
    BuildContext context,
    bool dark, {
    required bool isWide,
  }) {
    if (isWide) {
      return _buildDesktopCategoryGrid(context, dark);
    }
    return _buildMobileCategoryStrip(context, dark);
  }

  Widget _buildDesktopCategoryGrid(BuildContext context, bool dark) {
    final colors = Theme.of(context).colorScheme;
    final tileBg = dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white;

    return LayoutBuilder(
      builder: (context, constraints) {
        const spacing = 8.0;
        final columns = constraints.maxWidth >= 420 ? 5 : 4;
        final itemWidth =
            (constraints.maxWidth - (spacing * (columns - 1))) / columns;

        return Wrap(
          spacing: spacing,
          runSpacing: spacing,
          children: [
            for (final category in financeCategories)
              Builder(
                builder: (context) {
                  final selected = _category == category;
                  return SizedBox(
                    width: itemWidth,
                    child: Material(
                      color: selected ? colors.primary : tileBg,
                      borderRadius: BorderRadius.circular(12),
                      child: InkWell(
                        onTap: () => _update(() => _category = category),
                        borderRadius: BorderRadius.circular(12),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 140),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 10,
                          ),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: selected
                                  ? colors.primary
                                  : saldoHairlineBorder(context),
                            ),
                            boxShadow: selected || dark
                                ? null
                                : [
                                    BoxShadow(
                                      color: SaldoBrandColors.forestDeep
                                          .withValues(alpha: .04),
                                      blurRadius: 2,
                                      offset: const Offset(0, 1),
                                    ),
                                  ],
                          ),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                categoryIconFor(category),
                                size: 20,
                                color: selected
                                    ? colors.onPrimary
                                    : colors.onSurface,
                              ),
                              const SizedBox(height: 6),
                              Text(
                                category,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: selected
                                      ? FontWeight.w700
                                      : FontWeight.w500,
                                  color: selected
                                      ? colors.onPrimary
                                      : colors.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
          ],
        );
      },
    );
  }

  Widget _buildMobileCategoryStrip(BuildContext context, bool dark) {
    final colors = Theme.of(context).colorScheme;
    final tileBg = dark ? SaldoBrandColors.darkSurface : SaldoBrandColors.white;
    return ScrollConfiguration(
      behavior: ScrollConfiguration.of(context).copyWith(
        dragDevices: const {
          PointerDeviceKind.touch,
          PointerDeviceKind.mouse,
          PointerDeviceKind.trackpad,
          PointerDeviceKind.stylus,
        },
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (var i = 0; i < financeCategories.length; i++) ...[
              if (i > 0) const SizedBox(width: 10),
              Builder(
                builder: (context) {
                  final category = financeCategories[i];
                  final selected = _category == category;
                  return InkWell(
                    onTap: () => _update(() => _category = category),
                    borderRadius: BorderRadius.circular(13),
                    child: SizedBox(
                      width: 68,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          AnimatedContainer(
                            duration: const Duration(milliseconds: 150),
                            width: 50,
                            height: 50,
                            decoration: BoxDecoration(
                              color: selected ? colors.primary : tileBg,
                              borderRadius: BorderRadius.circular(13),
                              border: Border.all(
                                color: selected
                                    ? colors.primary
                                    : saldoHairlineBorder(context),
                              ),
                              boxShadow: selected || dark
                                  ? null
                                  : [
                                      BoxShadow(
                                        color: SaldoBrandColors.forestDeep
                                            .withValues(alpha: .04),
                                        blurRadius: 2,
                                        offset: const Offset(0, 1),
                                      ),
                                    ],
                            ),
                            child: Icon(
                              categoryIconFor(category),
                              size: 21,
                              color: selected
                                  ? colors.onPrimary
                                  : colors.onSurface,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            category,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: selected
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                              color: selected
                                  ? colors.onSurface
                                  : colors.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ],
          ],
        ),
      ),
    );
  }
}
