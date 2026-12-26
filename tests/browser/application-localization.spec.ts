import { expect, test } from "@playwright/test";

test("host locale changes preserve command query, request identity and focused default-group items", async ({ page }) => {
  await page.goto("/#command-palette");
  await page.getByRole("button", { name: "Open search", exact: true }).click();
  const dialog = page.locator(".pk-command-palette");
  const input = dialog.getByRole("searchbox");
  await input.fill("project");
  await expect(dialog.locator(".pk-command-status")).toHaveText("Searching…");
  // A host can change its locale while a modal owns focus. Dispatch the host control
  // directly; this assertion does not pretend the background button is pointer-accessible.
  await page.getByRole("button", { name: "Deutsch", exact: true, includeHidden: true }).dispatchEvent("click");
  await expect(dialog.getByRole("heading", { name: "Suche und Befehle", exact: true })).toBeVisible();
  await expect(input).toHaveValue("project");
  await expect(input).toBeFocused();
  await expect(dialog.locator(".pk-command-status")).toHaveText("3 Ergebnisse");
  const requests = await page.locator(".command-preview-request-count").textContent();
  const report = dialog.getByRole("button", { name: /^Prepare project report/ });
  await report.focus();
  await report.evaluate(node => node.setAttribute("data-kept-focus", "true"));
  await page.getByRole("button", { name: "العربية", exact: true, includeHidden: true }).dispatchEvent("click");
  await expect(dialog).toHaveAttribute("dir", "rtl");
  await expect(report).toBeFocused();
  await expect(report).toHaveAttribute("data-kept-focus", "true");
  await expect(dialog.getByRole("heading", { name: "الأوامر", exact: true })).toBeVisible();
  await expect(page.locator(".command-preview-request-count")).toHaveText(requests ?? "");
  expect(await dialog.locator(".pk-command-link-icon").first().evaluate(node => getComputedStyle(node).transform)).toBe("matrix(-1, 0, 0, 1, 0, 0)");
});

test("generic command failures retranslate and retry keeps focus on the search field", async ({ page }) => {
  await page.goto("/#command-palette");
  await page.getByRole("checkbox", { name: "Fail with default feedback", exact: true }).check();
  await page.getByRole("button", { name: "Open search", exact: true }).click();
  const dialog = page.locator(".pk-command-palette");
  await expect(dialog.getByRole("alert")).toContainText("Search could not be completed.");
  const requests = await page.locator(".command-preview-request-count").textContent();
  await page.getByRole("button", { name: "Deutsch", exact: true, includeHidden: true }).dispatchEvent("click");
  await expect(dialog.getByRole("alert")).toContainText("Die Suche konnte nicht abgeschlossen werden.");
  await expect(page.locator(".command-preview-request-count")).toHaveText(requests ?? "");
  await dialog.getByRole("button", { name: "Erneut versuchen", exact: true }).click();
  await expect(dialog.getByRole("searchbox", { name: "Befehle suchen", exact: true })).toBeFocused();
  await expect(dialog.locator(".pk-command-status")).toHaveText("5 Ergebnisse");
});

test("step locale changes preserve progress and format markers without replacing host step names", async ({ page }) => {
  await page.goto("/#step-indicator");
  const progress = page.getByRole("navigation", { name: "Workspace setup steps", exact: true });
  await page.getByRole("button", { name: "Deutsch", exact: true }).click();
  await expect(progress.locator('[aria-current="step"]')).toContainText("Preferences");
  await expect(progress.locator('[aria-current="step"]')).toContainText("Aktueller Schritt");
  await progress.getByRole("button", { name: /Workspace Abgeschlossen/ }).click();
  await page.getByRole("button", { name: "العربية", exact: true }).click();
  await expect(progress.locator('[aria-current="step"]')).toContainText("Workspace");
  await expect(progress.locator('[aria-current="step"]')).toContainText("الخطوة الحالية");
  await expect(progress.locator('[aria-current="step"] .pk-step-marker')).toHaveText("١");
  await expect(progress).toHaveAttribute("dir", "rtl");
});
