# Document and folder localization

`LocaleProvider` supplies `documentEditor`, `documentWorkspace`, `treeView` and `folderPicker` namespaces. Components accept partial instance labels; `FolderPicker` uses `pickerLabels` for its dialog and `labels` for its tree. Existing explicit titles, tree labels and picker button labels take precedence. Document text, folder names and host-provided error messages remain application content.

Editor save and link failures, workspace response failures and tree load announcements retain semantic state. A language change updates their labels while preserving drafts, selections, pending operations and recovery choices. `documentRichTextIssues` returns typed feature codes for unsupported rich content; the existing `documentRichTextWarnings` helper retains its English return values. `TreeValidationError.issue` and `DocumentResponseError.operation` identify kit validation failures without parsing prose.

The editor's `characterCount` callback receives the already formatted count as a React node, retaining the default emphasized number, plus the numeric count for plural rules. It can place that node wherever the translated sentence requires. Tree counts and workspace pane percentages use the scoped locale. Tree typeahead uses the locale's case rules.

Direction inherits from the locale scope or native document markup. An explicit component `dir` scopes descendants and portals. Tree expansion and collapse follow the actual rendered direction; its collapsed chevron mirrors only in RTL, including nested LTR overrides. Workspace pane resizing follows the same rendered direction.
