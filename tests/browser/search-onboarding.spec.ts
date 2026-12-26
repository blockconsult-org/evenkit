import { expect, test, type Page } from "@playwright/test";

const runtimeErrors = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => { const errors: string[] = []; runtimeErrors.set(page, errors); page.on("pageerror", error => errors.push(error.message)); });
test.afterEach(({ page }) => { expect(runtimeErrors.get(page)).toEqual([]); });

test("help search combines facets and pages, and discards a slow superseded response", async ({ page }) => {
  await page.goto("/#help-center");
  const search = page.locator(".pk-search-results");
  await expect(search.getByRole("status")).toHaveText("8 results");
  await search.getByRole("button", { name: "Next page" }).click();
  await expect(search.getByRole("button", { name: "Share a document" })).toBeVisible();
  await expect(search.getByRole("heading", { name: "Search results" })).toBeFocused();
  await search.getByRole("checkbox", { name: "Files (2)" }).check();
  await expect(search.getByRole("status")).toHaveText("2 results");
  await expect(search.getByRole("button", { name: "Upload project files" })).toBeVisible();
  await search.getByRole("button", { name: "Clear filters" }).click();
  await search.getByRole("searchbox", { name: "Search help" }).fill("billing");
  // The demo's billing request deliberately finishes after cancellation.
  await page.waitForTimeout(300);
  await search.getByRole("searchbox", { name: "Search help" }).fill("upload");
  await expect(search.getByRole("status")).toHaveText("1 result");
  await expect(search.locator("mark").first()).toHaveText("Upload");
  await page.waitForTimeout(700);
  await expect(search.getByRole("button", { name: "Upload project files" })).toBeVisible();
  await expect(search.getByRole("button", { name: "Find your billing details" })).toHaveCount(0);
});

test("help search and article failures recover, and article back restores selection focus", async ({ page }) => {
  await page.goto("/#help-center");
  const search = page.locator(".pk-search-results");
  await expect(search.getByRole("status")).toHaveText("8 results");
  await page.getByRole("button", { name: "Fail next search", exact: true }).click();
  await search.getByRole("searchbox").fill("upload");
  await expect(search.getByRole("alert")).toContainText("Search is unavailable");
  await search.getByRole("button", { name: "Retry search" }).click();
  await expect(search.getByRole("button", { name: "Upload project files" })).toBeVisible();
  await page.getByRole("button", { name: "Fail next article", exact: true }).click();
  const result = search.getByRole("button", { name: "Upload project files", exact: true });
  const excerpt = result.locator(".pk-search-result-excerpt");
  await expect(result).toHaveAccessibleDescription(await excerpt.innerText());
  await excerpt.click();
  const article = page.locator(".pk-help-article");
  await expect(article.getByRole("alert")).toContainText("could not be loaded");
  await article.getByRole("button", { name: "Retry article" }).click();
  await expect(article.getByRole("heading", { name: "Upload project files" })).toBeFocused();
  await article.getByRole("button", { name: "Back to search" }).click();
  await expect(search.getByRole("button", { name: "Upload project files" })).toBeFocused();
});

test("support submission keeps the draft after a failed send and shows a receipt after retry", async ({ page }) => {
  await page.goto("/#help-center");
  await page.getByRole("button", { name: "Fail next support request" }).click();
  await page.getByRole("button", { name: "Contact support", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Contact support" });
  await dialog.getByRole("textbox", { name: "Your name" }).fill("Alex Example");
  await dialog.getByRole("textbox", { name: "Email address" }).fill("alex@example.com");
  await dialog.getByRole("textbox", { name: "Subject" }).fill("Project upload");
  await dialog.getByRole("textbox", { name: "How can we help?" }).fill("The project file upload failed twice.");
  await dialog.getByRole("button", { name: "Send request", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("Your message has been kept");
  await expect(dialog.getByRole("textbox", { name: "How can we help?" })).toHaveValue("The project file upload failed twice.");
  await dialog.getByRole("button", { name: "Send request", exact: true }).click();
  await expect(dialog.getByRole("status")).toContainText("DEMO-2048");
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
});

test("tour handles a missing target, restores focus on Escape and resumes the saved step", async ({ page }) => {
  await page.goto("/#product-onboarding");
  await page.getByRole("button", { name: "Hide document target" }).click();
  const start = page.getByRole("button", { name: "Take a tour", exact: true });
  await start.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Your project list" })).toBeFocused();
  await dialog.getByRole("button", { name: "Next step" }).click();
  await expect(dialog.getByRole("status")).toContainText("not available right now");
  await expect(dialog.getByRole("button", { name: "Skip step" })).toBeVisible();
  await dialog.press("Escape");
  await expect(page.getByRole("button", { name: "Resume tour" })).toBeFocused();
  await page.reload();
  await page.getByRole("button", { name: "Resume tour" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Project documents" })).toBeVisible();
  await expect(page.locator(".pk-tour-target")).toHaveCount(1);
  await page.getByRole("button", { name: "Hide document target", includeHidden: true }).evaluate(button => (button as HTMLButtonElement).click());
  await expect(page.getByRole("dialog").getByRole("status")).toContainText("not available right now");
  await page.getByRole("dialog").getByRole("button", { name: "Skip step" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Finish tour" }).click();
  await expect(page.getByRole("button", { name: "Take the tour again" })).toBeVisible();
});

test("checklist dismissal keeps the icon visible at narrow container widths", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 900 });
  await page.goto("/#product-onboarding");
  await page.locator("html").evaluate(element => { element.style.fontSize = "125%"; });
  const dismiss = page.getByRole("button", { name: "Hide checklist", exact: true });
  await expect(dismiss).toBeVisible();
  const label = dismiss.locator(".pk-button-label");
  expect(await label.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await dismiss.press("Enter");
  await expect(page.getByRole("button", { name: "Show setup checklist" })).toBeFocused();
});

test("checklist only saves successful actions and supports dismissal, recovery and reset", async ({ page }) => {
  await page.goto("/#product-onboarding");
  await page.getByRole("button", { name: "Fail next setup action" }).click();
  const onboarding = page.locator(".pk-product-onboarding");
  await onboarding.getByRole("button", { name: "Create sample project" }).click();
  await expect(onboarding.getByRole("alert")).toContainText("could not be saved");
  await expect(onboarding.getByRole("status").first()).toHaveText("0 of 3 steps complete");
  await onboarding.getByRole("button", { name: "Create sample project" }).click();
  await expect(onboarding.getByRole("status").first()).toHaveText("1 of 3 steps complete");
  await expect(onboarding.getByRole("heading", { name: "Create a project" })).toBeFocused();
  await page.reload();
  await expect(onboarding.getByRole("status").first()).toHaveText("1 of 3 steps complete");
  await onboarding.getByRole("button", { name: "Hide checklist" }).click();
  await expect(onboarding.getByRole("button", { name: "Show setup checklist" })).toBeFocused();
  await page.reload();
  await onboarding.getByRole("button", { name: "Show setup checklist" }).click();
  await expect(onboarding.getByRole("heading", { name: "Set up your workspace" })).toBeFocused();
  await onboarding.getByRole("button", { name: "Reset local progress" }).click();
  await expect(onboarding.getByRole("status").first()).toHaveText("0 of 3 steps complete");
  await onboarding.getByRole("button", { name: "Create sample project" }).click();
  await onboarding.getByRole("button", { name: "Cancel action" }).click();
  await page.waitForTimeout(350);
  await expect(onboarding.getByRole("status").first()).toHaveText("0 of 3 steps complete");
});
