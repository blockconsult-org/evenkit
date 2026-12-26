# Repeatable fields

`RepeatableFieldGroup<T>` presents a controlled collection of related fields. It supplies named row groups, add/remove actions, count limits, pending and failure feedback, and focus recovery. Your application owns row values, validation, native form names, and persistence. The catalog's `repeatable-fields` example edits project contacts and demonstrates rejected and delayed changes.

## Values and identity

Pass `items`, `getItemId`, `createItem`, `onItemsChange`, and `renderRow`. Every row must have a unique, nonempty string ID. IDs are React keys and stay attached to fields when rows move; never derive them from the current array position. `createItem` runs only after an add action. Generate new IDs in that callback or obtain them from application state, rather than during rendering.

Set `contextKey` to the record or workspace that owns the collection. Changing it discards pending feedback and aborts the previous callback signal. The component does not clear the new host's items. Use a different context key when IDs could refer to a different collection.

`renderRow` receives the item, index, stable ID, an SSR-safe `idPrefix`, optional `errorId`, and disabled/read-only flags. Append a field suffix to `idPrefix` for each input ID. Supply input names yourself; names such as `contacts[contact-42][email]` preserve identity in `FormData`. Use `TextField`'s own `error` for field-specific validation, or associate an invalid field with the supplied row `errorId`. `getRowError` adds a group-level message. An `error` prop describes a collection-level problem.

The component renders fieldsets and `type="button"` actions, so it can sit inside an existing form without nesting forms. The host owns native submit and reset handlers. Disabled rows are excluded from `FormData`; read-only inputs remain included and focusable. `readOnly` removes structural actions and is passed to `renderRow`; the host must apply that flag to its controls.

## Applying changes

`onItemsChange(nextItems, change)` receives the proposed collection plus `{ type, id, signal }`. It may update controlled state synchronously or return a promise. Apply the controlled collection before resolving the promise. Return `false`, throw, or reject to keep the current collection and show retry feedback. Resolving without the proposed ID sequence is treated as an uncommitted change, so a later unrelated update cannot take focus. Field values may change while a request is pending; acknowledgement compares IDs, not object or value equality.

The callback signal is aborted when the user cancels, the containing form resets, the group or a containing native fieldset becomes disabled, the group becomes read-only, its context changes, or it unmounts. A reset cancelled with `preventDefault()` leaves the request alive. An unexpected row-ID change or reordering also invalidates a pending request; the original and proposed ID sequences are accepted while it is pending. Check the signal before committing. The host must use current values or revision checks to protect concurrent changes to fields whose IDs stay the same.

Cancellation cannot reverse a remote operation that already completed. The group never copies row data into local state or rolls back host updates. Structural actions and row fields wait while a request is pending; the containing form should also disable submission for its own pending operation.

`minItems` and `maxItems` disable structural actions at their boundaries. They must be nonnegative integers, with the maximum at least the minimum. They do not silently truncate externally supplied items or create missing rows. The host validates server data and any required collection size.

## Focus and presentation

While an action is pending, focus moves from its disabled button to Cancel update. After an accepted add, focus moves to the new row's first available field. After removal, it moves to the following row, the previous row, or an enabled add action when no row remains. A row fieldset or the group itself provides a fallback when no enabled control remains. Failed and cancelled changes recover the initiating action. If the user moves focus elsewhere while a request is pending, the component leaves it there. External reordering and refreshes do not request focus.

All visible and announced action messages have `labels` overrides; `legend`, `description`, row labels, and errors are host content. Rows use shared spacing, typography, control styles, and semantic colors. Fields wrap as space narrows, remove actions move below the fields on small screens, and logical properties follow RTL layout. No motion is added.

## Checks

`tests/browser/repeatable-fields.spec.ts` covers retained input identity and values, native form data, validation associations, committed add/remove focus, external reordering, delayed completion after focus moves, rejection, cancellation, native and prevented resets, ancestor fieldset disabling, count boundaries, read-only values, and disabled form exclusion. These are behavioral checks; the broader visual and browser matrix is recorded in the expansion plan.
