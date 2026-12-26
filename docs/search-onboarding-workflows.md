# Search, help and product onboarding

`HelpCenter`, `SearchResults`, `useSearchResults`, `SupportContact`, `ProductOnboarding`, `GuidedTour` and `ContextualHelp` are exported by `@evenkit/ui`. Import `@evenkit/tokens/css` and `@evenkit/ui/css` once. The catalog includes complete examples under `#help-center` and `#product-onboarding`.

## Search and help

`SearchResults` is a controlled result view with literal highlighted matches, topic facets, grouped results, a result count and pagination. Its `onSelect` callback lets the application choose routing. It renders text through React and never injects query or result HTML.

`useSearchResults` adds debounced async loading. `load(query, { signal })` receives a one-based page, page size, query and facet IDs, and returns `{ items, total }`. A query or facet change resets the page. Replaced requests are aborted; responses from providers that ignore cancellation are still discarded. Pending and failed searches hide old results. If a server result count shrinks beyond the current page, the hook requests the new last page. Change `contextKey` when account, permissions, locale or source revision changes. `load` callback identity alone does not trigger another search; use the context key or `retry()` to refresh data.

`searchItems` provides the same contract for small local datasets. Words are combined with AND; selected facets are combined with OR. Server adapters can apply another relevance model while keeping the response contract.

`HelpCenter` adds topic navigation, article loading and a support dialog. Article callbacks return `{ id, title, content }`, where content is Markdown rendered through the existing safe `ChatMarkdown` pipeline. Article results also have a stale-response guard. Back restores focus to the original result or navigation button.

`SupportContact.onSend` receives trimmed fields and an `AbortSignal`. It must return a nonempty reference after successful submission. Required fields, email format and message length are checked in the UI; the server must validate and authorize them again. Failed submissions retain all input for retry. Cancellation stops UI updates but cannot undo a request the server has accepted; the cancellation message asks the user to check for confirmation. For idempotent support delivery, the application's adapter should use a stable request ID. The component does not send mail, store drafts or connect to a service by itself.

## Product onboarding

`ProductOnboarding` combines a checklist with contextual help and an optional guided tour. `onAction(id, { signal })` returns `true` only when the application has confirmed completion. Return `false` when an action opens another page or a form wizard. Reject with a useful error to keep the item incomplete and offer another attempt. The existing onboarding wizard can complete a checklist item through this callback.

Provide `storageKey` to retain completed item IDs, the current tour step, completion and dismissal on the device. Include the account and content revision in the key. The stored schema is versioned and rejects unknown IDs, duplicate IDs and invalid flags. Storage failures leave the current session usable with a visible warning. No contact fields, article text, credentials or other personal data are saved. Local progress is advisory; use `item.completed` from the server when authoritative setup state must override it. Changing `contextKey` or `storageKey` resets the session and aborts pending actions. `onProgressChange` observes successful local updates for application integration.

`GuidedTour` also works independently with controlled `open` and `stepId`. A step can use a stable CSS selector, an element resolver, or no target for an introduction. A missing, hidden or removed target produces a centered step with an explanation and a skip action. Targets that appear later are detected. The panel clamps to the viewport and tracks scrolling and resizing. The modal traps focus, names each step, supports Escape, returns focus on close and respects reduced motion. The target outline is decorative; the tour does not make background controls interactive while its modal is open.

Dismissal remembers the current tour step. Resetting local progress does not undo application operations. Complete a checklist from server-confirmed data when a project, invitation or document can be changed elsewhere.

## Verification

Unit tests cover literal highlighting, facet/pagination rules, and unsafe or obsolete stored progress. Browser journeys cover stale search responses, failed search/article recovery, support retry with retained input, missing tour targets, focus restoration, resumed tours, checklist persistence and cancelled actions. Physical screen-reader speech and physical touch devices are not covered by these tests.
