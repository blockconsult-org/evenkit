# Moving from the local 0.1 pilot

Version 0.2.1 is the applied internal fixed-version release for `@evenkit/tokens`, `@evenkit/ui`, and the optional `@evenkit/auth-next` adapter. The [release review](release-review-0.2.md) identifies the exact reproducible tarballs and passing independent Vite/Next consumer checks. This guide describes the 0.2 expansion from the local 0.1 pilot. Patch 0.2.1 contains the final choice-control correction for narrow RTL pages and preserves the same public API.

The owner chose internal/private distribution on 2026-11-19. All three packages declare `private: true` and `UNLICENSED`; third-party notices retain their existing terms. No registry publication or public license grant is part of this candidate.

Install the token and UI tarballs together. UI's token dependency uses the same exact release version. Add the auth adapter only to Next applications that use its provider integration. Keep React and React DOM 19 as application peers. The auth adapter's declared Next peer is `^16.4.6`; packed-consumer verification defines the versions exercised, not a promise that every version in the range has been tested.

```tsx
import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { InlineEdit, RangeSliderField, SliderField } from "@evenkit/ui";
```

Continue loading token CSS before UI CSS. Set theme, mode, and shape attributes on the document root so portalled overlays inherit them. The new controls use the existing `pk-` styles and need no Tailwind configuration.

Inline editing and repeatable field groups add explicit save, cancel, reset, and validation behavior. Hosts still own remote writes, authorization, and durable record identifiers. Preserve cancellation and stale-response checks when connecting their callbacks to services. See the [inline editing](https://github.com/blockconsult-org/evenkit/blob/main/docs/inline-edit.md) and [repeatable field](https://github.com/blockconsult-org/evenkit/blob/main/docs/repeatable-fields.md) guides in the matching source revision; the main branch may lag an unpublished candidate.

Sliders always represent finite numbers. Give ranges ordered tuples on the `min`/`step` grid. Incomplete numeric drafts remain visible and block native submission; they do not become valid slider values. Controlled hosts own their reset values. The one-time-code control keeps leading zeros by using strings. Give split-button primary and menu actions distinct labels.

The theme builder exports validated custom-brand JSON and CSS. Existing brand inputs must still include all required semantic roles, including chart colors. Treat exported values as application configuration; applying a preview does not save them to a production service.

`LocaleProvider` supplies typed message namespaces, locale, and direction independently. Existing per-component label props still win. English defaults remain available for omitted keys. Explicit component direction wins over the provider; without a configured scope, native DOM direction continues to inherit. A provider locale alone does not infer RTL. Date/time inputs keep canonical `YYYY-MM-DD`/`HH:mm` submission values, and the existing 12-hour input syntax keeps literal AM/PM. Pure formatter functions still accept explicit options and retain their `en-US` default; the rendered `FormattedDate` and `FormattedTimestamp` components can inherit a provider locale.

Charts apply the provider's number format to axes, inspection details, and data tables; an explicit `formatValue` still wins. Their data order and plot geometry stay unchanged by RTL. Numeric `Statistic` values now use locale number formatting, including grouping; pass `formatValue={String}` to retain the earlier ungrouped output. String statistic values, category names, summaries, report filters, and export-job messages remain host-owned.

Invalid `NumberField` drafts retain the locale in which editing began when the provider changes, so changing separators cannot silently reinterpret them. Clear the field to start a new draft in the new locale, or finish the existing draft to commit and reformat it. This also applies to its currency, percentage, and unit wrappers. Built-in validation notices store semantic issues and update their text when messages change. Host validation messages remain host-owned. Empty diagnostic translations fall back to the original message to keep native validation active.

Table expansion, saved views, editing, and virtualization remain opt-in. Use stable row IDs, preserve the host's query and workspace scope, and validate saved-view data before applying it. Virtualized DOM rows do not represent the full data set; use the documented row-position semantics and retain the manual assistive-technology limitations recorded in the compatibility guide.

The generic UI package has no Next or Supabase dependency. Import auth server functions from `@evenkit/auth-next/server` only in server code, and use the explicit client, policy, or paths entry points for their documented boundaries. Production storage and durable-data examples remain application/provider integrations; configure their environment and authorization policies before using them against a service. The optional form integration example does not make its form library a required UI dependency.

Before updating a consumer, review its actual candidate tarballs with the existing independent Vite/Next checks, then run the consumer's form, portal, authentication, and stylesheet-order checks. The [compatibility record](https://github.com/blockconsult-org/evenkit/blob/main/docs/compatibility.md) lists tested environments and manual-device gaps. The selected internal distribution terms apply to these tarballs. The recorded checks establish the exercised consumer configurations; they do not establish compatibility with every host application or public publication.
