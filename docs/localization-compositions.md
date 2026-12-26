# Workspace and team localization

Workspace settings, team administration, audit activity, notification lists and persistent notices use the shared `LocaleProvider` contract. Set application translations in the namespaces below; each component also accepts a partial `labels` override. Existing singular props such as `WorkspaceSwitcher.label`, `SettingsLayout.navigationLabel`, `ActivityTimeline.emptyMessage`, `ConnectionStatus.heading` and `UnreadIndicator.label` remain authoritative.

| Namespace | Maintained interface copy |
| --- | --- |
| `workspaceSwitcher`, `settingsLayout`, `appearancePreferences` | Workspace search, switch outcomes, settings navigation and appearance options. `themeName(id, name)` can translate the built-in theme display names. |
| `teamMembers` | Member and invitation columns, invitation statuses, validation, actions and dialogs. |
| `roleCapabilityEditor`, `invitationAcceptance` | Grant counts, review/save/recovery actions and invitation states. |
| `teamAction` | Shared context-change and non-Error rejection fallbacks. `useTeamAction(contextKey, labels?)` supports instance overrides. |
| `auditViewer`, `activityTimeline` | Filters, export actions, event details, pagination names, pending/error/empty activity and retry names. |
| `notificationList` | Selection and read-state names, plus full action names incorporating host titles. |
| `persistentBanner`, `connectionStatus`, `unreadIndicator` | Async action notices, connection headings and localized visible/exact unread counts. |

`ConnectionStatus.labels` customizes its state headings. `bannerLabels` customizes its nested `PersistentBanner`; provider `persistentBanner` messages still apply when these are omitted. `PresenceIndicator.label` is entirely application-owned.

Names, roles, capabilities, policy reasons, event descriptions, notification titles, action labels, timestamps already supplied as display text, and server messages remain host content. Message functions receive whole-sentence arguments; count functions receive formatted numbers and, where grammar needs it, the raw count. `auditViewer.matchingCount` receives a React node for its emphasized number, so a translation can change word order while retaining that emphasis.

Explicit timestamp locales override the provider; timezones remain required. Text filtering uses the active locale where the composition owns the filter. Compound roots always keep their direction provider mounted. Without a configured provider or component direction, native DOM direction inherits; explicit `ltr`, `rtl` and `auto` follow the shared direction contract. Portaled confirmations receive the same scope.

Built-in notices and validation retain semantic state, so changing language updates retained feedback without discarding a role draft or cancelling its request. Host error strings remain the same until the host replaces them. Connection headings are translated presentation; changing language does not change the notice identity. A new context, revision, connection state or explicit host heading still invalidates stale work.

`localization-compositions.test.ts` contains eleven server-rendered checks for translated states, complete action names, counts, host-content preservation, singular prop precedence, explicit locale and direction inheritance. The catalog's `LocalizedCompositionsPreview` supplies German/Arabic role and connection journeys; `tests/browser/localized-compositions.spec.ts` exercises switching languages during a failing request, retry, retained feedback and a confirmation portal. Both journeys passed in the central snapshot 23 run, including the whitespace-only error fallback.

## AI and security workflows

`toolExecutionCard`, `modelContextSelector` and `aiChatWorkflow` cover tool state/approval, model and context selection, conversation actions, feedback, messages and source counts. `AiChatWorkflow.configurationLabels` and `toolLabels` override its nested surfaces; otherwise those components inherit their own provider namespaces. Conversation content, model names, context names, tool input/output and host errors remain content. Drafts, feedback and pending requests keep their identity when language or direction changes.

`securitySettings` covers sessions, key metadata, application connection states and confirmation flows. `apiKeyCreation` covers creation, incomplete-response recovery and the one-time reveal. `SecuritySettings.apiKeyLabels` overrides the nested creation surface. Date/time strings in security metadata are host-formatted display values. Count badges use the provider locale. Translated instructions do not change the exact account name required for deletion. Revealed keys are still cleared on dialog close, account/context change or disabling; changing language alone keeps an active request in place.

`localization-ai-security.test.ts` adds five server-rendered checks. `LocalizedAiSecurityPreview` and `tests/browser/localized-ai-security.spec.ts` supply four journeys: AI draft/send/retry and retained feedback, an RTL rename and tool approval, key creation with a language change and incomplete response, and exact account confirmation in Arabic. All four passed alongside the five existing AI/security browser tests in `.artifacts/expansion/localized-browser-23.log`. These are credential-free examples with fake key material and local callbacks.
