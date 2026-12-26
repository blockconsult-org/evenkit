import { expect, test } from "@playwright/test";

test("extended charts inspect zero and missing measurements and recover from errors", async ({ page }) => {
  await page.goto("/#chart-extensions");
  const sparkline = page.getByRole("figure", { name: "Completed reviews" });
  const plot = sparkline.getByRole("group", { name: "Completed reviews: chart", exact: true });
  await plot.focus();
  await plot.press("ArrowRight");
  await expect(sparkline.getByRole("tooltip")).toContainText("Tuesday");
  await expect(sparkline.getByRole("tooltip")).toContainText("0");
  await plot.press("ArrowRight");
  await expect(sparkline.getByRole("tooltip")).toContainText("Not available");
  const heatmap = page.getByRole("figure", { name: "Support coverage" });
  await heatmap.getByRole("group", { name: "Support coverage: chart", exact: true }).focus();
  await page.keyboard.press("End");
  await expect(heatmap.getByRole("tooltip")).toContainText("Afternoon / Wed");
  await expect(heatmap.getByRole("tooltip")).toContainText("Not available");
  const scatter = page.getByRole("figure", { name: "Effort and completion" });
  // An incomplete point remains inspectable without distorting the plotted domain.
  await expect(scatter.locator(".pk-scatter-ticks span")).toHaveText(["12", "11", "10", "9", "8"]);
  await scatter.getByRole("group", { name: "Effort and completion: chart", exact: true }).focus();
  await page.keyboard.press("End");
  await expect(scatter.getByRole("tooltip")).toContainText("Team D");
  await expect(scatter.getByRole("tooltip")).toContainText("Not available");
  await scatter.locator("summary").click();
  await expect(scatter.getByRole("columnheader")).toHaveText(["Category", "Effort (hours)", "Completed tasks"]);
  await page.evaluate(() => { document.documentElement.dir = "rtl"; });
  // The SVG starts at its physical left edge in either writing direction.
  for (const selector of [".pk-sparkline-range", ".pk-scatter-x-ticks", ".pk-heatmap-columns", ".pk-heatmap-scale > div"]) {
    const positions = await page.locator(selector).evaluate(group => Array.from(group.children, child => child.getBoundingClientRect().left));
    expect(positions.length).toBeGreaterThan(1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  }
  await page.getByRole("combobox", { name: "Report state", exact: true }).selectOption("error");
  await expect(sparkline.getByRole("alert")).toContainText("could not be loaded");
  await expect(sparkline.locator(".pk-chart-description")).toHaveCount(0);
  await sparkline.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(plot).toBeVisible();
  await page.getByRole("combobox", { name: "Report state", exact: true }).selectOption("empty");
  await expect(sparkline.getByRole("status")).toContainText("No measurements");
  await expect(page.locator(".pk-chart-description")).toHaveCount(0);
});

test("website example retries pricing, filters resources, and restores gallery focus", async ({ page }) => {
  await page.goto("/#website-content");
  await page.getByLabel("Fail next plan selection").check();
  const chooseTeam = page.getByRole("button", { name: "Choose Team", exact: true });
  await chooseTeam.press("Enter");
  await expect(page.getByRole("alert")).toContainText("could not be saved");
  await expect(chooseTeam).toBeFocused();
  await expect(page.getByText("Selected · Monthly", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Choose Team", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Team selected" })).toBeVisible();
  await expect(page.getByText("Selected · Monthly", { exact: true })).toBeVisible();
  await page.getByRole("radio", { name: "Yearly", exact: true }).check();
  await expect(page.getByText("Selected · Monthly", { exact: true })).toHaveCount(0);
  await page.getByRole("combobox", { name: "Content type", exact: true }).selectOption("case-study");
  await expect(page.getByRole("button", { name: "Read Atelier project journal" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Read Run a weekly review" })).toHaveCount(0);
  const read = page.getByRole("button", { name: "Read Atelier project journal" });
  await read.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("spring catalogue");
  await page.keyboard.press("Escape");
  await expect(read).toBeFocused();
  await page.getByRole("button", { name: "Clear resource filters", exact: true }).click();
  await expect(page.getByRole("searchbox", { name: "Search resources" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Read Run a weekly review" })).toBeVisible();
  const trigger = page.getByRole("button", { name: "View Workshop concept board" });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("Workshop concept board");
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toHaveAccessibleName("Project journal concept");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.getByRole("combobox", { name: "Website example", exact: true }).selectOption("studio");
  await expect(page.getByRole("heading", { name: "Design work, from first sketch to handoff" })).toBeVisible();
});

test("all new catalog workflows load at a narrow viewport without runtime errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 360, height: 800 });
  for (const id of ["ai-workflows", "kanban-board", "document-editor", "document-workspace", "security-settings", "scheduler", "image-editor", "website-content", "chart-extensions", "csv-import", "help-center", "product-onboarding"]) {
    await page.goto(`/#${id}`);
    await expect(page.locator(".catalog-preview")).toBeVisible();
    await expect(page.getByLabel("Loading component preview", { exact: true })).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), { message: `${id} overflows the viewport` }).toBe(true);
  }
  expect(errors).toEqual([]);
});
