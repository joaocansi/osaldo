part of '../assistant_page.dart';

class _AssistantComposer extends StatefulWidget {
  const _AssistantComposer({
    required this.controller,
    required this.enabled,
    required this.sending,
    required this.onSend,
  });

  final TextEditingController controller;
  final bool enabled;
  final bool sending;
  final VoidCallback onSend;

  @override
  State<_AssistantComposer> createState() => _AssistantComposerState();
}

class _AssistantComposerState extends State<_AssistantComposer> {
  final _focusNode = FocusNode();
  bool _focused = false;
  bool _hovered = false;

  @override
  void initState() {
    super.initState();
    _focusNode.addListener(_onFocusChange);
  }

  @override
  void dispose() {
    _focusNode
      ..removeListener(_onFocusChange)
      ..dispose();
    super.dispose();
  }

  void _onFocusChange() {
    if (!mounted) return;
    final next = _focusNode.hasFocus;
    if (_focused != next) setState(() => _focused = next);
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return MouseRegion(
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: SaldoInputSurface(
        focused: _focused,
        hovered: _hovered,
        enabled: widget.enabled,
        radius: 24,
        minHeight: 46,
        padding: const EdgeInsets.fromLTRB(14, 4, 5, 4),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: Icon(
                Icons.auto_awesome_rounded,
                size: 16,
                color: _focused ? context.accentBlue : colors.onSurfaceVariant,
              ),
            ),
            Expanded(
              child: CallbackShortcuts(
                bindings: {
                  const SingleActivator(LogicalKeyboardKey.enter):
                      widget.onSend,
                  const SingleActivator(LogicalKeyboardKey.numpadEnter):
                      widget.onSend,
                },
                child: TextField(
                  controller: widget.controller,
                  focusNode: _focusNode,
                  enabled: widget.enabled,
                  minLines: 1,
                  maxLines: 4,
                  maxLength: 4000,
                  textInputAction:
                      defaultTargetPlatform == TargetPlatform.android
                      ? TextInputAction.send
                      : TextInputAction.newline,
                  onSubmitted: (_) => widget.onSend(),
                  style: TextStyle(
                    fontSize: 13.5,
                    height: 1.35,
                    color: colors.onSurface,
                  ),
                  decoration: InputDecoration(
                    hintText: 'Converse com o OSaldo…',
                    hintStyle: TextStyle(
                      fontSize: 13.5,
                      color: colors.onSurfaceVariant.withValues(alpha: .72),
                    ),
                    counterText: '',
                    filled: false,
                    isDense: true,
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    errorBorder: InputBorder.none,
                    focusedErrorBorder: InputBorder.none,
                    contentPadding: const EdgeInsets.symmetric(vertical: 8),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 6),
            IconButton.filled(
              onPressed: widget.sending || !widget.enabled
                  ? null
                  : widget.onSend,
              style: IconButton.styleFrom(
                minimumSize: const Size(36, 36),
                maximumSize: const Size(36, 36),
                padding: EdgeInsets.zero,
                shape: const CircleBorder(),
              ),
              icon: widget.sending
                  ? const SizedBox.square(
                      dimension: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.arrow_upward_rounded, size: 18),
            ),
          ],
        ),
      ),
    );
  }
}
