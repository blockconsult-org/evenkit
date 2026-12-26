# Inline editing

`InlineEdit` displays a saved string beside an Edit action. Editing opens a text field with Save and Cancel controls. The draft stays local until the host accepts a save result. Use it for short values such as names and labels; use a full form for several related changes.

## Controlled values and requests

Supply `value`, `revision`, and `contextKey`. The context identifies the record and permission scope; changing it discards the draft and aborts the request, including when two records have equal values and revisions. Revisions are strings or numbers supplied by the application. Change the revision whenever the authoritative value changes, and enforce revision matching on the server.

`onSave(draft, context)` receives an `AbortSignal`, the context key, the baseline revision, and `previousValue`. It returns one of:

| Result | Behavior |
| --- | --- |
| `{ status: "saved", value, revision }` | Accept the canonical server value, call `onCommit`, and close editing. |
| `{ status: "error", message }` | Keep the draft and show the error beside the field. Save retries it. |
| `{ status: "conflict", value, revision, message? }` | Keep the draft and offer Use latest value. The result must contain the current server snapshot. |

The required `onCommit(snapshot, { contextKey, reason })` callback publishes accepted values into host state synchronously. It runs with `reason: "saved"` after a current successful response, or `reason: "reload"` when the user accepts a newer server snapshot. It must not send another save request. Keep controlled-state updates out of `onSave`, because a response can arrive after cancellation or a context change.

The editor rejects duplicate pending submissions and responses that belong to a cancelled, unmounted, disabled, read-only, replaced, or externally updated edit. Cancellation cannot undo an operation already committed by the server. Applications still own authorization, conflict detection, idempotency, and subsequent data refreshes.

If the host updates the value or revision while a draft is open, the editor preserves the draft, stops any pending request, and requires Use latest value before another save. Reloading is explicit and discards that draft. A server conflict follows the same flow. A background update does not move focus into the editor.

## Forms and keyboard

All actions use `type="button"`; the component does not render a form. A named hidden input submits the committed value to the containing form or to the form selected by the `form` prop. The draft input is deliberately detached from that form, so parent submission and native validation never treat unsaved text as saved data. A native form reset cancels the editor unless the reset event was prevented. Resetting does not mutate the committed host value.

Enter in the draft field saves. Composition events and modified Enter do not save. Escape cancels the edit and stops propagation, so an enclosing dialog stays open; a later Escape can close that dialog. Blur leaves the draft open. Save and Cancel remain explicit.

Opening selects the draft text. Save and cancel restore focus when focus was still inside the editor. Focus that has moved elsewhere stays there. A pending save leaves the draft readable and Cancel available. `disabled` prevents editing or saving; `readOnly` hides Edit and preserves an already open draft as read-only. Either state aborts a pending request.

Supply `validate` for application rules. Native required and length validation also runs on Save. The label, hint, and validation message use the same associations as other kit fields. Override every built-in action and message through `labels`, including the complete `editLabel` accessible name. Application errors and hints should use the same locale.

## Presentation and verification

The component uses the kit's text, action, spacing, and focus tokens, with logical layout for RTL. Long saved values wrap. Actions wrap on narrow screens and keep their labels. It adds no animation.

The catalog entry `inline-edit` includes success, validation and request failure, server conflicts, external updates, delayed responses, cancellation, equal-value context changes, and dialog placement. Focused browser checks cover those request and form boundaries; the expansion evidence record tracks executed checks and remaining platform coverage.
