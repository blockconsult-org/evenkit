import { expect, test, type Page } from "@playwright/test";

async function openPreview(page: Page, id: string, { dark = false, mobile = false, square = false } = {}) {
  // Tall locator captures fit below the real sticky catalog toolbar without masking it.
  await page.setViewportSize({ width: mobile ? 390 : 1440, height: 1600 });
  await page.emulateMedia({ colorScheme: dark ? "dark" : "light", reducedMotion: "reduce" });
  await page.clock.setFixedTime(new Date("2026-11-19T12:00:00Z"));
  await page.goto(`/#${id}`);
  await expect(page.locator(".catalog-preview-content > :first-child")).toBeVisible();
  await expect(page.locator('.pk-spinner[aria-label="Loading component preview"]')).toHaveCount(0);
  if (square) {
    await page.getByRole("combobox", { name: "Corners", exact: true }).click();
    await page.getByRole("option", { name: "Square", exact: true }).click();
  }
  await page.evaluate(() => document.fonts.ready);
}

test("field validation desktop light", async ({ page }) => {
  await openPreview(page, "fields");
  const form = page.getByRole("region", { name: "Form validation example", exact: true });
  await form.getByRole("textbox", { name: "Notes", exact: true }).fill("Short");
  await form.getByRole("button", { name: "Submit preview", exact: true }).click();
  await expect(form.getByRole("textbox", { name: "Project name", exact: true })).toBeFocused();
  await expect(form).toHaveScreenshot("field-validation-desktop-light.png");
});

test("button variants desktop dark", async ({ page }) => {
  await openPreview(page, "buttons", { dark: true });
  const variants = page.getByRole("region", { name: "Button variants", exact: true });
  if (process.env.EVENKIT_VISUAL_REGRESSION_PROBE === "1") {
    await page.addStyleTag({ content: ".button-variants .pk-button { padding-block: 32px !important; }" });
  }
  await expect(variants).toHaveScreenshot("button-variants-desktop-dark.png");
});

test("inline editing error mobile dark square", async ({ page }) => {
  await openPreview(page, "inline-edit", { dark: true, mobile: true, square: true });
  const form = page.getByRole("form", { name: "Project settings", exact: true });
  await form.getByRole("button", { name: "Edit Project name", exact: true }).click();
  await form.getByRole("textbox", { name: "Project name", exact: true }).fill("");
  await form.getByRole("button", { name: "Save", exact: true }).click();
  await expect(form.getByRole("alert")).toBeVisible();
  await expect(form).toHaveScreenshot("inline-error-mobile-dark-square.png");
});

test("repeatable field validation mobile light", async ({ page }) => {
  await openPreview(page, "repeatable-fields", { mobile: true });
  const form = page.getByRole("form", { name: "Project contacts", exact: true });
  await form.getByRole("button", { name: "Add contact", exact: true }).click();
  await form.getByRole("button", { name: "Review contacts", exact: true }).click();
  await expect(form.locator('[data-row-id="contact-3"]').getByRole("textbox", { name: "Name", exact: true })).toBeFocused();
  await expect(form.locator(".pk-repeatable")).toHaveScreenshot("repeatable-validation-mobile-light.png");
});

test("theme builder invalid draft desktop dark", async ({ page }) => {
  await openPreview(page, "theme-builder", { dark: true });
  const builder = page.locator(".pk-theme-builder");
  await builder.getByRole("combobox", { name: "Editing appearance", exact: true }).click();
  await page.getByRole("option", { name: "Dark", exact: true }).click();
  await builder.getByRole("textbox", { name: "Accent", exact: true }).fill("#171717");
  await expect(builder.getByRole("button", { name: "Copy CSS", exact: true })).toBeDisabled();
  await expect(builder.locator(".pk-theme-builder-preview-column")).toHaveScreenshot("theme-invalid-desktop-dark.png");
});

test("dialog portal mobile light", async ({ page }) => {
  await openPreview(page, "dialog", { mobile: true });
  await page.getByRole("button", { name: "Edit project", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit project", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveScreenshot("dialog-mobile-light.png");
});
