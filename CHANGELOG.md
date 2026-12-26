# Changelog

## Unreleased

- Refine the catalog header, preview frames and homepage presentation. Long usage examples can expand, and homepage version labels follow the UI package version.
- Refine shared card spacing, table headings, navigation surfaces and page-header alignment. Dashboard summaries use compact label/value rows on phones.
- Clarify workspace and page hierarchy throughout the admin starter and remove the dashboard's redundant heading.
- Wrap onboarding shortcuts as whole controls on narrow screens.

These source changes follow the private 0.2.1 artifacts; they have not been packaged as a new release. See the [design refresh](docs/design-refresh.md) for review and verification.

## 0.2.1 — internal, 19 November 2026

- Contain invisible native form inputs within checkbox, radio and segmented controls so narrow RTL pages do not scroll horizontally. Submission, validation, keyboard selection and reset behavior are preserved.
- Keep tokens and the optional auth adapter aligned with the UI version.
- Verify the correction in all three browser engines and retain exact-artifact Vite/Next consumer evidence. This version supersedes the local 0.2.0 artifacts.

## 0.2.0 — internal, 19 November 2026

All packages remain private and `UNLICENSED`. See the [release review](docs/release-review-0.2.md) for exact artifacts and verification, and the [migration guide](docs/release-migration-0.2.md) before adoption.

### UI

- Add inline editing, repeatable field groups, single and range sliders, one-time codes, split buttons, and a visual theme builder.
- Extend tables with expanded rows, saved views, cell editing, and virtualized row navigation.
- Add typed locale and direction scopes with message overrides, localized values, semantic validation messages, and portal propagation.
- Keep native form reset, numeric draft recovery, and accessible alternatives in the new controls.
- Refine field and theme-editor spacing, mobile notification headings, and loading, empty and error messages inside horizontally scrolling tables.

### Tokens and auth

- Keep token CSS and typed theme values on the same release version as UI consumers.
- Align the optional Next authentication adapter with the package release version; its server and client entry points remain separate.

### Starter, examples and verification

- Add the opt-in durable workspace with authenticated records, revision checks, private uploads, downloads and cleanup, verified against disposable local services.
- Add a form-state and schema-validation integration, with host-owned writes and recovery behavior.
- Update copied examples and editable registry dependencies for 0.2.0.
- Add reproducible private release preparation, exact-tarball consumer checks, catalog Firefox/WebKit coverage, and reviewed visual comparisons with a deliberate-regression check.
- Refine starter page gutters, headings and demo-control placement. The design review covers 140 catalog entries and 68 starter specimens.

Hosted CI, physical devices, manual screen readers and OS code autofill are not claimed by this release record.
