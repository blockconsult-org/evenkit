import { expect, test } from "@playwright/test";

test("the usage example and live preview exchange focus without losing the entry", async ({ page }) => {
  for (const width of [320, 820, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/#icons");
    const trigger = page.getByRole("button", { name: "View code", exact: true });
    const usage = page.getByRole("region", { name: "Usage example", exact: true });
    await trigger.press("Enter");
    await expect(usage).toBeFocused();
    await expect(usage).toBeInViewport();
    await usage.getByRole("button", { name: "Back to preview" }).press("Enter");
    await expect(trigger).toBeFocused();
    await expect(trigger).toBeInViewport({ ratio: 0.99 });
    expect(await trigger.evaluate(element => {
      const box = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    })).toBe(true);
    await expect(page).toHaveURL(/#icons$/);
  }
});

test("example navigation restores focus and keeps a localized draft across a long jump", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/#localization");
  const workspace = page.getByTestId("localized-workspace");
  await workspace.getByRole("button", { name: "Edit Project name", exact: true }).click();
  const draft = workspace.getByRole("textbox", { name: "Project name", exact: true });
  await draft.fill("Review the regional launch");
  const jump = page.getByRole("combobox", { name: "Jump to an example", exact: true });
  await jump.click();
  await page.getByRole("option", { name: "Record blocks" }).click();
  await page.getByRole("button", { name: "Go", exact: true }).press("Enter");
  const records = page.locator("#localized-Records");
  await expect(records).toBeFocused();
  await expect(records).toBeInViewport();
  await records.getByRole("button", { name: "Back to examples" }).press("Enter");
  await expect(jump).toBeFocused();
  await expect(jump).toBeInViewport();
  await expect(draft).toHaveValue("Review the regional launch");
  await expect(page).toHaveURL(/#localization$/);
});

test("project cards and list items open the chosen brief and restore focus", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const id of ["card", "list-item"]) {
    await page.goto("/#" + id);
    const review = page.getByRole("button", { name: /^Review project: Research library/ });
    await review.press("Enter");
    const dialog = page.getByRole("dialog", { name: /^Research library/ });
    await expect(dialog).toContainText("Noor Aziz");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(review).toBeFocused();
  }
});

test("the media card shows file dimensions, returns focus and downloads the displayed asset", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/#card");
  await page.getByRole("button", { name: "Media card with file details" }).press("Enter");
  const asset = page.locator(".foundations-preview-asset");
  const logo = asset.getByRole("img", { name: "Evenkit logo" });
  await expect(logo).toBeVisible();
  await logo.evaluate(image => (image as HTMLImageElement).decode());
  const details = asset.getByRole("button", { name: "File details" });
  await details.press("Enter");
  const panel = page.getByRole("dialog", { name: "evenkit-logo.png" });
  await expect(panel).toContainText(await logo.evaluate(image => {
    const { naturalWidth, naturalHeight } = image as HTMLImageElement;
    return `${naturalWidth} × ${naturalHeight} pixels`;
  }));
  await expect(panel).toBeInViewport({ ratio: 0.99 });
  await expect.poll(async () => {
    const anchor = await logo.boundingBox();
    const dialog = await panel.boundingBox();
    if (!anchor || !dialog) return Infinity;
    return Math.min(Math.abs(dialog.y - anchor.y - anchor.height), Math.abs(anchor.y - dialog.y - dialog.height));
  }).toBeLessThan(16);
  await page.keyboard.press("Escape");
  await expect(details).toBeFocused();
  const downloading = page.waitForEvent("download");
  await asset.getByRole("link", { name: "Download PNG" }).click();
  const download = await downloading;
  expect(download.url()).toEqual(await logo.evaluate(image => (image as HTMLImageElement).src));
  expect(await download.failure()).toBeNull();
});

test("draft actions preview, publish, archive and restore the sample brief", async ({ page }) => {
  await page.goto("/#toolbar");
  const group = page.getByRole("group", { name: "Draft actions" });
  const publish = group.getByRole("button", { name: "Publish" });
  await expect(publish).toBeDisabled();
  await group.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByText(/Make invoices easier to find/)).toBeVisible();
  await group.getByRole("button", { name: "Save draft" }).click();
  await publish.click();
  await expect(page.locator(".foundations-preview").getByRole("status")).toContainText("published");
  await group.getByRole("button", { name: "Archive" }).click();
  await group.getByRole("button", { name: "Restore draft" }).click();
  await expect(publish).toBeDisabled();
  await expect(group.getByRole("button", { name: "Save draft" })).toBeEnabled();
});

test("joined actions keep a continuous border and legible labels at narrow widths", async ({ page }) => {
  await page.goto("/#button-group");
  const group = page.getByRole("group", { name: "Document actions" });
  const buttons = group.getByRole("button");
  await expect(buttons).toHaveCount(3);
  for (const width of [320, 360, 820]) {
    await page.setViewportSize({ width, height: 800 });
    const geometry = await buttons.evaluateAll(elements => elements.map(element => {
      const { height, top } = element.getBoundingClientRect();
      const text = element.querySelector(".pk-button-text")!;
      return { top, height, wraps: text.getBoundingClientRect().height > parseFloat(getComputedStyle(text).lineHeight) * 1.5 };
    }));
    expect(geometry[0]).toEqual(geometry[1]);
    expect(geometry[0]).toEqual(geometry[2]);
    expect(geometry[2]!.wraps).toBe(false);
  }
  await group.getByRole("button", { name: "Preview" }).press("Space");
  await expect(page.getByText(/Confirm the launch dates/)).toBeVisible();
  const publish = group.getByRole("button", { name: "Publish" });
  await expect(publish).toBeDisabled();
  await group.getByRole("button", { name: "Save document" }).press("Space");
  await publish.press("Enter");
  await expect(page.getByText("Document published in this preview.")).toBeVisible();
});

test("a wrapping action keeps its trailing icon on the last line of text", async ({ page }) => {
  await page.goto("/#buttons");
  const action = page.getByRole("button", { name: /^Continue with this workspace/ });
  await expect(action).toBeVisible();
  for (const width of [320, 360, 425, 480, 768, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const offset = await action.evaluate(button => {
      const text = button.querySelector(".pk-button-text")!.firstChild as Text;
      const range = document.createRange();
      range.setStart(text, text.length - 1);
      range.setEnd(text, text.length);
      const word = range.getBoundingClientRect();
      const arrow = button.querySelector("svg")!.getBoundingClientRect();
      return Math.abs(word.top + word.height / 2 - arrow.top - arrow.height / 2);
    });
    expect(offset, `trailing icon at ${width}px`).toBeLessThan(5);
  }
});

test("a radio description selects the row and clears the previous inspection", async ({ page }) => {
  await page.goto("/#radio-group");
  const example = page.getByRole("region", { name: "Radio form example" });
  await example.getByRole("button", { name: "Inspect schedule" }).click();
  const result = example.getByRole("status");
  await expect(result).toHaveText("Schedule: weekly.");
  const description = await example.getByText("A summary on the first day of each month.").boundingBox();
  await page.mouse.click(description!.x + 5, description!.y + description!.height / 2);
  await expect(example.getByRole("radio", { name: "Monthly" })).toBeChecked();
  await expect(result).toBeEmpty();
});

test("layout width labels track the actual container after resizing", async ({ page }) => {
  await page.goto("/#layout-widths");
  const samples = page.locator(".foundations-preview-width");
  await expect(samples).toHaveCount(4);
  for (const width of [1440, 360, 820]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => samples.evaluateAll(items => items.every(item =>
      item.querySelector(".foundations-preview-measure")?.textContent === `${(item as HTMLElement).offsetWidth}px`,
    ))).toBe(true);
  }
});

test("the archive menu changes the scope and scheduling counts as a delivery attempt", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/#split-button");
  await page.getByRole("button", { name: "More delivery options" }).click();
  await page.getByRole("menuitem", { name: "Schedule delivery" }).click();
  await expect(page.getByLabel("Send attempts", { exact: true })).toHaveText("1");
  await page.getByRole("button", { name: "More archive actions" }).press("ArrowDown");
  await page.getByRole("menuitem", { name: "Archive settings" }).press("Enter");
  await page.getByRole("checkbox", { name: "Include supporting documents" }).uncheck();
  await page.getByRole("button", { name: "Archive the completed project", exact: true }).click();
  await expect(page.getByText("Project archived. Documents kept in the workspace.")).toBeVisible();
});

test("a completed progress bar and a changed theme preference report their current state", async ({ page }) => {
  await page.goto("/#progress");
  const advance = page.getByRole("button", { name: "Advance preparation" });
  for (let step = 0; step < 3; step++) await advance.click();
  await expect(advance).toBeDisabled();
  await expect(page.locator(".pk-measurement[data-complete] progress")).toHaveAttribute("value", "100");
  await expect(page.getByText("All four files are ready for review.")).toBeVisible();
  await page.getByRole("button", { name: "Reset preparation" }).click();
  await expect(page.locator(".pk-measurement[data-complete]")).toHaveCount(0);

  await page.goto("/#theme-builder");
  const example = page.getByRole("region", { name: "Live brand preview", exact: true });
  await example.getByRole("button", { name: "Save project" }).click();
  const status = example.getByRole("status");
  await expect(status).toContainText("Preview saved");
  await example.getByRole("switch", { name: "Email updates" }).press("Space");
  await expect(status).toBeEmpty();
});

test("a timezone change preserves the calendar day and isolates the formatted values", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 820 });
  await page.goto("/#formatting");
  await page.locator("html").evaluate(element => element.setAttribute("dir", "rtl"));
  const values = page.locator(".dates-preview-metadata dd");
  await expect(values).toHaveCount(4);
  const oldTime = await values.nth(1).innerText();
  await page.getByRole("combobox", { name: "Display timezone" }).click();
  await page.getByRole("option", { name: "America/New_York" }).click();
  await expect(values.nth(1)).not.toHaveText(oldTime);
  await expect(values.first()).toHaveText("25 October 2026");
  await page.getByRole("combobox", { name: "Display locale" }).click();
  await page.getByRole("option", { name: "日本語" }).click();
  await expect(values.first()).toHaveAttribute("lang", "ja-JP");
  await expect(values.first()).toHaveText("2026年10月25日");
  for (const value of await values.all()) await expect(value).toHaveCSS("direction", "ltr");
});

test("reading links, responsive separators and record disclosure keep their context", async ({ page }) => {
  await page.goto("/#typography");
  await page.getByRole("link", { name: "review the navigation draft" }).click();
  await expect(page.getByRole("button", { name: /^Review project: Website refresh/ })).toBeVisible();
  await page.goto("/#separator");
  const vertical = page.locator(".foundations-preview-metadata .pk-separator");
  await page.setViewportSize({ width: 380, height: 820 });
  await expect(vertical).toBeAttached();
  await expect(vertical).not.toBeVisible();
  await expect(page.locator(".foundations-preview").getByRole("separator")).toBeVisible();
  await page.setViewportSize({ width: 381, height: 820 });
  await expect(vertical).toBeVisible();
  await page.goto("/#data-list");
  await page.getByRole("button", { name: "Show sample contact" }).click();
  await expect(page.getByText("alex@example.test", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Hide sample contact" }).click();
  await expect(page.getByText("Not shared", { exact: true })).toBeVisible();
});

test("segmented and toggle controls follow changes to the surrounding direction", async ({ page }) => {
  await page.goto("/#segmented-control");
  const host = page.locator(".catalog-preview-content");
  const modes = page.getByRole("radiogroup", { name: "Project presentation" });
  await host.evaluate(element => element.setAttribute("dir", "rtl"));
  await expect(modes).toHaveCSS("direction", "rtl");
  await modes.getByRole("radio", { name: "List" }).press("ArrowLeft");
  await expect(modes.getByRole("radio", { name: "Cards" })).toBeChecked();
  await host.evaluate(element => element.setAttribute("dir", "ltr"));
  await expect(modes).toHaveCSS("direction", "ltr");
  await expect(page.getByRole("radiogroup", { name: "תצוגה" })).toHaveCSS("direction", "rtl");
  await page.goto("/#toggle-group");
  const alignment = page.getByRole("radiogroup", { name: "Text alignment" });
  await host.evaluate(element => element.setAttribute("dir", "rtl"));
  await expect(alignment).toHaveCSS("direction", "rtl");
  await alignment.getByRole("radio", { name: "Start" }).press("ArrowLeft");
  await expect(alignment.getByRole("radio", { name: "Center" })).toBeFocused();
  await host.evaluate(element => element.removeAttribute("dir"));
  await expect(alignment).toHaveCSS("direction", "ltr");
});

test("calendar direction and English punctuation follow the preview independently of page language", async ({ page }) => {
  await page.goto("/#calendar");
  const preview = page.locator(".catalog-preview");
  const icon = preview.locator(".pk-calendar-navigation .pk-icon").first();
  const language = preview.getByRole("combobox", { name: "Calendar language" });
  await expect(icon).toHaveCSS("transform", "none");
  await language.click();
  await page.getByRole("option", { name: "العربية" }).click();
  await expect(language).toBeFocused();
  await expect(icon).toHaveCSS("transform", "matrix(-1, 0, 0, 1, 0, 0)");
  await preview.locator('[data-date="2026-10-26"]').press("ArrowLeft");
  await expect(preview.locator('[data-date="2026-10-27"]')).toBeFocused();
  await language.click();
  await page.getByRole("option", { name: "English" }).click();
  await expect(language).toBeFocused();
  await expect(icon).toHaveCSS("transform", "none");

  await page.goto("/#card");
  await preview.evaluate(element => element.setAttribute("dir", "rtl"));
  await expect(preview.locator(".pk-card-body p").first()).toHaveCSS("unicode-bidi", "plaintext");
});
