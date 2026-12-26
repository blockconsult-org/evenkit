import { expect, test, type Page } from "@playwright/test";

const failures = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => { const errors: string[] = []; failures.set(page, errors); page.on("pageerror", error => errors.push(error.message)); });
test.afterEach(({ page }) => { expect(failures.get(page)).toEqual([]); });

async function source(page: Page) {
  await page.getByRole("button", { name: "Markdown", exact: true }).click();
  return page.getByRole("textbox", { name: "Markdown source" });
}

test("rich formatting spans paragraphs and roundtrips nested lists and literal code", async ({ page }) => {
  await page.goto("/#document-editor");
  const markdown = await source(page);
  await markdown.fill("First paragraph\n\nSecond paragraph");
  await page.getByRole("button", { name: "Rich text", exact: true }).click();
  const rich = page.getByRole("textbox", { name: "Document content" });
  await rich.evaluate(element => { const range = document.createRange(); range.selectNodeContents(element); const selection = document.getSelection(); selection?.removeAllRanges(); selection?.addRange(range); document.dispatchEvent(new Event("selectionchange")); });
  await page.getByRole("button", { name: "Bold", exact: true }).click();
  await expect(await source(page)).toHaveValue("**First paragraph**\n\n**Second paragraph**");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(markdown).toHaveValue("First paragraph\n\nSecond paragraph");
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expect(markdown).toHaveValue("**First paragraph**\n\n**Second paragraph**");
  await markdown.fill("10. Parent\n    - Child\n\n`` `code` ``\n\n\\- keep this literal");
  await page.getByRole("button", { name: "Rich text", exact: true }).click();
  await expect(rich.locator("ol > li > ul")).toHaveCount(1);
  await expect(rich.locator("code")).toHaveText("`code`");
  await rich.evaluate(element => { element.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" })); });
  await source(page);
  await page.getByRole("button", { name: "Rich text", exact: true }).click();
  await expect(rich.locator("ol > li > ul")).toHaveCount(1);
  await expect(rich.locator("code")).toHaveText("`code`");
  await expect(rich.locator("p").filter({ hasText: "- keep this literal" })).toHaveCount(1);
  await (await source(page)).fill("![Logo](logo.png)\n\n<div>Preserve this HTML source</div>");
  await expect(page.getByRole("button", { name: "Rich text", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(await source(page)).toHaveValue("![Logo](logo.png)\n\n<div>Preserve this HTML source</div>");
});

test("failed saves retain text and browser drafts recover after reload", async ({ page }) => {
  await page.goto("/#document-editor");
  await page.getByRole("checkbox", { name: "Fail the next save" }).check();
  await (await source(page)).fill("# A recoverable draft");
  await page.getByRole("button", { name: "Save document", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("The save failed");
  await expect(page.getByRole("textbox", { name: "Markdown source" })).toHaveValue("# A recoverable draft");
  page.on("dialog", dialog => { void dialog.accept(); });
  await page.reload();
  await page.getByRole("button", { name: "Restore draft", exact: true }).click();
  await expect(await source(page)).toHaveValue("# A recoverable draft");
  await page.getByRole("button", { name: "Save document", exact: true }).click();
  await expect(page.locator(".pk-document-editor-header").getByRole("status")).toHaveText("All changes saved");
  expect(await page.evaluate(() => localStorage.getItem("evenkit.catalog.document-editor.draft"))).toBeNull();
});

test("an older save does not mark newer edits as saved", async ({ page }) => {
  await page.goto("/#document-editor");
  await page.getByRole("checkbox", { name: "Delay saves" }).check();
  const markdown = await source(page);
  await markdown.fill("First saved version");
  await page.getByRole("button", { name: "Save document", exact: true }).click();
  await expect(page.locator(".pk-document-editor-header").getByRole("status")).toHaveText("Saving…");
  await markdown.fill("Newer edits while saving");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("evenkit.catalog.document-editor.saved"))).toBe("First saved version");
  await expect(markdown).toHaveValue("Newer edits while saving");
  await expect(page.locator(".pk-document-editor-header").getByRole("status")).toHaveText("Unsaved changes");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("evenkit.catalog.document-editor.saved"))).toBe("Newer edits while saving");
});

test("tree keyboard navigation retries lazy loads and folder picker limits selection", async ({ page }) => {
  await page.goto("/#document-workspace");
  const tree = page.getByRole("tree", { name: "Documents", exact: true });
  const product = tree.getByRole("treeitem", { name: "Product", exact: true });
  await product.focus();
  await product.press("ArrowRight");
  await expect(tree.getByRole("treeitem", { name: "Release notes", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(product).toBeFocused();
  await product.press("ArrowLeft");
  await expect(product).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("checkbox", { name: "Fail the next folder load" }).check();
  await product.focus(); await product.press("r");
  const research = tree.getByRole("treeitem", { name: "Research", exact: true });
  await expect(research).toBeFocused();
  await research.press("ArrowRight");
  await expect(tree.getByRole("button", { name: "Retry Research" })).toBeVisible();
  await research.press("ArrowRight");
  await expect(tree.getByRole("treeitem", { name: "Interviews", exact: true })).toBeVisible();
  await research.press("ArrowRight");
  await expect(tree.getByRole("treeitem", { name: "Interviews", exact: true })).toBeFocused();
  await page.keyboard.press("End");
  await expect(tree.getByRole("treeitem", { name: "Studies", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Choose folder", exact: true }).click();
  const picker = page.getByRole("dialog");
  await expect(picker.getByRole("treeitem", { name: "Release notes", exact: true })).toHaveCount(0);
  await picker.getByRole("treeitem", { name: "Archive", exact: true }).click();
  await picker.getByRole("button", { name: "Use folder" }).click();
  await expect(page.getByRole("button", { name: "Choose folder: Archive" })).toBeVisible();
  const separator = page.getByRole("separator", { name: "Resize document navigation" });
  await separator.focus(); await separator.press("ArrowRight");
  await expect(separator).toHaveAttribute("aria-valuenow", "32");
  await separator.press("End"); await expect(separator).toHaveAttribute("aria-valuenow", "60");
  await page.getByRole("button", { name: "Choose folder: Archive" }).click();
  await page.locator("[data-preview-workspace-switch]").evaluate(button => { (button as HTMLButtonElement).click(); });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Choose folder", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Use folder" })).toBeDisabled();
  await expect(page.getByRole("dialog").getByRole("treeitem", { name: "Handbook", exact: true })).toBeVisible();
});

test("workspace advances revisions across saves and recovers failed document loads", async ({ page }) => {
  await page.goto("/#document-workspace");
  await page.getByRole("checkbox", { name: "Fail the next document load" }).check();
  await page.getByRole("treeitem", { name: "Release notes", exact: true }).click();
  await page.getByRole("button", { name: "Retry document" }).click();
  const markdown = await source(page);
  await markdown.fill("Version two");
  await page.getByRole("button", { name: "Save document", exact: true }).click();
  await expect(page.getByText("1 workspace saves completed.", { exact: true })).toBeVisible();
  await markdown.fill("Version three");
  await page.getByRole("button", { name: "Save document", exact: true }).click();
  await expect(page.getByText("2 workspace saves completed.", { exact: true })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await markdown.fill("Unsaved version four");
  await page.getByRole("treeitem", { name: "Project brief", exact: true }).click();
  const confirm = page.getByRole("dialog", { name: "Leave this document?" });
  await confirm.getByRole("button", { name: "Keep editing" }).click();
  await expect(markdown).toHaveValue("Unsaved version four");
});

test("mobile document selection transfers focus and returns to the selected tree item", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#document-workspace");
  const release = page.getByRole("treeitem", { name: "Release notes", exact: true });
  await release.focus(); await release.press("Enter");
  await expect(page.locator(".pk-document-workspace-detail")).toBeFocused();
  await expect(page.getByRole("textbox", { name: "Document content" })).toBeVisible();
  await page.getByRole("button", { name: "Back to folders", exact: true }).click();
  await expect(release).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("the document tree follows its available pane width inside a wide desktop page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#document-workspace");
  const workspace = page.locator(".pk-document-workspace");
  const resize = workspace.getByRole("separator", { name: "Resize document navigation" });
  await expect(resize).toBeVisible();
  await workspace.evaluate(element => { element.style.width = "430px"; element.setAttribute("dir", "rtl"); });
  await expect(resize).toBeHidden();
  const release = workspace.getByRole("treeitem", { name: "Release notes", exact: true });
  expect(await release.locator(".pk-tree-label").evaluate(label => label.clientWidth)).toBeGreaterThan(200);
  await release.press("Enter");
  await expect(workspace.locator(".pk-document-workspace-detail")).toBeFocused();
  await workspace.getByRole("button", { name: "Back to folders" }).click();
  await expect(release).toBeFocused();
  await workspace.evaluate(element => { element.style.width = ""; });
  await expect(resize).toBeVisible();
  await expect(release).toBeFocused();
});
