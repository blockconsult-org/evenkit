import type { Page } from "@playwright/test";

// Keep a simulated request pending while the test changes language. The test
// advances time explicitly once it has checked the translated pending state.
export async function pausePendingClock(page: Page) {
  await page.clock.install({ time: new Date("2026-10-25T08:00:00Z") });
  await page.clock.pauseAt(new Date("2026-10-25T09:00:00Z"));
}
