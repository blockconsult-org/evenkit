import { expect, test } from "@playwright/test";

test("the homepage and catalog share Block Consult attribution, policies and project links", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  const logo = footer.getByRole("img", { name: "Block Consult" });
  for (const [path, width] of [["#home", 1440], ["#catalog", 320]] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`/${path}`);
    await expect(page.locator(path === "#home" ? "#home-main" : "#catalog-main")).toBeVisible();
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toContainText("A service provided for free by Block Consult GmbH.");
    await expect(footer.getByRole("link", { name: "GitHub", exact: true })).toHaveAttribute("href", "https://github.com/blockconsult-org/evenkit");
    await expect(footer.getByRole("link", { name: "Block Consult", exact: true })).toHaveAttribute("href", "https://www.blockconsult.org/");
    for (const [name, slug] of [["Privacy policy", "privacy"], ["Cookie policy", "cookie-policy"], ["Legal notice", "legal"]] as const) {
      await expect(footer.getByRole("link", { name, exact: true })).toHaveAttribute("href", `#${slug}`);
    }
    await expect(logo).toHaveAttribute("src", "/blockconsult-logo-light.png");
    await logo.evaluate(image => (image as HTMLImageElement).decode());
    expect(await footer.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  }
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(logo).toHaveAttribute("src", "/blockconsult-logo.png");
  await logo.evaluate(image => (image as HTMLImageElement).decode());
});

test("homepage opens the catalog and preserves navigation history and deep links", async ({ page }) => {
  await page.goto("/");
  const home = page.locator("main#home-main");
  await expect(home).toBeVisible();
  await expect(page.getByRole("main")).toHaveCount(1);
  await page.getByRole("link", { name: "Browse components", exact: true }).click();
  await expect(page).toHaveURL(/\/#buttons$/);
  await expect(page.getByRole("heading", { name: "Buttons", exact: true })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Components", exact: true });
  await navigation.getByRole("button", { name: "Foundations", exact: true }).click();
  await navigation.getByRole("link", { name: "Design tokens", exact: true }).click();
  await expect(page).toHaveURL(/\/#tokens$/);
  await expect(page.getByRole("heading", { name: "Design tokens", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Evenkit home", exact: true }).click();
  await expect(page).toHaveURL(/\/#home$/);
  await expect(home).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/#tokens$/);
  await expect(page.getByRole("heading", { name: "Design tokens", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/#buttons$/);
  await expect(page.getByRole("heading", { name: "Buttons", exact: true })).toBeVisible();
  await page.goBack();
  await expect(home).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("heading", { name: "Buttons", exact: true })).toBeVisible();
  await page.goto("/#themes");
  await expect(page.getByRole("heading", { name: "Themes", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Themes", exact: true })).toBeVisible();
  await page.goto("/#home-start");
  await expect(home).toBeVisible();
  await expect(page.locator("#home-start")).toBeInViewport();
  await page.goto("/#home");
  await page.reload();
  await expect(home).toBeVisible();
});

test("homepage and catalog share theme and appearance preferences", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const ocean = page.getByRole("button", { name: "Apply Ocean", exact: true });
  await ocean.focus();
  await ocean.press("Enter");
  await expect(ocean).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveAttribute("data-kit-theme", "ocean");
  await page.getByRole("button", { name: "Switch to dark mode", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-kit-mode", "dark");
  await page.getByRole("link", { name: "Browse components", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Theme", exact: true })).toHaveText("Ocean");
  await expect(page.getByRole("button", { name: "Switch to light mode", exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Theme", exact: true }).click();
  await page.getByRole("option", { name: "Linen", exact: true }).click();
  await page.getByRole("link", { name: "Evenkit home", exact: true }).click();
  await expect(page.getByRole("button", { name: "Apply Linen", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByRole("button", { name: "Apply Linen", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveAttribute("data-kit-mode", "dark");
});

test("homepage catalog search opens by shortcut, recovers from empty results and follows deep links", async ({ page }) => {
  await page.goto("/");
  const searchButton = page.getByRole("button", { name: "Search catalog" });
  await searchButton.focus();
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search catalog" });
  const search = dialog.getByRole("searchbox", { name: "Find an example" });
  await expect(search).toBeFocused();
  await search.fill("no-such-component");
  await expect(dialog.getByText("No results. Try another search.")).toBeVisible();
  await search.press("Escape");
  await expect(searchButton).toBeFocused();
  await searchButton.click();
  await search.fill("data table");
  await expect(dialog.getByRole("link", { name: "Data table", exact: true })).toHaveAttribute("href", "#data-table");
  await search.press("Enter");
  await expect(page).toHaveURL(/#data-table$/);
  await expect(page.getByRole("heading", { name: "Data table", exact: true })).toBeVisible();
});

test("playground controls work locally and keep their state when the palette changes", async ({ page }) => {
  await page.goto("/#home-themes");
  const playground = page.getByRole("region", { name: "Live playground" });
  await playground.getByRole("combobox", { name: "Reporting period" }).click();
  await page.getByRole("option", { name: "Last 7 days" }).click();
  await expect(playground.getByText("6,418")).toBeVisible();
  await playground.getByRole("checkbox", { name: "Check keyboard navigation" }).check();
  await expect(playground.getByRole("progressbar")).toHaveAttribute("value", "3");
  const project = playground.getByRole("textbox", { name: "Project name" });
  await project.fill("   ");
  await playground.getByRole("button", { name: "Create project" }).click();
  await expect(project).toBeFocused();
  await expect(playground.getByText("Enter a project name.")).toBeVisible();
  await project.fill("New storefront");
  await playground.getByRole("combobox", { name: "Visibility" }).click();
  await page.getByRole("option", { name: "Only me" }).click();
  await playground.getByRole("button", { name: "Create project" }).click();
  await playground.getByRole("button", { name: "Apply Grove" }).click();
  await expect(playground.getByText("New storefront created in this preview.")).toBeVisible();
  await expect(playground.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "3 of 3");
  await expect(playground.getByRole("combobox", { name: "Reporting period" })).toHaveText("Last 7 days");
});

test("mobile navigation reaches setup, where the theme example copies the current settings", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => { document.documentElement.dataset.copied = text; } },
    });
  });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.click();
  await page.getByRole("menuitem", { name: "Themes" }).click();
  await expect(page.locator("#home-themes-title")).toBeInViewport();
  await page.getByRole("button", { name: "Apply Ocean" }).click();
  await page.getByRole("combobox", { name: "Corner style" }).click();
  await page.getByRole("option", { name: "Square" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-kit-shape", "square");
  await menu.click();
  await page.getByRole("menuitem", { name: "Get started" }).click();
  await expect(page.locator("#home-start-title")).toBeInViewport();
  await page.getByRole("tab", { name: "Theme" }).click();
  const panel = page.getByRole("tabpanel", { name: "Theme" });
  await expect(panel).toContainText('data-kit-theme="ocean"');
  await expect(panel).toContainText('data-kit-mode="dark"');
  await expect(panel).toContainText('data-kit-shape="square"');
  await panel.getByRole("button", { name: "Copy code" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-copied", await panel.locator("code").innerText());
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.getByRole("link", { name: "Back to top" }).click();
  await expect(page.locator("#home-title")).toBeInViewport();
});

test("long usage examples expand by keyboard and reset when browsing to another entry", async ({ page }) => {
  await page.goto("/#dashboard");
  const code = page.getByRole("region", { name: "Usage example", exact: true });
  const expand = code.getByRole("button", { name: "Expand example", exact: true });
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  const source = await code.locator("code").textContent();
  const compactHeight = await code.locator("pre").evaluate(element => element.clientHeight);
  await expand.focus();
  await expand.press("Enter");
  const collapse = code.getByRole("button", { name: "Collapse example", exact: true });
  await expect(collapse).toBeFocused();
  await expect(collapse).toHaveAttribute("aria-expanded", "true");
  expect(await code.locator("pre").evaluate(element => element.clientHeight)).toBeGreaterThan(compactHeight);
  await expect(code.locator("code")).toHaveText(source ?? "");
  await page.evaluate(() => { window.location.hash = "settings-layout"; });
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await expect(code.locator("pre")).toHaveAttribute("tabindex", "0");
});
