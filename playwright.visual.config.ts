import { defineConfig, devices } from "@playwright/test";
import { catalogServer } from "./tests/verification/catalog-server.js";

if (process.platform !== "linux" || process.arch !== "arm64") throw new Error("Visual baselines require the pinned Linux arm64 Playwright renderer. See docs/verification.md.");
const catalog = catalogServer("EVENKIT_VISUAL_PORT", 5597);

export default defineConfig({
  testDir: "./tests/visual",
  testMatch: "scenarios.spec.ts",
  forbidOnly: !!process.env.CI,
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  globalTimeout: 5 * 60_000,
  outputDir: process.env.EVENKIT_VISUAL_OUTPUT ?? ".artifacts/visual-results",
  reporter: [["line"], ["json", { outputFile: process.env.EVENKIT_VISUAL_REPORT ?? ".artifacts/visual-report.json" }]],
  snapshotPathTemplate: "{testDir}/baselines/linux-arm64-chromium/{arg}{ext}",
  updateSnapshots: "none",
  expect: { toHaveScreenshot: { animations: "disabled", caret: "hide", scale: "css", threshold: 0.2, maxDiffPixels: 40 } },
  use: {
    ...devices["Desktop Chrome"], baseURL: catalog.url, viewport: { width: 1440, height: 1600 },
    locale: "en-US", timezoneId: "UTC", reducedMotion: "reduce", colorScheme: "light", deviceScaleFactor: 1,
    trace: "retain-on-failure", screenshot: "only-on-failure",
  },
  projects: [{ name: "linux-chromium" }],
  webServer: catalog.webServer,
});
