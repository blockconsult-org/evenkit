import { expect, test } from "@playwright/test";

test("Evenkit policies are local, addressable and usable without writing browser data", async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy policy" }).click();
  await expect(page).toHaveURL(/\/#privacy$/);
  const main = page.getByRole("main");
  await expect(main).toBeFocused();
  await expect(main).toContainText("Vercel");
  await expect(main.getByRole("link", { name: "info@blockconsult.org" }).first()).toHaveAttribute("href", "mailto:info@blockconsult.org");
  const nav = page.getByRole("navigation", { name: "Site information" });
  await nav.getByRole("link", { name: "Legal notice" }).click();
  await expect(page).toHaveTitle("Legal notice · Evenkit");
  await expect(main).toContainText("CHE-324.960.381");
  await expect(main.getByRole("link", { name: "Evenkit source on GitHub" })).toHaveAttribute("href", "https://github.com/blockconsult-org/evenkit");
  await page.goBack();
  await expect(nav.getByRole("link", { name: "Privacy policy" })).toHaveAttribute("aria-current", "page");
  await page.goto("/#buttons");
  await expect(page.locator("#catalog-main")).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "Cookie policy" }).click();
  await page.reload();
  await expect(main.getByRole("heading", { name: "Cookie policy", exact: true })).toBeVisible();
  await expect(main.getByText("Nothing saved")).toHaveCount(2);
  await page.getByRole("link", { name: "Back to top" }).click();
  await expect(main.getByRole("heading", { level: 1 })).toBeInViewport();
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  expect(await context.cookies()).toHaveLength(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("settings and example data can be cleared independently after confirmation", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/#cookie-policy");
  const reset = page.getByRole("main").getByRole("button", { name: "Reset preferences" });
  const remove = page.getByRole("main").getByRole("button", { name: "Delete example data" });
  await expect(reset).toBeDisabled();
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(reset).toBeEnabled();
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(["evenkit.catalog.appearance"]);
  await page.evaluate(() => {
    localStorage.setItem("project-kit.catalog.theme", "grove");
    localStorage.setItem("evenkit.catalog.sidebar", "collapsed");
    localStorage.setItem("evenkit.catalog.document-editor.saved", "Sample");
    localStorage.setItem("evenkit.catalog.workspace.draft:readme", "Draft");
    localStorage.setItem('evenkit.table-views:[1,"studio","catalog-user","editor","project-directory","1"]', "View");
    localStorage.setItem("unrelated", "keep");
    localStorage.setItem("evenkit.other", "keep");
  });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-kit-mode", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-kit-theme", "grove");
  await expect(remove).toBeEnabled();
  const dialog = page.getByRole("dialog");
  await remove.click();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.length)).toBe(8);
  await reset.click();
  await dialog.getByRole("button", { name: "Reset preferences" }).click();
  await expect(page.getByText("Site preferences reset.")).toBeVisible();
  await expect(reset).toBeDisabled();
  await expect(page.locator("html")).not.toHaveAttribute("data-kit-mode", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-kit-theme", "neutral");
  expect(await page.evaluate(() => localStorage.getItem("evenkit.catalog.document-editor.saved"))).toBe("Sample");
  await remove.click();
  await dialog.getByRole("button", { name: "Delete example data" }).click();
  await expect(page.getByText("Saved example data deleted.")).toBeVisible();
  await expect(remove).toBeDisabled();
  expect(await page.evaluate(() => Object.keys(localStorage).sort())).toEqual(["evenkit.other", "unrelated"]);
});

test("the cookie policy and catalog stay usable when storage is blocked", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new DOMException("Blocked", "SecurityError"); },
  }));
  await page.goto("/#cookie-policy");
  await expect(page.getByText("Storage unavailable")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Delete example data" })).toBeDisabled();
  await page.getByRole("link", { name: "Open catalog", exact: true }).click();
  await expect(page.locator("#catalog-main")).toBeVisible();
  await page.getByRole("button", { name: "Minimise sidebar" }).click();
  await expect(page.getByRole("button", { name: "Hide sidebar" })).toBeVisible();
});
