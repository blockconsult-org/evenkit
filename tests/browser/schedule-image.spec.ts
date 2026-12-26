import { expect, test, type Page } from "@playwright/test";

async function choose(page: Page, name: string, option: string) {
  await page.getByRole("combobox", { name, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test.describe("touch calendar", () => {
  test.use({ hasTouch: true });

  test("period buttons stay reachable beside the date and view on narrow screens", async ({ page }) => {
    await page.goto("/#scheduler");
    const navigation = page.getByRole("group", { name: "Calendar navigation" });
    const date = page.getByLabel("Calendar date", { exact: true });
    const first = await date.inputValue();
    for (const width of [320, 360]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(navigation).toBeVisible();
      expect(await navigation.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
      await navigation.getByRole("button", { name: "Next period" }).tap();
      await expect(date).not.toHaveValue(first);
      await navigation.getByRole("button", { name: "Previous period" }).tap();
      await expect(date).toHaveValue(first);
      const zone = page.locator(".pk-scheduler-zone-control .pk-select-value");
      expect(await zone.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    }
    await choose(page, "Calendar view", "Month");
    // The grid includes a December occurrence that is outside November's total.
    await expect(page.locator(".pk-scheduler-heading")).toContainText("4 events");
  });
});

test("bookings retain failed edits, reject conflicts, persist, and cancel an occurrence", async ({ page, browserName }) => {
  await page.goto("/#scheduler");
  await page.getByRole("button", { name: "Fail next schedule save" }).click();
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Event title", exact: true }).fill("Customer call");
  await dialog.getByRole("textbox", { name: "Starts", exact: true }).fill("2026-11-19T10:30");
  await dialog.getByRole("textbox", { name: "Ends", exact: true }).fill("2026-11-19T11:30");
  await dialog.getByRole("button", { name: "Save event", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("overlaps Design review");
  await dialog.getByRole("textbox", { name: "Starts", exact: true }).fill("2026-11-19T12:00");
  await dialog.getByRole("textbox", { name: "Ends", exact: true }).fill("2026-11-19T13:00");
  await dialog.getByRole("button", { name: "Save event", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("booking service is unavailable");
  await expect(dialog.getByRole("textbox", { name: "Event title", exact: true })).toHaveValue("Customer call");
  await dialog.getByRole("button", { name: "Save event", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: /Customer call/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: /Customer call/ })).toBeVisible();
  await page.getByRole("button", { name: /Project sync/ }).click();
  await expect(dialog.getByRole("combobox", { name: "Apply changes to" })).toContainText("This occurrence");
  await dialog.getByRole("button", { name: "Cancel event", exact: true }).click();
  await dialog.getByRole("button", { name: "Confirm cancellation" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: /Project sync/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Next period" }).click();
  await expect(page.getByRole("button", { name: /Project sync/ })).toBeVisible();
  await page.getByRole("button", { name: "Add sample bookings" }).click();
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 900 });
    await choose(page, "Calendar view", "Month");
    await expect(page.locator('.pk-scheduler-days[data-view="month"]')).toBeVisible();
    const date = page.getByRole("button", { name: width === 1280 ? /^View all 6 events on Thursday 19 November/ : /^View Thursday 19 November,/ });
    await date.focus(); await date.press("Enter");
    await expect(page.locator('.pk-scheduler-days[data-view="day"] .pk-scheduler-day')).toBeFocused();
    // macOS WebKit uses Option-Tab to include buttons in sequential navigation.
    await page.keyboard.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");
    await expect(page.getByRole("button", { name: /Design review/ })).toBeFocused();
    await expect(page.getByRole("button", { name: /Team check-in/ })).toBeVisible();
  }
  await choose(page, "Calendar view", "Agenda");
  await expect(page.locator('.pk-scheduler-days[data-view="agenda"]')).toBeVisible();
  await choose(page, "Display timezone", "UTC");
  await expect(page.getByRole("combobox", { name: "Display timezone" })).toContainText("UTC");
});

test("image crop uses keyboard position, exports pixels, and retries an upload", async ({ page }) => {
  await page.goto("/#image-editor");
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas"); canvas.width = 400; canvas.height = 200;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#ff0000"; context.fillRect(0, 0, 200, 200);
    context.fillStyle = "#0000ff"; context.fillRect(200, 0, 200, 200);
    return canvas.toDataURL("image/png").split(",")[1]!;
  });
  await page.getByLabel("Choose image", { exact: true }).setInputFiles({ name: "crop.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") });
  const preview = page.getByRole("img", { name: "Cropped image preview" });
  await expect(preview).toBeVisible();
  const horizontal = page.getByRole("slider", { name: "Horizontal position" });
  await horizontal.focus(); await horizontal.press("End");
  await expect.poll(() => preview.evaluate(canvas => {
    const node = canvas as HTMLCanvasElement;
    return [...node.getContext("2d")!.getImageData(node.width / 2, node.height / 2, 1, 1).data];
  })).toEqual([0, 0, 255, 255]);
  await page.getByRole("button", { name: "Fail next image save" }).click();
  await page.getByRole("button", { name: "Save image", exact: true }).click();
  await expect(page.locator(".pk-image-editor").getByRole("alert")).toContainText("upload did not finish");
  await expect(horizontal).toHaveValue("1");
  await page.getByRole("button", { name: "Save image", exact: true }).click();
  const saved = page.getByRole("img", { name: "Saved crop" });
  await expect(saved).toBeVisible();
  await expect.poll(() => saved.evaluate(image => {
    const source = image as HTMLImageElement;
    const canvas = document.createElement("canvas"); canvas.width = source.naturalWidth; canvas.height = source.naturalHeight;
    const context = canvas.getContext("2d")!; context.drawImage(source, 0, 0);
    return { width: source.naturalWidth, height: source.naturalHeight, pixel: [...context.getImageData(100, 100, 1, 1).data] };
  })).toEqual({ width: 200, height: 200, pixel: [0, 0, 255, 255] });
  await page.getByRole("button", { name: "Rotate 90°" }).click();
  await expect(page.locator(".pk-image-editor-controls")).toContainText("Rotation: 90°");
  await page.getByRole("button", { name: "Reset crop" }).click();
  await expect(horizontal).toHaveValue("0.5");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download edited image" }).click();
  expect((await download).suggestedFilename()).toBe("avatar.png");
});

test("changing the image destination clears the previous source and ignores its pending upload", async ({ page }) => {
  await page.goto("/#image-editor");
  const image = async (color: string) => Buffer.from(await page.evaluate(fill => {
    const canvas = document.createElement("canvas"); canvas.width = 64; canvas.height = 64;
    const context = canvas.getContext("2d")!; context.fillStyle = fill; context.fillRect(0, 0, 64, 64);
    return canvas.toDataURL("image/png").split(",")[1]!;
  }, color), "base64");
  await page.getByLabel("Choose image", { exact: true }).setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer: await image("red") });
  await expect(page.getByRole("img", { name: "Cropped image preview" })).toBeVisible();
  await page.getByRole("button", { name: "Save image", exact: true }).click();
  await choose(page, "Image purpose", "Logo");
  await expect(page.getByRole("img", { name: "Cropped image preview" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Save image", exact: true })).toBeDisabled();
  await page.getByLabel("Choose image", { exact: true }).setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: await image("blue") });
  await expect(page.getByRole("img", { name: "Cropped image preview" })).toBeVisible();
  await page.getByRole("button", { name: "Save image", exact: true }).click();
  const saved = page.getByRole("img", { name: "Saved crop" });
  await expect(saved).toBeVisible();
  await expect.poll(() => saved.evaluate(image => {
    const canvas = document.createElement("canvas"); canvas.width = 64; canvas.height = 64;
    const context = canvas.getContext("2d")!; context.drawImage(image as HTMLImageElement, 0, 0);
    return [...context.getImageData(32, 32, 1, 1).data];
  })).toEqual([0, 0, 255, 255]);
});
