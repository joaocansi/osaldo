import 'package:core/core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_markdown_plus/flutter_markdown_plus.dart';

import 'ledger_classic_modules.dart';

/// Ledger Classic AI query & command surfaces (non-chat, document-style):
/// - `consultas/classic_command_dialog.dart`: Floating Ctrl+K command bar.
/// - `consultas/classic_command_draft_table.dart`: Tabular draft preview.
/// - `consultas/classic_consultas_tab.dart`: Plain-document query log tab.
part 'ledger_classic/consultas/classic_command_dialog.dart';
part 'ledger_classic/consultas/classic_command_draft_table.dart';
part 'ledger_classic/consultas/classic_consultas_tab.dart';
