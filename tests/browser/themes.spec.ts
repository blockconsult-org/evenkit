import { expect, test, type Page } from "@playwright/test";
import { createBrandCss, themes, themeNames } from "@evenkit/tokens";

async function chooseOption(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

function rgb(hex: string): string {
  return `rgb(${[1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16)).join(", ")})`;
}

test("theme gallery applies and remembers a palette across appearance changes and portals", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/#themes");
  const gallery = page.getByRole("region", { name: "Themes live preview", exact: true });
  await expect(gallery.getByRole("article")).toHaveCount(themeNames.length);
  const linen = gallery.getByRole("article", { name: "Linen", exact: true });
  const apply = linen.getByRole("button", { name: "Apply Linen", exact: true });
  await apply.focus();
  await expect(apply).toBeFocused();
  await apply.press("Enter");
  await expect(apply).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("combobox", { name: "Theme", exact: true })).toHaveText("Linen");
  await expect(page.locator("body")).toHaveCSS("background-color", rgb(themes.neutral.modes.light.bg));
  await expect(linen).toHaveCSS("background-color", rgb(themes.neutral.modes.light.surface));
  await expect(apply).toHaveCSS("background-color", rgb(themes.linen.modes.light.accent));
  await expect(linen.locator(".theme-specimen-heading")).toHaveCSS("font-family", /Georgia/);

  await page.reload();
  await expect(apply).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveAttribute("data-kit-theme", "linen");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).not.toHaveAttribute("data-kit-mode");
  await expect(linen).toHaveAttribute("data-mode", "dark");
  await expect(page.locator("body")).toHaveCSS("background-color", rgb(themes.neutral.modes.dark.bg));
  await expect(apply).toHaveCSS("background-color", rgb(themes.linen.modes.dark.accent));
  await page.getByRole("button", { name: "Switch to light mode", exact: true }).click();
  await expect(linen).toHaveAttribute("data-mode", "light");
  await expect(page.locator("body")).toHaveCSS("color", rgb(themes.neutral.modes.light.fg));

  // The toolbar and cards share one selection; an unapplied card keeps its own palette.
  await chooseOption(page, "Theme", "Ocean");
  await expect(apply).toHaveAttribute("aria-pressed", "false");
  const oceanApply = gallery.getByRole("button", { name: "Apply Ocean", exact: true });
  await expect(oceanApply).toHaveAttribute("aria-pressed", "true");
  await expect(oceanApply).toHaveCSS("background-color", rgb(themes.ocean.modes.light.accent));
  await expect(page.locator("body")).toHaveCSS("background-color", rgb(themes.neutral.modes.light.bg));
  await expect(linen.locator(".theme-specimen-body")).toHaveCSS("color", rgb(themes.neutral.modes.light.fg));
  await expect(linen.locator(".theme-specimen-mark")).toHaveCSS("background-color", rgb(themes.linen.modes.light.accent));
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }

  await gallery.getByRole("link", { name: "Inspect tokens", exact: true }).press("Enter");
  await expect(page.getByRole("heading", { name: "Design tokens", exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Theme", exact: true })).toHaveText("Ocean");
  await page.goBack();
  await expect(oceanApply).toHaveAttribute("aria-pressed", "true");

  await apply.click();
  await page.getByRole("button", { name: "Switch to dark mode", exact: true }).click();
  const navigation = page.getByRole("navigation", { name: "Components", exact: true });
  await navigation.getByRole("button", { name: "Overlays", exact: true }).click();
  await navigation.getByRole("link", { name: "Dialog", exact: true }).click();
  await page.getByRole("button", { name: "Edit project", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit project", exact: true });
  await expect(dialog).toHaveCSS("background-color", rgb(themes.neutral.modes.dark["surface-elevated"]));
  await expect(dialog).toHaveCSS("color", rgb(themes.neutral.modes.dark.fg));
  await expect(dialog.getByRole("button", { name: "Save preview", exact: true })).toHaveCSS("background-color", rgb(themes.linen.modes.dark.accent));
  await expect(dialog.getByRole("heading", { name: "Edit project", exact: true })).toHaveCSS("font-family", /Georgia/);
});

test("corner choice persists across previews, themes and portals", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/#themes");
  const corners = page.getByRole("combobox", { name: "Corners", exact: true });
  const specimen = page.locator('.theme-card[data-theme="linen"]');
  await expect(corners).toHaveText("Rounded");
  await expect(specimen.getByRole("button")).toHaveCSS("border-radius", themes.linen.radius.md);
  await corners.press("Enter");
  const roundedOption = page.getByRole("option", { name: "Rounded", exact: true });
  const squareOption = page.getByRole("option", { name: "Square", exact: true });
  await expect(roundedOption).toBeFocused();
  await roundedOption.press("End");
  await expect(squareOption).toBeFocused();
  await squareOption.press("Enter");
  await expect(corners).toHaveText("Square");
  await expect(specimen.getByRole("button")).toHaveCSS("border-radius", "0px");
  await page.getByRole("combobox", { name: "Theme", exact: true }).click();
  await expect(page.locator(".pk-select-content")).toHaveCSS("border-radius", "0px");
  await page.getByRole("option", { name: "Ocean", exact: true }).click();
  await page.getByRole("button", { name: "Switch to dark mode", exact: true }).click();
  await page.reload();
  await expect(corners).toHaveText("Square");
  await expect(page.locator("html")).toHaveAttribute("data-kit-shape", "square");
  await expect(specimen.getByRole("button")).toHaveCSS("border-radius", "0px");

  await page.goto("/#appearance-preferences");
  const appearanceSample = page.locator(".account-appearance-sample");
  await expect(appearanceSample.getByRole("button", { name: "Primary action", exact: true })).toHaveCSS("border-radius", "0px");
  await expect(appearanceSample.getByRole("button", { name: "Secondary action", exact: true })).toHaveCSS("border-radius", "0px");

  await page.goto("/#tokens");
  await chooseOption(page, "Token category", "Shape & elevation");
  await expect(page.locator('[data-token="--pk-radius-md"]')).toContainText("0px");
  await expect(page.locator('[data-token="--pk-radius-circle"]')).toContainText("9999px");

  await page.goto("/#dialog");
  const trigger = page.getByRole("button", { name: "Edit project", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Edit project", exact: true });
  await expect(dialog).toHaveCSS("border-radius", "0px");
  await expect(dialog.getByRole("button", { name: "Save preview", exact: true })).toHaveCSS("border-radius", "0px");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await chooseOption(page, "Corners", "Rounded");
  await trigger.click();
  await expect(dialog).toHaveCSS("border-radius", themes.ocean.radius.lg);
  await page.keyboard.press("Escape");
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(corners).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test("public shape CSS survives custom brands and preserves intrinsic circles", async ({ page }) => {
  await page.goto("/#status");
  const custom = { ...themes.grove, id: "corner-test", radius: { sm: "2px", md: "4px", lg: "8px" } };
  await page.addStyleTag({ content: createBrandCss(custom) });
  const badge = page.locator(".pk-badge").first();
  const dot = page.locator(".pk-badge-dot").first();
  const spinner = page.locator(".pk-spinner").first();
  const control = page.getByRole("combobox", { name: "Theme", exact: true });

  // Exercise the shipped attribute directly, independently of catalog state.
  for (const theme of [...themeNames, custom.id]) {
    for (const mode of ["light", "dark", "system"]) {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.evaluate(({ theme, mode }) => {
        const root = document.documentElement;
        root.dataset.kitTheme = theme;
        root.dataset.kitShape = "square";
        if (mode === "system") delete root.dataset.kitMode;
        else root.dataset.kitMode = mode;
      }, { theme, mode });
      await expect(control).toHaveCSS("border-radius", "0px");
      await expect(badge).toHaveCSS("border-radius", "0px");
    }
  }
  await expect(dot).toHaveCSS("border-radius", "9999px");
  await expect(spinner).toHaveCSS("border-radius", "9999px");
  await page.evaluate(() => { document.documentElement.dataset.kitShape = "rounded"; });
  await expect(control).toHaveCSS("border-radius", custom.radius.md);
  await expect(badge).toHaveCSS("border-radius", "9999px");
  await page.evaluate(() => { delete document.documentElement.dataset.kitShape; });
  await expect(control).toHaveCSS("border-radius", custom.radius.md);
});
