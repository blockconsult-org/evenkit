import { expect, test } from "@playwright/test";

test("sliders preserve decimal values, submit once, and respect cancellable native reset", async ({ page }) => {
  await page.goto("/#slider-field");
  const form = page.getByRole("form", { name: "Opacity settings" });
  const slider = form.getByRole("slider", { name: "Overlay opacity", exact: true });
  const number = form.getByRole("textbox", { name: "Opacity value", exact: true });
  await expect(slider).toHaveAttribute("aria-valuenow", "0.3");
  await slider.focus();
  await slider.press("ArrowRight");
  await expect(number).toHaveValue("0,35");
  expect(await form.evaluate(node => new FormData(node as HTMLFormElement).getAll("opacity"))).toEqual(["0.35"]);
  await slider.press("End");
  await expect(number).toHaveValue("1");
  await slider.press("Home");
  await expect(number).toHaveValue("0");
  await slider.press("PageUp");
  await expect(number).toHaveValue("0,5");
  await form.evaluate(node => node.addEventListener("reset", event => event.preventDefault(), { once: true }));
  await form.getByRole("button", { name: "Reset opacity", exact: true }).click();
  await expect(number).toHaveValue("0,5");
  await form.getByRole("button", { name: "Reset opacity", exact: true }).click();
  await expect(number).toHaveValue("0,3");
  await expect(slider).toHaveAttribute("aria-valuenow", "0.3");
});

test("numeric alternatives retain incomplete and off-step drafts and block submission", async ({ page }) => {
  await page.goto("/#slider-field");
  const form = page.getByRole("form", { name: "Opacity settings" });
  const result = form.getByRole("status");
  const slider = form.getByRole("slider", { name: "Overlay opacity", exact: true });
  const number = form.getByRole("textbox", { name: "Opacity value", exact: true });
  await number.fill("0,");
  await number.press("Tab");
  await expect(number).toHaveValue("0,");
  await expect(number).toHaveAttribute("aria-invalid", "true");
  await expect(slider).toHaveAttribute("aria-valuenow", "0.3");
  expect(await form.evaluate(node => new FormData(node as HTMLFormElement).get("opacity"))).toBe("");
  await form.getByRole("button", { name: "Apply opacity", exact: true }).click();
  await expect(number).toBeFocused();
  await expect(result).toBeEmpty();
  await number.fill("0,33");
  await number.press("Tab");
  await expect(form.getByRole("alert")).toContainText("increments of 0.05");
  await number.focus();
  await number.press("Escape");
  await expect(number).toHaveValue("0,3");
  await number.fill("");
  await form.getByRole("button", { name: "Apply opacity", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("Enter a value.");
  await number.fill("0,75");
  await expect(slider).toHaveAttribute("aria-valuenow", "0.75");
  await form.getByRole("button", { name: "Apply opacity", exact: true }).click();
  await expect(result).toHaveText("Opacity: 0.75.");
});

test("range handles cannot cross and controlled values synchronize both numeric inputs", async ({ page }) => {
  await page.goto("/#slider-field");
  const form = page.getByRole("form", { name: "Budget range" });
  const lower = form.getByRole("slider", { name: "Budget Minimum budget", exact: true });
  const upper = form.getByRole("slider", { name: "Budget Maximum budget", exact: true });
  const lowerNumber = form.getByRole("textbox", { name: "Minimum budget", exact: true });
  const upperNumber = form.getByRole("textbox", { name: "Maximum budget", exact: true });
  await lower.focus();
  await lower.press("End");
  await expect(lowerNumber).toHaveValue("70");
  await lower.press("ArrowRight");
  await expect(lower).toHaveAttribute("aria-valuenow", "70");
  await expect(lower).toHaveAttribute("aria-valuemax", "70");
  await upper.focus();
  await upper.press("Home");
  await expect(upperNumber).toHaveValue("80");
  await lowerNumber.fill("85");
  await lowerNumber.press("Tab");
  await expect(lowerNumber).toHaveAttribute("aria-invalid", "true");
  await expect(lower).toHaveAttribute("aria-valuenow", "70");
  await form.getByRole("button", { name: "Set budget to 30–60", exact: true }).click();
  await expect(lowerNumber).toHaveValue("30");
  await expect(upperNumber).toHaveValue("60");
  await form.getByRole("button", { name: "Apply budget", exact: true }).click();
  await expect(form.getByRole("status")).toHaveText("Budget: 30 to 60.");
  expect(await form.evaluate(node => Array.from(new FormData(node as HTMLFormElement).entries()))).toEqual([["budgetMin", "30"], ["budgetMax", "60"]]);
  await form.getByRole("button", { name: "Reset budget", exact: true }).click();
  await expect(form.getByRole("status")).toBeEmpty();
  await expect(lowerNumber).toHaveValue("20");
  await expect(upperNumber).toHaveValue("80");
  await expect(lower).toHaveAttribute("aria-valuenow", "20");
  const decimalUpper = page.getByRole("slider", { name: "Weight range Maximum weight", exact: true });
  await decimalUpper.focus();
  await decimalUpper.press("Home");
  await expect(decimalUpper).toHaveAttribute("aria-valuenow", "0.3");
  await decimalUpper.press("ArrowLeft");
  await expect(decimalUpper).toHaveAttribute("aria-valuenow", "0.3");
});

test("inherited direction keeps both range handles on the indicator and reverses the arrow keys", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/#slider-field");
  const form = page.getByRole("form", { name: "Budget range" });
  const lower = form.getByRole("slider", { name: "Budget Minimum budget", exact: true });
  const offsets = () => form.evaluate(node => {
    const fill = node.querySelector(".pk-slider-indicator")!.getBoundingClientRect();
    const rtl = getComputedStyle(node).direction === "rtl";
    return Array.from(node.querySelectorAll(".pk-slider-thumb"), (thumb, index) => {
      const handle = thumb.getBoundingClientRect();
      const edge = (index === 0) === rtl ? fill.right : fill.left;
      return Math.abs(handle.left + handle.width / 2 - edge);
    });
  });
  await expect(lower).toHaveAttribute("aria-valuenow", "20");
  for (const dir of ["rtl", "ltr"]) {
    await form.evaluate((node, next) => node.setAttribute("dir", next), dir);
    await expect.poll(offsets).toEqual([expect.any(Number), expect.any(Number)]);
    await expect.poll(async () => Math.max(...await offsets())).toBeLessThan(1);
    await lower.press("ArrowLeft");
    await expect(lower).toHaveAttribute("aria-valuenow", dir === "rtl" ? "25" : "20");
  }
});

test("RTL keys and read-only or disabled sliders preserve their interaction contracts", async ({ page }) => {
  await page.goto("/#slider-field");
  const rtl = page.getByRole("slider", { name: "Reading width", exact: true });
  await rtl.focus();
  await rtl.press("ArrowLeft");
  await expect(rtl).toHaveAttribute("aria-valuenow", "65");
  await rtl.press("ArrowRight");
  await expect(rtl).toHaveAttribute("aria-valuenow", "60");
  const capacity = page.getByRole("slider", { name: "Reserved capacity", exact: true });
  const capacityForm = page.getByRole("form", { name: "Capacity settings" });
  await page.getByRole("textbox", { name: "Capacity value", exact: true }).fill("invalid");
  expect(await capacityForm.evaluate(node => (node as HTMLFormElement).checkValidity())).toBe(false);
  await page.getByRole("button", { name: "Make capacity read-only", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Capacity value", exact: true })).toHaveValue("40");
  expect(await capacityForm.evaluate(node => new FormData(node as HTMLFormElement).get("capacity"))).toBe("40");
  expect(await capacityForm.evaluate(node => (node as HTMLFormElement).checkValidity())).toBe(true);
  await capacity.focus();
  await expect(capacity).toBeFocused();
  await expect(capacity).toHaveAttribute("aria-readonly", "true");
  await capacity.press("End");
  await expect(capacity).toHaveAttribute("aria-valuenow", "40");
  await expect(page.getByRole("textbox", { name: "Capacity value", exact: true })).toHaveAttribute("readonly", "");
  const control = page.getByRole("group", { name: "Availability" }).locator(".pk-slider-control");
  await control.click({ position: { x: 5, y: 20 } });
  await expect(capacity).toHaveAttribute("aria-valuenow", "40");
  await page.getByRole("button", { name: "Disable capacity", exact: true }).click();
  await expect(capacity).toBeDisabled();
  await expect(page.getByRole("textbox", { name: "Capacity value", exact: true })).toBeDisabled();
  expect(await capacityForm.evaluate(node => new FormData(node as HTMLFormElement).has("capacity"))).toBe(false);
});
