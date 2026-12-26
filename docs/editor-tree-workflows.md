# Document editing and workspace

The catalog routes `#document-editor` and `#document-workspace` contain complete local examples. `DocumentEditor`, `TreeView`, `FolderPicker` and `DocumentWorkspace` are public `@evenkit/ui` exports. Import `@evenkit/ui/css` and the token stylesheet.

## Document editor

`DocumentEditor` owns an editing session identified by `documentId`. Supply the initial Markdown and an asynchronous `onSave(markdown, { documentId, signal })` callback. The callback rejects on failure. A successful save acknowledges only the submitted snapshot; edits made during that save stay dirty and schedule another save. Concurrent saves are serialized. Unmounting aborts the active operation and ignores late results. The host must enforce authorization and concurrency on its server; an abort signal cannot undo a committed write.

Rich mode supports CommonMark paragraphs, headings, emphasis, links, nested lists, blockquotes and code. The toolbar inserts formatting through DOM ranges. Paste uses plain text; raw HTML and executable link schemes never enter the editable surface. Source and preview modes use Markdown. Rich serialization normalizes Markdown whitespace and marker spelling while retaining the supported document structure. Images, HTML, reference links, link titles and extended Markdown keep the document in source mode so those constructs are not discarded. Markdown outside the rich subset remains editable and savable without conversion. The preview uses the existing safe Markdown renderer, which omits remote images.

Undo and redo keep the latest 100 document snapshots. Keyboard shortcuts support Ctrl/Cmd+B, I, Z, Shift+Z and S. A failed autosave stops retrying until the user edits or chooses Retry save. Discard changes requires confirmation. The browser receives an unsaved-change warning while the current text differs from the last successful save. Applications can use `onDirtyChange` to guard their own router transitions.

Browser drafts are opt-in through `draftKey`. Include the account and workspace in both storage keys and document identifiers. Draft storage records the text and its saved base, then offers Restore draft or Discard draft on the next visit. A changed base is reported before recovery. Storage failure keeps editing available and reports that a browser draft is unavailable. Do not enable browser drafts for content your application forbids storing locally. Changing `initialValue` alone does not replace an active session; change the document ID or React key when intentionally replacing it.

## Tree navigation

`TreeView` follows the [WAI-ARIA tree keyboard model](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/). Arrow keys move among visible nodes and expand or collapse folders. Home and End select the first or last focus position. Typing finds a matching visible label. Enter or Space selects; moving focus does not change selection. The optional asterisk shortcut expands siblings.

Each node needs a globally unique ID and a label. Folder `children: []` means empty; omitted children are fetched through `loadChildren(node, { signal, scopeKey })`. Loads validate IDs against existing branches. Loading and failure states are announced. Right Arrow or the Retry button retries a failed load. `scopeKey` must change when the account, workspace, permission revision or root dataset changes; it resets lazy caches and aborts outstanding requests. `FolderPicker` applies the same navigation while exposing only folders and confirms the chosen destination in a dialog.

## Document workspace

`DocumentWorkspace` adds a document loader, editor and a responsive pane layout. `loadDocument` returns `{ markdown, revision? }`. `onSaveDocument` receives the document node, Markdown, abort signal and current revision. For versioned storage, return the saved `{ markdown, revision }` so the next save uses the updated revision. The server should reject stale revisions. Unversioned callbacks may return nothing.

Document changes cancel outstanding loads. Loaded content is tied to its document ID, so a previous document cannot appear under the new document's name. Unsaved navigation prompts the user to stay or leave. Opt-in drafts remain available when switching documents. Load errors have a retry action.

The separator supports pointer and touch dragging, Left/Right keys, and Home/End. The navigation pane stays between 20% and 60% of the workspace width; `onSidebarResize` lets the host persist this preference. On narrow screens, choosing a document shows its detail pane and moves keyboard focus there. Back to folders restores the selected tree item's focus. These components do not move files or alter permissions; the host supplies those operations and validates destination IDs.
