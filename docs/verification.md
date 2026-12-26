# Catalog verification

The default catalog command still runs the full Chromium suite. The compatibility and visual configurations are separate so their servers, reports and baselines cannot overwrite the default run.

## Browser compatibility

Build the packages and catalog first, then install the browser versions matched to the lockfile:

```sh
npx --no-install playwright install firefox webkit
npx --no-install playwright test -c playwright.compat.config.ts
```

The compatibility configuration runs every existing catalog browser test in Firefox and WebKit by default. `EVENKIT_COMPAT_SCOPE=critical` selects shared fields, buttons, select menus, dialogs, navigation, tables and their expanded workflows, field lifecycle behavior, new editing controls, localization, form integration and the dynamic priority-catalog matrix. That matrix loads every inventory-mapped route at four widths and checks all eight theme palettes in both appearances. A critical run is a defined subset; it is not evidence that the full browser suite passed.

The compatibility server uses port 5596; override it with `EVENKIT_COMPAT_PORT`. `EVENKIT_CATALOG_FIXTURE` can point at a copied production catalog directory. This allows an isolated check to keep using one build while another task rebuilds the source. The server never builds or modifies that directory. Reports and failure traces go to `.artifacts/catalog-compat-*`.

The critical scope includes every `localized-*.spec.ts` family plus authentication, application, shell and copied registry block localization journeys. These protect translated form validation, async status changes, portal direction, navigation focus and retained drafts. They reuse the compatibility jobs; no additional gate or server is introduced.

Platform settings matter for local runs. macOS WebKit follows the operating system's keyboard-navigation setting, and Safari does not focus buttons on pointer activation in the same way as Chromium. Keep focus assertions intact and record the tested platform; a Linux CI pass does not claim that every macOS setting was exercised. See the [Playwright keyboard-navigation report](https://github.com/microsoft/playwright/issues/41808) and [WebKit pointer-focus behavior](https://bugs.webkit.org/show_bug.cgi?id=229895).

## Visual comparisons

Six locator screenshots cover field validation, dark button variants, narrow inline-edit errors with square corners, narrow repeatable-row validation, an invalid theme draft retaining its last valid preview, and a narrow portalled dialog. They are build-phase regression coverage. They do not replace the later complete design review or manual device and screen-reader checks.

The visual configuration requires Linux arm64, matching CI's `ubuntu-24.04-arm` runner. Run it inside the image recorded in `scripts/verification/renderer.json`: Playwright 1.64.1 on Ubuntu Noble, pinned by image digest. macOS or Linux amd64 screenshots are not interchangeable with these baselines. The lockfile fixes Playwright and Chromium versions. Tests fix viewport, pixel density, locale, timezone, date and appearance, wait for fonts, reduce motion and hide the caret for capture. They use the real component fonts and layout and do not mask text or controls.

```sh
npx --no-install playwright test -c playwright.visual.config.ts
node scripts/verification/check-visual-guard.mjs
```

The visual server uses port 5597, overridable with `EVENKIT_VISUAL_PORT`. The comparison allows at most 40 changed pixels above a per-pixel color threshold of 0.2. Missing baselines fail; the default configuration never writes them. Failures retain the actual, expected and difference images along with a trace and JSON report.

To review an intentional visual change, generate candidate images in the same renderer using `--update-snapshots=all`, inspect every affected image, and rerun without snapshot updates. Review the baseline changes together with the implementation diff. Do not approve a screenshot because the test generated it successfully.

The visual-guard script first requires the unchanged button screenshot to pass. It then changes button padding only in the test page and requires a failed comparison with a difference image. A server failure, missing baseline or unrelated test failure cannot satisfy this proof. The script leaves component source and approved baselines untouched and writes its evidence to `.artifacts/visual-guard/`.

## Copied examples and packed consumers

`npm run verify:examples` compiles every catalog usage example and registered block under strict TypeScript rules, including exact optional properties and side-effect imports. This catches examples that drift from public APIs even when their catalog previews still work.

`npm run verify:packages` packs built artifacts and installs them in independent Vite and Next applications. It checks package files, strict types, production builds, CSS delivery, server/client boundaries, hydration and representative browser flows. This checks published-artifact behavior that workspace imports can hide. It must run after package builds and Chromium installation. Its report and browser-failure evidence are retained under `.artifacts/package-*`.

## CI scope and evidence

The existing verification job retains its original gates and adds copied-example compilation and packed-consumer verification. Separate Firefox and WebKit jobs run the critical catalog scope on pull requests, pushes and merge groups. A manual workflow run can select `full` to run every catalog browser test in both engines. The reviewed-baseline job uses the pinned Linux arm64 image and runs both the six comparisons and the deliberate-regression proof. Each job retains timings, reports and failure artifacts for seven days.

The initial local baseline review passed all six comparisons in 5.5 seconds in the pinned Linux arm64 container. The guard then passed the unchanged case and detected the injected spacing change, retaining a difference image. These measurements cover browser execution with dependencies and catalog already built; they do not estimate cold runner setup or package builds. The initial baseline images were inspected individually, including narrow error states and the portalled dialog.

Hosted CI execution, local browser runs and screenshot review are separate evidence. Record the exact command, scope, platform and result; do not infer a hosted pass from a locally valid workflow file.
