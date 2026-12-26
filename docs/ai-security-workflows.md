# AI chat and security workflows

The catalog pages `#ai-workflows` and `#security-settings` include complete local examples. Each example has a **Fail next action** control so you can exercise error recovery. They do not call an AI provider, revoke a real session, create a usable credential, or delete an external account. Their copyable source includes the application adapters and state updates.

## AI chat

`AiChatWorkflow` composes `ModelContextSelector`, `ToolExecutionCard`, safe Markdown rendering, message editing, feedback, and rename/archive dialogs. The application owns `conversation`, `modelId`, and `contextIds`. Every message and tool needs a stable, unique ID. Increment a tool's `revision` when replacing its request, even when reusing its ID.

`onSend` receives the text, model, context IDs, and optional `editMessageId`. An edit is a resend operation: the host decides how to replace that message and regenerate subsequent output. The example truncates the old response at the edited message. Failed sends preserve the text and offer retry. Stop aborts the callback and retains the draft; the application must reconcile any work already committed remotely.

Tool cards display `approval`, `running`, `success`, `error`, and `denied` states. `onToolAction` receives `approve`, `deny`, or `retry`. The host must authorize approval against the exact request revision, then update the execution state. A UI approval is not a server authorization check. Errors leave the action available for another attempt. Tool inputs and outputs render as text, and assistant content uses the existing safe Markdown pipeline.

Feedback and conversation management callbacks reject with an `Error` to show failure. The host updates conversation state only after its operation succeeds. Change `contextKey` when the account or authorization scope changes. Changing that key or the conversation ID aborts outstanding component requests and clears local drafts.

## Security settings

`SecuritySettings` renders controlled session, API-key metadata, and connected-application lists. Its callbacks supply revocation, key creation, authorization/reconnection, disconnection, and deletion. The host updates the lists after successful operations. Failed confirmations stay open with the error message. Record `revision` values reset pending confirmations when server revisions change.

`onCreateApiKey` returns `{ id, secret }` once and separately updates the host's metadata list. `ApiKeyCreation` stores the secret only while the reveal dialog is open. Close, Escape, **Done, hide key**, account changes, and unmount remove that reveal. The component never writes secrets into browser storage, URLs, logs, or the metadata list. Clipboard copying happens only after the user activates **Copy API key**; browser clipboard contents remain under the user's control. The UI cannot erase strings from the JavaScript heap or prevent browser extensions and developer tools from observing a displayed secret.

The host must generate and secure keys, return only public metadata on later reads, authorize each operation, validate network responses, and enforce account/session policy. Keep secrets out of callback errors and telemetry. After cancelling a creation request, refresh the key list before trying again because the server may have committed it even if the browser stopped waiting. Use server idempotency or request reconciliation for mutations that must not repeat.

Account deletion requires the exact `accountName` in a confirmation field. Supply `deletionDescription` with the application's deletion and retention behavior, and perform any reauthentication in `onDeleteAccount`. Completion appears only after the callback resolves. Provide a nonempty account name.

All asynchronous callbacks receive an abort signal and an operation-scoped context key. Honor cancellation before changing application state. The library ignores stale results after cancellation or unmount; it cannot undo a committed service operation. Components use the existing dialog focus handling, named native controls, live status messages, and theme tokens. English labels are currently fixed within these compositions; application-provided names, descriptions, and content remain configurable.

## Verification

`tests/browser/ai-security.spec.ts` covers tool failure/denial/retry, failed message drafts and edits, feedback and conversation management, one-time key reveal, cancellation on account change, session revocation recovery, connected-app actions, and typed deletion confirmation.
