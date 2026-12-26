import { expect, test } from "@playwright/test";

test("invalid number drafts survive language changes and read-only submits the authoritative value", async ({ page }) => {
  await page.goto("/#localization");
  const section = page.getByRole("region", { name: "Localized values examples", exact: true });
  const number = section.getByRole("spinbutton", { name: "Localized quantity", exact: true });
  await expect(number).toHaveValue("1.234,5");
  await number.fill("1,25");
  await number.press("Tab");
  await expect(section.getByText("Schritte von 0,5 ab 0 verwenden.", { exact: true })).toBeVisible();
  await section.getByRole("button", { name: "Use English values", exact: true }).click();
  await expect(number).toHaveValue("1,25");
  await expect(number).toHaveJSProperty("validationMessage", "Use increments of 0.5 from 0.");
  await section.getByRole("button", { name: "Make numeric value read only", exact: true }).click();
  await expect(number).toHaveValue("1,234.5");
  await section.getByRole("button", { name: "Submit localized values", exact: true }).click();
  await expect(section.getByRole("status", { name: "Submitted localized values", exact: true })).toHaveText("Quantity 1234.5; tags Alpha");
  await section.getByRole("button", { name: "Edit numeric value", exact: true }).click();
  await number.fill("2.5");
  await section.getByRole("button", { name: "Reset localized values", exact: true }).click();
  await expect(number).toHaveValue("1,234.5");
});

test("token notices retranslate while host errors and portaled selection direction are retained", async ({ page }) => {
  await page.goto("/#localization");
  const section = page.getByRole("region", { name: "Localized values examples", exact: true });
  const tags = section.getByRole("textbox", { name: "Localized tags", exact: true });
  await tags.fill("Alpha");
  await tags.press("Enter");
  await expect(section.getByText("Alpha ist bereits vorhanden.", { exact: true })).toBeVisible();
  await section.getByRole("button", { name: "Use English values", exact: true }).click();
  await expect(section.getByText("Alpha is already added.", { exact: true })).toBeVisible();
  await tags.fill("Blocked");
  await tags.press("Enter");
  await expect(section.getByText("Host rejects this value.", { exact: true })).toBeVisible();
  await section.getByRole("button", { name: "Use German values", exact: true }).click();
  await expect(section.getByText("Host rejects this value.", { exact: true })).toBeVisible();
  await section.getByRole("button", { name: "Reset localized values", exact: true }).click();
  await expect(tags).toHaveValue("");
  await section.getByRole("button", { name: "Optionen öffnen", exact: true }).click();
  await expect(page.locator(".pk-combobox-popup").filter({ hasText: "Support" })).toHaveAttribute("dir", "rtl");
  await page.keyboard.press("Escape");
});

test("calendar portals, range errors and keyboard movement follow explicit and inherited direction", async ({ page }) => {
  await page.goto("/#localization");
  const section = page.getByRole("region", { name: "Localized values examples", exact: true });
  await section.getByRole("button", { name: "Datum wählen, 19. Nov. 2026", exact: true }).click();
  const popup = page.getByRole("dialog", { name: "Datum wählen", exact: true });
  await expect(popup).toHaveAttribute("dir", "rtl");
  await expect(popup.getByRole("button", { name: "Donnerstag, 19. November 2026", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(popup.getByRole("button", { name: "Mittwoch, 18. November 2026", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  const explicit = section.getByRole("grid", { name: "Explicit LTR calendar, November 2026", exact: true });
  await explicit.getByRole("button", { name: "Donnerstag, 19. November 2026", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(explicit.getByRole("button", { name: "Freitag, 20. November 2026", exact: true })).toBeFocused();
  const native = section.getByRole("grid", { name: "Native RTL calendar, November 2026", exact: true });
  await native.getByRole("button", { name: "Thursday, November 19, 2026", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(native.getByRole("button", { name: "Wednesday, November 18, 2026", exact: true })).toBeFocused();
  await section.getByRole("button", { name: "Zeitraum wählen", exact: true }).click();
  const range = page.getByRole("dialog", { name: "Zeitraum wählen", exact: true });
  await range.getByRole("button", { name: "Samstag, 21. November 2026", exact: true }).click();
  await expect(range.getByRole("status")).toHaveText("Der Zeitraum enthält ein gesperrtes Datum.");
  // Keep the open range and its rejected selection while changing only the locale scope.
  await section.getByRole("button", { name: "Use English values", exact: true }).evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.getByRole("dialog", { name: "Choose date range", exact: true }).getByRole("status")).toHaveText("The range includes an unavailable date.");
  await page.keyboard.press("Escape");
  const time = section.getByRole("textbox", { name: "Localized time", exact: true });
  await time.fill("09:40");
  await time.press("Tab");
  await expect(time).toHaveJSProperty("validationMessage", "Use 15-minute intervals.");
  await section.getByRole("button", { name: "Use German values", exact: true }).click();
  await expect(time).toHaveValue("09:40");
  await expect(time).toHaveJSProperty("validationMessage", "Abstände von 15 Minuten verwenden.");
});
