# Boards and CSV imports

`KanbanBoard`, `ReorderableList`, and `CsvImport` are exported from `@evenkit/ui` and use `@evenkit/ui/css`. The catalog entries `#kanban-board` and `#csv-import` contain working project and contact-import pages.

## Persisting board order

Pass `defaultColumns` with unique column IDs and globally unique card IDs. Each card has a title and may have a description, tags, or custom content. `renderItem` replaces the card body while retaining its title and move controls. `ReorderableList` uses the same engine for a single ordered collection.

`onSave(next, { signal, move })` receives the complete proposed order and the move that produced it. The destination index is measured after removing the card from its source. Resolve after persisting; reject on failure. The component updates optimistically, permits one save at a time, and restores the previous order if the save fails. `onChange` receives each accepted order. Use a React key when switching projects or replacing a server snapshot. The initial props are read only at mount.

Cards support pointer handles, including touch, Alt-arrow shortcuts, visible up/down buttons, and a column selector. Column headers have left/right move buttons. Filtering hides unmatched cards without changing their stored order. Moves are calculated against the full collection. Escape cancels an active pointer move. Focus returns to the moved card's handle, including after rollback.

The project example stores its order in local storage. A production adapter must authorize the operation and resolve concurrent updates, usually by checking a board revision on the server. The abort signal requests cancellation on unmount; it cannot reverse a write that the server already committed. Re-fetch the board after reconnecting or after an uncertain network result.

## Importing rows

`CsvImport` accepts a field schema, validation functions, an optional duplicate-key function and `onImportRow`. Keep the schema stable during an import and use a destination-specific React key when switching import targets; unmounting requests cancellation. Files use UTF-8 comma-separated CSV with one header row. The parser handles BOMs, quoted commas, doubled quotes and multiline fields, and retains source line numbers. Invalid UTF-8 is rejected. Defaults limit input to 5 MB, 10,000 data rows, 100 columns and 100,000 characters per cell. Configure smaller limits through `limits` when appropriate.

Map each field to a source header. Optional fields may remain unmapped. Required mappings, required values, field validators, row validators and source-column counts are checked before importing. Blank lines are ignored. Empty or repeated headers and malformed quoting stop parsing with an error. Validation errors remain visible in the preview and downloadable report; valid rows may still be imported.

`duplicateKey(record)` defines identity for duplicate checks within the file and against `existingKeys`. Users can skip duplicates, treat them as validation errors, or import them. Invalid rows do not reserve a duplicate key. Duplicate detection in this component is a preview convenience; the host must enforce database constraints and revalidate input when committing.

Rows import serially. Return `{ status: "success" }`, `{ status: "error", message }`, or `{ status: "skipped", message }`. Rejections become row errors. Confirmed successes are retained and never retried. Retry includes only failed, cancelled and not-yet-attempted valid rows. Mapping and duplicate settings lock after the first import attempt so a retry cannot change an already committed row's meaning.

Each row receives an `idempotencyKey` that remains stable across retries in the mounted import session. Enforce that key at the server's commit boundary. Cancel aborts the current request and starts no additional rows; the interface waits for that request to settle before allowing a retry. A callback that resolves successfully after cancellation remains recorded as successful. An aborted or failed request can have an unknown server outcome, which is why server idempotency is required. Starting a new import creates new keys. Cross-session resume and duplicate prevention require host persistence.

The preview uses the existing `DataTable`. Error reports quote CSV cells and prefix spreadsheet formula candidates with an apostrophe, including values with leading whitespace. Reports include source lines, original source columns, statuses and messages. Object URLs are revoked when replaced or unmounted. Uploaded files and records are not persisted by the component.
