# Localization in copied account and document blocks

These source blocks register their own typed message namespaces with `declare module "@evenkit/ui"`. Importing a copied component makes its namespace available to `LocaleMessages`; no runtime registration or UI-package dependency on registry files is required. Keep each declaration with its copied source.

| Block | Provider namespace | Instance overrides |
| --- | --- | --- |
| `ProfileSettings` | `profileSettingsBlock` | `labels` |
| `AppearanceSettings` | `appearanceSettingsBlock` | `labels`; `preferenceLabels` for the nested appearance controls |
| `TeamAdministration` | `teamAdministrationBlock` | `labels`; member overrides stay inside `members` |
| `RoleSettings` | `roleSettingsBlock` | `blockLabels` for the page and selector; existing `labels` still target `RoleCapabilityEditor` |
| `AvatarUpload` | `avatarUploadBlock` | `labels`; functions receive the avatar/logo kind where needed |
| `DocumentLibraryBlock` | `documentLibraryBlock` | `labels`; nested library, upload and preview components retain their own provider namespaces |

All blocks accept `dir` and follow the configured scope, explicit override and native inheritance contract. An always-mounted direction provider keeps draft and request identity independent of language changes. Instance labels override the provider; host names, email addresses, role/capability content, filenames, asset metadata and nonempty server errors remain host content. Empty or whitespace-only thrown errors use translated fallback messages.

Profile saves retain semantic success, cancellation and failure state. A response for another account is rejected without changing the saved profile. Appearance storage outcomes translate when language changes; locale options and persistence keys remain application-owned. Changing language never rewrites stored preference values by itself.

Avatar selection, removal, cancellation and acknowledgement use semantic states. The saved acknowledgement survives the asset-identity remount after the host accepts a new image. Local object URLs keep their existing creation and cleanup lifecycle. A response that does not match the requested operation is rejected. Message functions can translate whole avatar/logo sentences, and file-size limits follow the active formatting locale.

Document selection and recovery retain the original IDs and folder destination. Removal and restoration notes render localized counts. Changing language preserves an active confirmation; changing folders still cancels mutations and the folder's upload queue. The upload limit displays the actual 5 MiB cap through the scoped formatter. These blocks do not authorize storage operations; host callbacks remain responsible for authorization, validation and durable state.

`tests/registry-localization.test.ts` supplies four server-rendered checks for namespace reachability, precedence, host content, role-label compatibility, file-size formatting and direction. The `LocalizedBlocksPreview` catalog fixture and `tests/browser/localized-blocks.spec.ts` supply profile retry, avatar acknowledgement/removal undo, and document removal/restoration journeys across German and Arabic. Browser results are recorded by the central verifier after integration. Registry hashes and copied starter sources must be regenerated together by the registry workflow.
