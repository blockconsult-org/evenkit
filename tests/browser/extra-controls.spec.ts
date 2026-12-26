import { expect, test } from "@playwright/test";

test("OTP paste keeps one named string, supports editing and respects cancelled native reset", async ({ page }) => {
  await page.goto("/#otp-field");
  const region = page.getByRole("region", { name: "Verification code example" });
  const input = region.getByRole("textbox", { name: "Verification code", exact: true });
  await expect(input).toHaveValue("012345");
  await expect(input).toHaveAttribute("autocomplete", "one-time-code");
  await expect(input).toHaveAttribute("inputmode", "numeric");
  await expect(region.locator('input[name="code"]')).toHaveCount(1);
  await input.fill("");
  await region.getByRole("button", { name: "Verify code", exact: true }).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(input).toHaveAccessibleDescription(/Enter a 6-digit code/);
  await input.evaluate(node => {
    const data = new DataTransfer(); data.setData("text/plain", "00 12-34");
    const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    // Firefox strips constructor-supplied clipboard data from synthetic events.
    Object.defineProperty(paste, "clipboardData", { value: data });
    node.dispatchEvent(paste);
  });
  await expect(input).toHaveValue("001234");
  await expect(input).not.toHaveAttribute("aria-invalid", "true");
  await input.evaluate(node => (node as HTMLInputElement).setSelectionRange(2, 4));
  await input.press("Backspace");
  await input.pressSequentially("56");
  await expect(input).toHaveValue("005634");
  await region.getByRole("button", { name: "Verify code", exact: true }).click();
  await expect(region.getByRole("status")).toHaveText("Sample code accepted: 005634.");
  await region.getByRole("checkbox", { name: "Keep the code when resetting" }).check();
  await region.getByRole("button", { name: "Reset code", exact: true }).click();
  await expect(input).toHaveValue("005634");
  await expect(region.getByRole("checkbox", { name: "Keep the code when resetting" })).toBeChecked();
  await expect(region.getByRole("status")).toHaveText("Sample code accepted: 005634.");
  await region.getByRole("checkbox", { name: "Keep the code when resetting" }).uncheck();
  await region.getByRole("button", { name: "Reset code", exact: true }).click();
  await expect(input).toHaveValue("012345");
});

test("OTP separators stay in the space between groups and move out of the caret's way", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/#otp-field");
  for (const name of ["Verification code", "Recovery code", "Account PIN"]) {
    const input = page.getByRole("textbox", { name, exact: true });
    const control = input.locator("..").locator("..");
    const divider = control.locator(".pk-otp-divider");
    await expect(divider).toBeVisible();
    const geometry = await input.evaluate(node => {
      const style = getComputedStyle(node);
      const context = document.createElement("canvas").getContext("2d")!;
      context.font = `${style.fontSize} ${style.fontFamily}`;
      const advance = context.measureText("0").width + parseFloat(style.letterSpacing);
      const separator = node.closest(".pk-otp-control")!.querySelector(".pk-otp-divider")!;
      // Firefox includes the input padding in clientLeft. Use the actual CSS border and padding once.
      const start = node.getBoundingClientRect().left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const center = start + (node as HTMLInputElement).maxLength / 2 * advance - parseFloat(style.letterSpacing) / 2;
      return { overflow: node.scrollWidth - node.clientWidth, offset: Math.abs(separator.getBoundingClientRect().left - center) };
    });
    expect(geometry.offset).toBeLessThan(2);
    expect(geometry.overflow).toBeLessThanOrEqual(1);
    await input.focus();
    await expect(divider).toBeHidden();
    await input.blur();
    await expect(divider).toBeVisible();
  }
});

test("OTP rejects invalid characters, controlled reset restores host value and read-only input stays selectable", async ({ page }) => {
  await page.goto("/#otp-field");
  const verification = page.getByRole("region", { name: "Verification code example" });
  const numeric = verification.getByRole("textbox", { name: "Verification code", exact: true });
  await numeric.fill("12X456");
  await verification.getByRole("button", { name: "Verify code", exact: true }).click();
  await expect(numeric).toHaveValue("12X456");
  await expect(numeric).toHaveAttribute("aria-invalid", "true");
  const recovery = page.getByRole("region", { name: "Recovery code example" });
  const code = recovery.getByRole("textbox", { name: "Recovery code", exact: true });
  await code.fill("Xy09Za");
  await recovery.getByRole("button", { name: "Use recovery code", exact: true }).click();
  await expect(recovery.getByRole("status")).toHaveText("Recovery code: Xy09Za.");
  await recovery.getByRole("button", { name: "Reset recovery code", exact: true }).click();
  await expect(code).toHaveValue("Ab12Cd");
  await expect(code).toHaveAttribute("dir", "ltr");
  const readOnly = page.getByRole("textbox", { name: "Read-only code", exact: true });
  await readOnly.focus();
  await expect(readOnly).toBeFocused();
  await expect(readOnly).not.toBeEditable();
  await expect(page.getByRole("textbox", { name: "Unavailable code", exact: true })).toBeDisabled();
});

test("split menu stays separate from submit and loading preserves focus while rejecting repeat actions", async ({ page }) => {
  await page.goto("/#split-button");
  const region = page.getByRole("region", { name: "Send project example" });
  const primary = region.getByRole("button", { name: "Send update", exact: true });
  const menu = region.getByRole("button", { name: "More delivery options", exact: true });
  await primary.focus();
  await page.keyboard.press("Tab");
  await expect(menu).toBeFocused();
  await menu.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Save draft", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.press("ArrowDown");
  await page.getByRole("menuitem", { name: "Save draft", exact: true }).click();
  await expect(region.getByRole("status")).toHaveText("Draft saved in this preview.");
  await expect(region.getByLabel("Send attempts", { exact: true })).toHaveText("0");
  await primary.press("Enter");
  await expect(primary).toHaveAttribute("aria-busy", "true");
  await expect(primary).toHaveAttribute("aria-disabled", "true");
  await expect(primary).toBeFocused();
  await expect(region.getByRole("status")).toHaveText("Preparing Customer research (send).");
  await primary.press("Enter");
  await menu.press("ArrowDown");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(region.getByLabel("Send attempts", { exact: true })).toHaveText("1");
  await region.getByRole("button", { name: "Fail send", exact: true }).click();
  await primary.click();
  await expect(region.getByLabel("Send attempts", { exact: true })).toHaveText("2");
  await region.getByRole("button", { name: "Complete send", exact: true }).click();
  await region.getByRole("button", { name: "Disable delivery actions", exact: true }).click();
  await expect(primary).toBeDisabled();
  await expect(menu).toBeDisabled();
});

test("split selection closes into focusable loading state and long RTL labels fit a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto("/#split-button");
  const menu = page.getByRole("button", { name: "More delivery options", exact: true });
  await menu.click();
  await page.getByRole("menuitem", { name: "Schedule delivery", exact: true }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-disabled", "true");
  const rtl = page.getByRole("group", { name: "Archive actions", exact: true });
  const action = rtl.getByRole("button", { name: "Archive the completed project and its supporting documents", exact: true });
  const trigger = rtl.getByRole("button", { name: "More archive actions", exact: true });
  const [actionBox, triggerBox] = await Promise.all([action.boundingBox(), trigger.boundingBox()]);
  expect(actionBox && triggerBox && triggerBox.x < actionBox.x).toBeTruthy();
  expect(triggerBox?.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await trigger.press("ArrowDown");
  await page.getByRole("menuitem", { name: "Archive settings", exact: true }).press("Escape");
  await expect(trigger).toBeFocused();
});

test("native fieldset disabling blocks portalled items before observer delivery and overrides retained controlled open", async ({ page }) => {
  await page.goto("/#split-button");
  const region = page.getByRole("region", { name: "Controlled menu example" });
  await region.getByRole("checkbox", { name: "Keep the menu open when dismissal is requested" }).check();
  await region.getByRole("button", { name: "More controlled actions", exact: true }).click();
  const item = page.getByRole("menuitem", { name: "Run controlled action", exact: true });
  await expect(item).toBeVisible();
  await item.evaluate(node => {
    const fieldset = document.querySelector('section[aria-label="Controlled menu example"] fieldset');
    if (!(fieldset instanceof HTMLFieldSetElement)) throw new Error("Controlled fieldset is missing.");
    fieldset.disabled = true;
    (node as HTMLElement).click();
  });
  await expect(region.getByLabel("Controlled action count", { exact: true })).toHaveText("0");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(region.getByRole("button", { name: "More controlled actions", exact: true })).toBeDisabled();
});
