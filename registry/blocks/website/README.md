# Editable website blocks

Copy this directory, including CSS and declaration files, into a React application using the local Evenkit packages. Load `@evenkit/tokens/css` and `@evenkit/ui/css` before rendering a block. Source modules import their own website styles.

Start with `WebsiteExample` or `ArticleExample` in [examples.tsx](./examples.tsx). Supply contact and newsletter handlers to `WebsiteExample`; each receives values and an abort signal. Replace the fictional content, illustration, routes and consent wording before adoption.

Import individual blocks directly when composing another page. They are editable application source, with no new exports in `@evenkit/ui`.

Contact and newsletter forms inherit `websiteContactForm` and `websiteNewsletterForm` messages from the surrounding `LocaleProvider`. `ArticleLayout` inherits `websiteArticle.contents`. Importing a block adds its typed namespace to `KitMessageCatalog`; copy its shared `form-types.ts` and submission hook with the form.

Existing `messages` props still work. A defined `labels` key wins over `messages`, then the nearest provider message, then the English default. `ArticleLayout.contentsLabel` remains the highest-priority override for the contents navigation. Heading, description, article sections, consent wording, and consent errors remain application content.

Validation stores invalid field identities, so language changes translate existing errors without clearing entered values. Submission status also stays semantic: pending, failure, and success feedback follow the current messages while the request continues. Raw transport exceptions remain hidden; supply safe failure copy through the form messages. Blank validation, consent, and failure diagnostics fall back to nonempty defaults. A nonempty host consent error stays authoritative.

Explicit `dir` wins over a configured provider direction and scopes the form or article's nested controls. Without either, native DOM direction continues to inherit. Article code samples remain LTR. The block does not infer direction from its locale, reset a draft when translations change, or translate application-owned content.

See [the adoption guide](../../../docs/website-blocks.md) for API contracts, keyboard behavior, heading levels, localization, form recovery and verification. [PROVENANCE.md](./PROVENANCE.md) records code and artwork origins.
