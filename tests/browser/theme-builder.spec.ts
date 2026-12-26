import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { createBrandCss, themes, themeNames, validateBrand, type Brand } from "@evenkit/tokens";

async function choose(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

function rgb(hex: string) {
  const fullHex = /^#[0-9a-f]{3}$/i.test(hex) ? `#${[...hex.slice(1)].map(character => character.repeat(2)).join("")}` : hex;
  return `rgb(${[1, 3, 5].map(offset => Number.parseInt(fullHex.slice(offset, offset + 2), 16)).join(", ")})`;
}

async function hostState(page: Page) {
  return page.evaluate(() => ({
    theme: document.documentElement.getAttribute("data-kit-theme"),
    mode: document.documentElement.getAttribute("data-kit-mode"),
    shape: document.documentElement.getAttribute("data-kit-shape"),
    style: document.documentElement.style.cssText,
    preferences: { ...localStorage },
  }));
}

test("theme builder retains invalid drafts, validates hidden appearances and repairs exports", async ({ page }) => {
  await page.goto("/#theme-builder");
  const builder = page.locator(".pk-theme-builder");
  const specimen = builder.getByRole("region", { name: "Live brand preview", exact: true });
  const accent = builder.getByRole("textbox", { name: "Accent", exact: true });
  const original = await accent.inputValue();
  await accent.fill("#ffffff");
  await expect(accent).toHaveValue("#ffffff");
  const diagnostics = builder.locator(".pk-theme-builder-issues");
  const summary = diagnostics.locator("summary");
  await summary.click();
  await expect(diagnostics).not.toHaveAttribute("open", "");
  await builder.locator(".pk-theme-builder-issue-link").first().press("Enter");
  await expect(summary).toBeFocused();
  await expect(diagnostics).toHaveAttribute("open", "");
  await expect(page).toHaveURL(/#theme-builder$/);
  await expect(accent).toHaveAttribute("aria-invalid", "true");
  await expect(builder.getByRole("button", { name: "Copy JSON", exact: true })).toBeDisabled();
  await expect(builder.getByRole("button", { name: "Download CSS", exact: true })).toBeDisabled();
  await expect(specimen.getByRole("button", { name: "Save project" })).toHaveCSS("background-color", rgb(original));
  await choose(page, "Editing appearance", "Dark");
  await expect(builder.getByRole("button", { name: "Copy JSON", exact: true })).toBeDisabled();
  const contrastLink = builder.getByRole("link").filter({ hasText: "Light / Accent: Accent against Page background" }).first();
  await contrastLink.click();
  await expect(page.getByRole("combobox", { name: "Editing appearance" })).toHaveText("Light");
  await expect(accent).toBeFocused();
  await expect(accent).toHaveValue("#ffffff");
  await accent.fill(original);
  await expect(builder.getByRole("button", { name: "Copy JSON", exact: true })).toBeEnabled();
  await choose(page, "Editing appearance", "Dark");
  const originalDark = await accent.inputValue();
  await accent.fill(themes.neutral.modes.dark.bg);
  await choose(page, "Editing appearance", "Light");
  await builder.getByText("Actions and focus", { exact: true }).click();
  await expect(builder.getByRole("button", { name: "Copy JSON", exact: true })).toBeDisabled();
  await builder.getByRole("link").filter({ hasText: "Dark / Accent: Accent against Page background" }).first().click();
  await expect(page.getByRole("combobox", { name: "Editing appearance" })).toHaveText("Dark");
  await expect(accent).toBeFocused();
  await accent.fill(originalDark);
  await builder.getByRole("textbox", { name: "Theme ID", exact: true }).fill("export-brand");
  await builder.getByText("Inspect export", { exact: true }).click();
  const json = await builder.getByRole("textbox", { name: "JSON export", exact: true }).inputValue();
  const brand = validateBrand(JSON.parse(json) as unknown);
  expect(brand.id).toBe("export-brand");
  const css = await builder.getByRole("textbox", { name: "CSS export", exact: true }).inputValue();
  expect(css).toBe(createBrandCss(brand));
  const downloaded = page.waitForEvent("download");
  await builder.getByRole("button", { name: "Download JSON", exact: true }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toBe("export-brand.json");
  const path = await download.path();
  expect(path).not.toBeNull();
  expect(await readFile(path!, "utf8")).toBe(json);
  await expect(builder.getByText("Download started: export-brand.json", { exact: true })).toBeVisible();
});

test("theme builder imports atomically and isolates the specimen from host themes, shapes and portals", async ({ page }) => {
  await page.goto("/#theme-builder");
  await choose(page, "Theme", "Ocean");
  await choose(page, "Corners", "Square");
  const builder = page.locator(".pk-theme-builder");
  const specimen = builder.getByRole("region", { name: "Live brand preview", exact: true });
  const before = await hostState(page);
  await builder.getByText("Import brand", { exact: true }).click();
  const input = builder.getByRole("textbox", { name: "Brand JSON", exact: true });
  const imported = validateBrand({ ...themes.linen, id: "imported-brand", name: "Imported brand" });
  const reject = async (value: unknown) => {
    await input.fill(JSON.stringify(value));
    await builder.getByRole("button", { name: "Import JSON", exact: true }).click();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(specimen).toHaveAttribute("data-brand-id", "custom-brand");
  };
  await reject({ ...imported, fontFamily: "serif; background: url(https://invalid.example/inject)" });
  await reject({ ...imported, modes: { ...imported.modes, dark: { ...imported.modes.dark, accent: imported.modes.dark.bg } } });
  await reject({ ...imported, unexpected: "property" });
  await input.fill(JSON.stringify(imported));
  await builder.getByRole("button", { name: "Import JSON", exact: true }).click();
  await expect(specimen).toHaveAttribute("data-brand-id", "imported-brand");
  await expect(specimen.getByRole("heading", { name: "Imported brand" })).toHaveCSS("font-family", /Georgia/);
  await expect(specimen.getByRole("button", { name: "Save project" })).toHaveCSS("border-radius", imported.radius.md);
  const chart = specimen.locator(".pk-theme-builder-chart-color").first();
  await expect(chart).toHaveCSS("background-color", rgb(imported.modes.light["chart-series-1"]));
  await choose(page, "Editing appearance", "Dark");
  await expect(chart).toHaveCSS("background-color", rgb(imported.modes.dark["chart-series-1"]));
  expect(await specimen.evaluate(node => (node as HTMLElement).style.getPropertyValue("--pk-color-chart-series-1"))).toBe("");
  expect(await hostState(page)).toEqual(before);

  // Editor portals belong to the host; the isolated specimen contains no portals.
  const hostSurface = await builder.evaluate(node => getComputedStyle(node).getPropertyValue("--pk-color-surface-elevated").trim());
  await builder.getByRole("combobox", { name: "Starting palette" }).click();
  const menu = page.locator(".pk-select-content[data-state='open']");
  await expect(menu).toHaveCSS("background-color", rgb(hostSurface));
  await page.keyboard.press("Escape");
  await expect(builder.getByRole("combobox", { name: "Starting palette" })).toBeFocused();
  expect(await hostState(page)).toEqual(before);
});

test("all starting palettes preview both appearances and fit narrow RTL containers", async ({ page }) => {
  await page.goto("/#theme-builder");
  const builder = page.locator(".pk-theme-builder");
  const specimen = builder.getByRole("region", { name: "Live brand preview", exact: true });
  for (const theme of themeNames) {
    await choose(page, "Starting palette", themes[theme].name);
    await builder.getByRole("button", { name: "Replace colors", exact: true }).click();
    for (const mode of ["light", "dark"] as const) {
      await choose(page, "Editing appearance", mode === "light" ? "Light" : "Dark");
      await expect(specimen).toHaveCSS("background-color", rgb(themes[theme].modes[mode].bg));
      await expect(specimen.locator(".pk-theme-builder-chart-color").first()).toHaveCSS("background-color", rgb(themes[theme].modes[mode]["chart-series-1"]));
      await expect(builder.getByRole("button", { name: "Download CSS", exact: true })).toBeEnabled();
    }
  }
  await builder.evaluate(node => node.setAttribute("dir", "rtl"));
  await builder.getByRole("textbox", { name: "Brand name", exact: true }).fill("استوديو التصميم والمشاريع المشتركة مع أعضاء الفريق");
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await builder.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  }
  const disclosure = builder.getByText("Typography and corners", { exact: true });
  await disclosure.focus();
  await disclosure.press("Enter");
  await expect(builder.getByRole("textbox", { name: "Body font", exact: true })).toBeVisible();
});

test("copy failures are recoverable and generated CSS works in a separate consumer document", async ({ page }) => {
  await page.addInitScript(() => {
    let attempts = 0;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("Clipboard unavailable");
    } } });
  });
  await page.goto("/#theme-builder");
  const builder = page.locator(".pk-theme-builder");
  await builder.getByRole("button", { name: "Copy CSS", exact: true }).click();
  await expect(builder.getByText("Could not copy. Download the file or try again.", { exact: true })).toBeVisible();
  await builder.getByRole("button", { name: "Copy CSS", exact: true }).click();
  await expect(builder.getByText("Copied to clipboard.", { exact: true })).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => new Promise<void>(resolve => {
      window.addEventListener("finish-theme-copy", () => resolve(), { once: true });
    }) } });
  });
  await builder.getByRole("button", { name: "Copy CSS", exact: true }).click();
  await expect(builder.getByText("Copying…", { exact: true })).toBeVisible();
  // The ID changes generated selectors; a display-name edit leaves CSS bytes unchanged.
  await builder.getByRole("textbox", { name: "Theme ID", exact: true }).fill("updated-copy-brand");
  await page.evaluate(() => window.dispatchEvent(new Event("finish-theme-copy")));
  await expect(builder.getByText("Copied to clipboard.", { exact: true })).toHaveCount(0);
  await expect(builder.getByRole("button", { name: "Copy CSS", exact: true })).not.toHaveAttribute("aria-busy", "true");
  await builder.getByText("Inspect export", { exact: true }).click();
  const brand: Brand = validateBrand(JSON.parse(await builder.getByRole("textbox", { name: "JSON export", exact: true }).inputValue()) as unknown);
  const css = await builder.getByRole("textbox", { name: "CSS export", exact: true }).inputValue();
  const consumer = await page.context().newPage();
  await consumer.setContent("<!doctype html><html><head></head><body><button id='action'>Consumer action</button><div id='chart'></div></body></html>");
  await consumer.addStyleTag({ content: `${css}\n#action { background: var(--pk-color-accent); color: var(--pk-color-on-accent); border-radius: var(--pk-radius-md); } #chart { background: var(--pk-chart-series-1); }` });
  for (const mode of ["light", "dark"] as const) {
    await consumer.evaluate(({ id, mode }) => { document.documentElement.dataset.kitTheme = id; document.documentElement.dataset.kitMode = mode; }, { id: brand.id, mode });
    await expect(consumer.locator("#action")).toHaveCSS("background-color", rgb(brand.modes[mode].accent));
    await expect(consumer.locator("#chart")).toHaveCSS("background-color", rgb(brand.modes[mode]["chart-series-1"]));
    await expect(consumer.locator("#action")).toHaveCSS("border-radius", brand.radius.md);
  }
  await consumer.close();
});
