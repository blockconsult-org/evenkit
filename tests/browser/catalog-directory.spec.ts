import { expect, test } from "@playwright/test";
import { entries } from "../../apps/catalog/src/catalog-data.js";
import { catalogSections } from "../../apps/catalog/src/catalog-navigation.js";

test("the overview and alphabetical index cover the same catalog without duplicates", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Open catalog", exact: true }).click();
  await expect(page).toHaveURL(/#catalog$/);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "Component catalog", exact: true })).toBeVisible();
  const sections = main.locator(".catalog-card");
  await expect(sections).toHaveCount(catalogSections.length);
  expect(await sections.evaluateAll(links => links.map(link => link.getAttribute("href"))))
    .toEqual(catalogSections.map(group => `#catalog-${group.id}`));
  const ids = entries.map(entry => entry.id).sort();
  expect(catalogSections.flatMap(group => group.entryIds).sort()).toEqual(ids);

  await main.getByRole("link", { name: "A–Z" }).click();
  await expect(page).toHaveURL(/#catalog-all$/);
  const links = main.locator(".catalog-alphabet a");
  await expect(links).toHaveCount(entries.length);
  expect(await links.evaluateAll(items => items.map(link => link.getAttribute("href")?.slice(1)).sort())).toEqual(ids);
  await main.getByRole("link", { name: "Buttons", exact: true }).click();
  await expect(page).toHaveURL(/#buttons$/);
  await page.goBack();
  await expect(main.getByRole("link", { name: "A–Z" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Evenkit home" }).click();
  await expect(page.locator("#home-title")).toBeVisible();
});

test("section pages, breadcrumbs, copy link and adjacent examples follow catalog order", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (url: string) => { document.documentElement.dataset.link = url; } },
    });
  });
  await page.goto("/#catalog");
  const main = page.getByRole("main");
  await main.getByRole("link", { name: /Actions & selection/ }).click();
  await expect(page).toHaveURL(/#catalog-actions$/);
  await page.reload();
  await main.getByRole("link", { name: "Buttons", exact: true }).click();
  await expect(page).toHaveURL(/#buttons$/);
  await main.getByRole("button", { name: "Copy example link" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-link", page.url());
  await main.getByRole("link", { name: "Next example, Button group" }).click();
  await expect(page).toHaveURL(/#button-group$/);
  await main.getByRole("navigation", { name: "More examples" }).getByRole("link", { name: /Previous/ }).click();
  await expect(page).toHaveURL(/#buttons$/);
  const trail = main.getByRole("navigation", { name: "Breadcrumb" });
  await trail.getByRole("link", { name: "Actions & selection" }).click();
  await expect(page).toHaveURL(/#catalog-actions$/);
  await trail.getByRole("link", { name: "Catalog" }).click();
  await expect(page).toHaveURL(/#catalog$/);
});

test("keyboard search ranks names, supports multiple words and restores the current page", async ({ page }) => {
  await page.goto("/#catalog");
  const search = page.getByRole("searchbox", { name: "Search components" });
  await expect(search).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(search).toBeFocused();
  await search.fill("data table");
  const results = page.locator(".catalog-results");
  const first = results.getByRole("link").first();
  await expect(first).toHaveAttribute("href", "#data-table");
  await search.press("ArrowDown");
  await expect(first).toBeFocused();
  await first.press("ArrowDown");
  await expect(results.getByRole("link").nth(1)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search).toBeFocused();
  await expect(page.locator(".catalog-sections")).toBeVisible();
  await search.fill("table remote");
  await search.press("Enter");
  await expect(page).toHaveURL(/#remote-data-table$/);
  await expect(search).toHaveValue("");
  await search.fill("remote-data-table");
  await first.click();
  await expect(search).toHaveValue("");
  await expect(page.locator(".catalog-title-row h1")).toHaveText("Remote data table");
});

test("mobile users can search outside the drawer and reset expanded sections inside it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/#catalog");
  await page.getByRole("searchbox", { name: "Search components" }).fill("buttons");
  await page.getByRole("main").getByRole("link", { name: "Buttons", exact: true }).click();
  await expect(page).toHaveURL(/#buttons$/);
  await page.getByRole("button", { name: "Open navigation", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Components" });
  await drawer.getByRole("button", { name: "Collapse all sections" }).click();
  await expect(drawer.getByRole("navigation").getByRole("link")).toHaveCount(0);
  await drawer.getByRole("button", { name: "Expand all sections" }).click();
  await expect(drawer.getByRole("navigation").getByRole("link")).toHaveCount(entries.length);
  await drawer.getByRole("link", { name: /Overview/ }).click();
  await expect(drawer).not.toBeVisible();
  await expect(page).toHaveURL(/#catalog$/);
  await page.getByRole("main").getByRole("link", { name: /Workspaces/ }).click();
  await expect(page).toHaveURL(/#catalog-workspace$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
