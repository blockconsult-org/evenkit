import { expect, test } from "@playwright/test";

test("pricing fallback and saved outcomes retranslate without losing the selected interval", async ({ page }) => {
  await page.goto("/#localization");
  const section = page.getByRole("region", { name: "Localized website examples", exact: true });
  const pricing = section.getByRole("region", { name: "Localized plans", exact: true });
  await pricing.getByRole("radio", { name: "Jährlich", exact: true }).check();
  await pricing.getByRole("button", { name: "Team wählen", exact: true }).click();
  await expect(pricing.getByRole("alert")).toHaveText("Auswahl fehlgeschlagen. Erneut versuchen.");
  await section.getByRole("button", { name: "Use English website", exact: true }).click();
  await expect(pricing.getByRole("alert")).toHaveText("The plan could not be selected. Try again.");
  await expect(pricing.getByRole("radio", { name: "Yearly", exact: true })).toBeChecked();
  await pricing.getByRole("button", { name: "Choose Team", exact: true }).click();
  await expect(pricing.getByRole("status")).toHaveText("Team selected. Your selection has been saved.");
  await section.getByRole("button", { name: "Use German website", exact: true }).click();
  await expect(pricing.getByRole("status")).toHaveText("Team: Auswahl gespeichert.");
  await expect(pricing.getByText("Jährlich ausgewählt", { exact: true })).toBeVisible();
  await expect(pricing.getByText("€240 / year", { exact: true })).toBeVisible();
});

test("resource filtering, pagination and actions retain host content across language changes", async ({ page }) => {
  await page.goto("/#localization");
  const section = page.getByRole("region", { name: "Localized website examples", exact: true });
  const resources = section.getByRole("region", { name: "Localized resources", exact: true });
  await resources.getByRole("combobox", { name: "Kategorie", exact: true }).selectOption("Guides");
  await expect(resources.getByRole("status")).toHaveText("2 Ergebnisse in Guides");
  await resources.getByRole("button", { name: "Nächste Seite", exact: true }).click();
  await expect(resources.getByRole("heading", { name: "Other guide", exact: true })).toBeVisible();
  await section.getByRole("button", { name: "Use English website", exact: true }).click();
  await expect(resources.getByRole("status")).toHaveText("2 results in Guides");
  await expect(resources.getByText("Page 2 of 2", { exact: true })).toBeVisible();
  await resources.getByRole("button", { name: "Read Other guide", exact: true }).click();
  await expect(section.getByRole("status", { name: "Opened website article", exact: true })).toHaveText("Other guide");
  await resources.getByRole("searchbox", { name: "Search resources", exact: true }).fill("not-found");
  await expect(resources.getByText("No resources match these filters.", { exact: true })).toBeVisible();
  await resources.getByRole("button", { name: "Clear resource filters", exact: true }).click();
  await expect(resources.getByRole("searchbox", { name: "Search resources", exact: true })).toBeFocused();
  await expect(resources.getByRole("status")).toHaveText("3 results");
});

test("gallery dialog inherits scope and explicit direction controls arrow navigation", async ({ page }) => {
  await page.goto("/#localization");
  const section = page.getByRole("region", { name: "Localized website examples", exact: true });
  const trigger = section.getByRole("button", { name: "First sample ansehen", exact: true });
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "First sample", exact: true })).toHaveAttribute("dir", "rtl");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("dialog", { name: "Third sample", exact: true }).getByRole("status")).toHaveText("3 von 3");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await section.getByRole("button", { name: "Use LTR gallery", exact: true }).click();
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "First sample", exact: true })).toHaveAttribute("dir", "ltr");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("dialog", { name: "Second sample", exact: true }).getByRole("status")).toHaveText("2 von 3");
});
