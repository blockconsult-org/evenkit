import { defineConfig, devices } from "@playwright/test";
import { catalogServer } from "./tests/verification/catalog-server.js";

const scope = process.env.EVENKIT_COMPAT_SCOPE ?? "full";
if (scope !== "full" && scope !== "critical") throw new Error("EVENKIT_COMPAT_SCOPE must be full or critical.");
const catalog = catalogServer("EVENKIT_COMPAT_PORT", 5596);
const critical = [
  "button", "field", "select", "dialog", "navigation", "data-table", "field-lifecycle-host",
  "inline-edit", "repeatable-fields", "extra-controls", "slider-field", "theme-builder", "priority-catalog",
  "table-expansion", "form-integration", "localization",
  "auth-localization", "application-localization", "shell-localization", "registry-block-localization",
];

export default defineConfig({
  testDir: "./tests/browser",
  ...(scope === "critical" ? { testMatch: [...critical.map(name => `**/${name}.spec.ts`), "**/localized-*.spec.ts"] } : {}),
  forbidOnly: !!process.env.CI,
  globalTimeout: process.env.CI ? 25 * 60_000 : 0,
  fullyParallel: false,
  workers: process.env.CI ? 2 : 1,
  timeout: 45_000,
  outputDir: process.env.EVENKIT_COMPAT_OUTPUT ?? ".artifacts/catalog-compat-results",
  reporter: [["line"], ["json", { outputFile: process.env.EVENKIT_COMPAT_REPORT ?? ".artifacts/catalog-compat-report.json" }]],
  use: { baseURL: catalog.url, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: catalog.webServer,
});
