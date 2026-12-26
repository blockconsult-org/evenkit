import { expect, test } from "@playwright/test";

test("scoped form labels reach choice portals and explicit direction controls keyboard order", async ({ page }) => {
  await page.goto("/#localization");
  const region = page.getByRole("region", { name: "Localized form examples", exact: true });
  await expect(region.getByRole("button", { name: "Suche löschen", exact: true })).toBeVisible();
  await expect(region.getByRole("button", { name: "Passwort anzeigen", exact: true })).toBeVisible();
  const rtl = region.getByRole("combobox", { name: "RTL choice", exact: true });
  await rtl.fill("Missing");
  await expect(page.getByText("Keine passende Auswahl.", { exact: true })).toBeVisible();
  await expect(page.locator(".pk-combobox-popup[data-open]")).toHaveAttribute("dir", "rtl");
  await rtl.press("Escape");
  const ltr = region.getByRole("combobox", { name: "Local LTR choice", exact: true });
  await ltr.fill("Missing");
  await expect(page.getByText("Keine passende Auswahl.", { exact: true })).toBeVisible();
  await expect(page.locator(".pk-combobox-popup[data-open]")).toHaveAttribute("dir", "ltr");
  await ltr.press("Escape");
  await region.getByRole("radio", { name: "Alpha", exact: true }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(region.getByRole("radio", { name: "Beta", exact: true })).toBeChecked();
  await region.getByRole("radio", { name: "First", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(region.getByRole("radio", { name: "Second", exact: true })).toBeChecked();
});

test("OTP validation and pending copy announcements follow a language switch", async ({ page }) => {
  await page.goto("/#localization");
  const region = page.getByRole("region", { name: "Localized form examples", exact: true });
  const form = region.getByRole("form", { name: "Localized code form", exact: true });
  await form.getByRole("button", { name: "Check access code", exact: true }).click();
  await expect(form.getByRole("alert")).toHaveText("Geben Sie einen 4-stelligen Code ein.");
  await expect(form.getByRole("textbox")).toHaveAttribute("dir", "ltr");
  await page.clock.install({ time: new Date("2026-10-25T08:00:00Z") });
  await page.clock.pauseAt(new Date("2026-10-25T09:00:00Z"));
  await region.getByRole("button", { name: "Kopieren", exact: true }).click();
  await expect(region.getByText("Wird kopiert…", { exact: true })).toBeVisible();
  await region.getByRole("button", { name: "Use English form labels", exact: true }).click();
  await expect(form.getByRole("alert")).toHaveText("Enter a 4-digit code.");
  await expect(region.getByText("Copying…", { exact: true })).toBeVisible();
  await page.clock.runFor(1000);
  await expect(region.getByText("Copied to clipboard.", { exact: true })).toBeVisible();
});

test("a pointer reset cancelled by React preserves a native choice error", async ({ page }) => {
  await page.goto("/#localization");
  const form = page.getByRole("form", { name: "Cancelled native choice reset", exact: true });
  await form.getByRole("button", { name: "Check consent", exact: true }).click();
  const alert = form.getByRole("alert");
  await expect(alert).toBeVisible();
  const message = await alert.textContent();
  expect(message).toBeTruthy();
  await form.getByRole("button", { name: "Reset consent", exact: true }).click();
  await expect(alert).toHaveText(message!);
  await expect(form.getByRole("checkbox", { name: "Required consent", exact: true })).not.toBeChecked();
  await form.getByRole("button", { name: "Allow consent reset", exact: true }).click();
  await form.getByRole("button", { name: "Reset consent", exact: true }).click();
  await expect(alert).toHaveCount(0);
});

test("slider formatting, structured errors and RTL keys respect scope and instance overrides", async ({ page }) => {
  await page.goto("/#localization");
  const amount = page.locator(".pk-slider-field").and(page.getByRole("group", { name: "Localized amount", exact: true }));
  const input = amount.getByRole("textbox", { name: "Wert", exact: true });
  await expect(input).toHaveValue("1,25");
  await amount.getByRole("slider").focus();
  await page.keyboard.press("ArrowLeft");
  await expect(input).toHaveValue("1,5");
  await input.fill("6");
  await input.press("Tab");
  await expect(amount.getByRole("alert")).toHaveText("Höchstens 5.");
  const local = page.locator(".pk-slider-field").and(page.getByRole("group", { name: "Local amount", exact: true }));
  await expect(local).toHaveAttribute("dir", "ltr");
  const localInput = local.getByRole("textbox", { name: "Local value", exact: true });
  await expect(localInput).toHaveValue("1.25");
  await localInput.fill("6");
  await localInput.press("Tab");
  await expect(local.getByRole("alert")).toHaveText("Local numeric error");
  const blank = page.locator(".pk-slider-field").and(page.getByRole("group", { name: "Blank diagnostic amount", exact: true }));
  const blankInput = blank.getByRole("textbox", { name: "Wert", exact: true });
  await blankInput.fill("6");
  await blankInput.press("Tab");
  await expect(blank.getByRole("alert")).toHaveText("Enter 5 or less.");
  await expect(blank.locator('input[name="blankDiagnostic"]')).toHaveValue("");
  expect(await blankInput.evaluate(node => (node as HTMLInputElement).validity.valid)).toBe(false);
  await blankInput.fill("");
  await blankInput.press("Tab");
  await expect(blank.getByRole("alert")).toHaveText("Enter a value.");
  expect(await blankInput.evaluate(node => (node as HTMLInputElement).validity.valid)).toBe(false);
});


test("native direction inherits without a provider and explicit compound scopes retain drafts", async ({ page }) => {
  await page.goto("/#localization");
  const region = page.getByRole("region", { name: "Direction inheritance examples", exact: true });
  const native = region.getByRole("textbox", { name: "Native inherited name", exact: true });
  await expect(native).not.toHaveAttribute("dir");
  await expect(native).toHaveCSS("direction", "rtl");
  await expect(region.getByRole("checkbox", { name: "Native inherited choice", exact: true })).toHaveCSS("direction", "rtl");
  const scoped = region.getByRole("textbox", { name: "Scoped inherited name", exact: true });
  await expect(scoped).toHaveCSS("direction", "rtl");
  await scoped.fill("Retained draft");
  await region.getByRole("button", { name: "Change group direction", exact: true }).click();
  await expect(scoped).toHaveCSS("direction", "ltr");
  await expect(scoped).toHaveValue("Retained draft");
  await expect(region.getByRole("checkbox", { name: "Nested RTL choice", exact: true })).toHaveCSS("direction", "rtl");
  const automatic = region.getByRole("textbox", { name: "تسمية تلقائية", exact: true });
  await expect(automatic).not.toHaveAttribute("dir");
  await expect(automatic).toHaveCSS("direction", "rtl");
});
