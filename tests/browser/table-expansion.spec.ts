import { expect, test, type Page } from "@playwright/test";

async function choose(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
const footer = (page: Page) => page.locator(".pk-data-table-footer").getByRole("status");
const row = (page: Page, number: number) => page.locator(`[data-table-record="project-${number}"]`);
const storageKey = 'evenkit.table-views:[1,"studio","catalog-user","editor","project-directory","1"]';

test("expanded details retry and collapse restore focus without losing remote selection", async ({ page }) => {
  await page.goto("/#expanded-table-rows");
  await expect(footer(page)).toHaveText("1–200 of 1,200 records · 0 selected");
  await page.getByRole("button", { name: "Fail next detail request", exact: true }).click();
  await row(page, 1).getByRole("button", { name: "Show details for Project 0001", exact: true }).click();
  const details = page.getByRole("region", { name: "Details for Project 0001", exact: true });
  await expect(details.getByRole("alert")).toHaveText("Details could not be loaded.");
  await details.getByRole("button", { name: "Retry details", exact: true }).click();
  await expect(details.locator(".pk-table-row-details")).toBeFocused();
  await expect(details).toContainText("belongs to Studio");
  await expect(details.locator(".pk-table-row-details")).toBeFocused();
  await expect(page.getByRole("table", { name: "Workspace projects", exact: true })).toHaveAttribute("aria-rowcount", "202");
  await expect(row(page, 2)).toHaveAttribute("aria-rowindex", "4");
  await details.getByRole("button", { name: "Collapse details", exact: true }).click();
  await expect(row(page, 1).getByRole("button", { name: "Show details for Project 0001", exact: true })).toBeFocused();
  await row(page, 1).getByRole("checkbox", { name: "Select Project 0001", exact: true }).check();
  await page.getByRole("button", { name: "Next page", exact: true }).click();
  await expect(footer(page)).toHaveText("201–400 of 1,200 records · 1 selected");
  await page.getByRole("button", { name: "Sort by Owner", exact: true }).click();
  await expect(footer(page)).toHaveText("1–200 of 1,200 records · 1 selected");
  await page.getByRole("button", { name: "Display settings", exact: true }).click();
  await expect(page.locator(".pk-column-settings").getByRole("checkbox", { name: "Project", exact: true })).toBeDisabled();
  await page.locator(".pk-column-settings").getByRole("checkbox", { name: "Owner", exact: true }).uncheck();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("columnheader", { name: "Sort by Owner", exact: true })).toHaveCount(0);
  await expect(footer(page)).toContainText("1 selected");
  await choose(page, "Project phase", "Active");
  await expect(footer(page)).toHaveText("1–200 of 800 records · 0 selected");
});

test("expanded details stay inside the table viewport while panning in either direction", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/#expanded-table-rows");
  await row(page, 1).getByRole("button", { name: "Show details for Project 0001" }).click();
  await expect(page.locator(".pk-table-row-details")).toContainText("belongs to Studio");
  const scroll = page.locator(".pk-data-table-scroll");
  for (const dir of ["ltr", "rtl"] as const) {
    for (const end of [false, true]) {
      await scroll.evaluate((element, config) => {
        element.setAttribute("dir", config.dir);
        element.scrollLeft = config.end ? (config.dir === "rtl" ? -1 : 1) * element.scrollWidth : 0;
      }, { dir, end });
      await expect.poll(() => scroll.evaluate(element => {
        const viewport = element.getBoundingClientRect();
        return ["caption > span", ".pk-table-row-details"].every(selector => {
          const content = element.querySelector(selector)!.getBoundingClientRect();
          return content.left >= viewport.left && content.right <= viewport.right;
        });
      })).toBe(true);
    }
  }
});

test("virtual navigation reaches unmounted rows and preserves offscreen drafts and row positions", async ({ page }) => {
  await page.goto("/#virtualized-table");
  await expect(footer(page)).toContainText("of 1,200 records");
  await expect.poll(() => page.locator("[data-table-record]").count()).toBeLessThan(40);
  const table = page.getByRole("table", { name: "Workspace projects", exact: true });
  await expect(table).toHaveAttribute("aria-rowcount", "201");
  await page.getByRole("spinbutton", { name: "Go to row on this page", exact: true }).fill("180");
  await page.getByRole("button", { name: "Go to row", exact: true }).click();
  await expect(row(page, 180)).toBeFocused();
  await expect(row(page, 180)).toHaveAttribute("aria-rowindex", "181");
  await expect(row(page, 180)).toBeInViewport();
  await expect.poll(() => row(page, 180).evaluate(element => {
    const header = element.closest("table")!.querySelector("thead")!.getBoundingClientRect();
    return element.getBoundingClientRect().top - header.bottom;
  })).toBeGreaterThanOrEqual(-1);
  await page.keyboard.press("Tab");
  await expect(row(page, 180).getByRole("button", { name: "Show details for Project 0180", exact: true })).toBeFocused();
  await row(page, 180).getByRole("button", { name: "Edit Owner of Project 0180", exact: true }).click();
  const draft = row(page, 180).getByRole("textbox", { name: "Owner of Project 0180", exact: true });
  await draft.fill("A preserved draft");
  await page.locator(".pk-data-table-scroll").evaluate(node => { node.scrollTop = 0; });
  await expect(row(page, 1)).toBeAttached();
  await expect(draft).toHaveValue("A preserved draft");
  await expect(draft).toBeFocused();
  await page.getByRole("button", { name: "Show all rows on this page", exact: true }).click();
  await expect(page.locator("[data-table-record]")).toHaveCount(200);
  await expect(draft).toHaveValue("A preserved draft");
  const indices = await table.locator("tr[aria-rowindex]").evaluateAll(nodes => nodes.map(node => Number(node.getAttribute("aria-rowindex"))));
  expect(indices).toEqual(Array.from({ length: 201 }, (_, index) => index + 1));
  const snapshot = await table.ariaSnapshot();
  expect(snapshot).toContain("Project 0200");
  await page.getByRole("button", { name: "Render visible rows", exact: true }).click();
  await expect.poll(() => page.locator("[data-table-record]").count()).toBeLessThan(40);
  await expect(draft).toHaveValue("A preserved draft");
  await page.setViewportSize({ width: 760, height: 900 });
  await page.getByRole("button", { name: "Go to row", exact: true }).click();
  await expect(row(page, 180)).toBeFocused();
  await expect(row(page, 180)).toBeInViewport();
  await expect(draft).toHaveValue("A preserved draft");
});

test("cell saves recover errors and explicit conflicts, and ignore held saves after a scope change", async ({ page }) => {
  await page.goto("/#editable-table");
  await expect(footer(page)).toContainText("of 1,200 records");
  await choose(page, "Cell save behavior", "Return a save error");
  await row(page, 1).getByRole("button", { name: "Edit Owner of Project 0001", exact: true }).click();
  const editor = row(page, 1).getByRole("group", { name: "Owner of Project 0001", exact: true });
  const input = editor.getByRole("textbox");
  await input.fill("Local owner");
  await input.press("Enter");
  await expect(editor.getByRole("alert")).toContainText("owner could not be saved");
  await expect(input).toHaveValue("Local owner");
  await page.getByRole("button", { name: "Update first owner elsewhere", exact: true }).click();
  await expect(editor.getByRole("alert")).toContainText("changed while you were editing");
  await expect(editor.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
  await editor.getByRole("button", { name: "Use latest value", exact: true }).click();
  await expect(input).toHaveValue("Updated by another session");
  await choose(page, "Cell save behavior", "Save normally");
  await input.fill("Accepted owner");
  await input.press("Enter");
  await expect(editor.getByRole("status")).toHaveText("Changes saved.");
  await expect(editor.getByRole("button", { name: "Edit Owner of Project 0001", exact: true })).toBeFocused();
  await choose(page, "Cell save behavior", "Hold the save response");
  await editor.getByRole("button", { name: "Edit Owner of Project 0001", exact: true }).click();
  await input.fill("Obsolete owner");
  await input.press("Enter");
  await expect(page.getByRole("button", { name: "Finish held cell save", exact: true })).toBeVisible();
  await choose(page, "Workspace", "Research");
  await expect(footer(page)).toContainText("of 1,200 records");
  await page.getByRole("button", { name: "Finish held cell save", exact: true }).click();
  await expect(row(page, 1)).toContainText("Research team");
  await expect(row(page, 1)).not.toContainText("Obsolete owner");
  await choose(page, "Workspace", "Studio");
  await expect(row(page, 1)).toContainText("Accepted owner");
  await choose(page, "Permission", "Can view");
  await expect(footer(page)).toContainText("of 1,200 records");
  await expect(row(page, 1).getByRole("button", { name: "Edit Owner of Project 0001", exact: true })).toHaveCount(0);
});

test("saved views restore complete settings on page zero and persist CRUD across reload", async ({ page }) => {
  await page.goto("/#saved-table-views");
  await expect(footer(page)).toContainText("of 1,200 records");
  await choose(page, "Project phase", "Active");
  await choose(page, "Rows per page", "25");
  await page.getByRole("button", { name: "Sort by Owner", exact: true }).click();
  await page.getByRole("button", { name: "Display settings", exact: true }).click();
  await page.locator(".pk-column-settings").getByRole("checkbox", { name: "Phase", exact: true }).uncheck();
  await choose(page, "Row spacing", "Compact");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Manage saved views", exact: true }).click();
  await page.getByRole("textbox", { name: "View name", exact: true }).fill("Active projects");
  await page.getByRole("button", { name: "Save as new view", exact: true }).click();
  await expect(page.locator(".pk-saved-table-views-status")).toHaveText("View saved.");
  await page.reload();
  await choose(page, "Saved view", "Active projects");
  await expect(footer(page)).toHaveText("1–25 of 800 records · 0 selected");
  await expect(page.getByRole("combobox", { name: "Project phase", exact: true })).toContainText("Active");
  await expect(page.locator(".pk-data-table")).toHaveAttribute("data-density", "compact");
  await expect(page.getByRole("columnheader", { name: "Sort by Phase", exact: true })).toHaveCount(0);
  await expect(page.getByRole("columnheader", { name: "Sort by Owner", exact: true })).toHaveAttribute("aria-sort", "ascending");
  await page.getByRole("button", { name: "Next page", exact: true }).click();
  await expect(footer(page)).toHaveText("26–50 of 800 records · 0 selected");
  await choose(page, "Project phase", "All phases");
  await page.getByRole("button", { name: "Apply selected view", exact: true }).click();
  await expect(footer(page)).toHaveText("1–25 of 800 records · 0 selected");
  await page.getByRole("button", { name: "Manage saved views", exact: true }).click();
  await page.getByRole("textbox", { name: "View name", exact: true }).fill("Team review");
  await page.getByRole("button", { name: "Rename selected view", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Saved view", exact: true })).toContainText("Team review");
  await page.getByRole("searchbox", { name: "Search workspace projects", exact: true }).fill("Project 00");
  await page.getByRole("button", { name: "Update selected view", exact: true }).click();
  await expect(page.locator(".pk-saved-table-views-status")).toHaveText("View updated.");
  await choose(page, "Workspace", "Research");
  await expect(page.getByRole("combobox", { name: "Saved view", exact: true })).toBeDisabled();
  await choose(page, "Workspace", "Studio");
  await choose(page, "Saved view", "Team review");
  await expect(page.getByRole("searchbox", { name: "Search workspace projects", exact: true })).toHaveValue("Project 00");
  await page.getByRole("button", { name: "Manage saved views", exact: true }).click();
  await page.getByRole("button", { name: "Delete selected view", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "View name", exact: true })).toBeFocused();
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Saved view", exact: true })).toBeDisabled();
});

test("malformed persistence requires explicit discard and write failures do not claim success", async ({ page }) => {
  await page.addInitScript(key => window.localStorage.setItem(key, '{"version":999}'), storageKey);
  await page.goto("/#saved-table-views");
  await expect(page.locator(".pk-saved-table-views").getByRole("alert")).toContainText("schema or scope");
  await expect(page.getByRole("combobox", { name: "Saved view", exact: true })).toBeDisabled();
  expect(await page.evaluate(key => window.localStorage.getItem(key), storageKey)).toBe('{"version":999}');
  await page.getByRole("button", { name: "Disable saved views", exact: true }).click();
  await expect(page.getByRole("button", { name: "Retry saved views", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Discard unavailable saved views", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Enable saved views", exact: true }).click();
  await page.getByRole("button", { name: "Discard unavailable saved views", exact: true }).click();
  await page.getByRole("button", { name: "Manage saved views", exact: true }).click();
  await page.getByRole("textbox", { name: "View name", exact: true }).fill("Local only");
  const composing = await page.getByRole("textbox", { name: "View name", exact: true }).evaluate(node => {
    const event = new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true });
    node.dispatchEvent(event); return event.defaultPrevented;
  });
  expect(composing).toBe(false);
  await expect(page.locator(".pk-saved-table-views-status")).not.toHaveText("View saved.");
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("Quota exceeded", "QuotaExceededError"); }; });
  await page.getByRole("button", { name: "Save as new view", exact: true }).click();
  await expect(page.locator(".pk-saved-table-views").getByRole("alert")).toContainText("could not be read or written");
  await expect(page.locator(".pk-saved-table-views-status")).not.toHaveText("View saved.");
  expect(await page.evaluate(key => window.localStorage.getItem(key), storageKey)).toBeNull();
});

test("table locale changes preserve drafts and retranslate saved and failed states without refetch", async ({ page }) => {
  await page.goto("/#editable-table");
  await expect(footer(page)).toContainText("of 1,200 records");
  await row(page, 1).getByRole("checkbox", { name: "Select Project 0001", exact: true }).check();
  await row(page, 1).getByRole("button", { name: "Edit Owner of Project 0001", exact: true }).click();
  const input = row(page, 1).getByRole("textbox", { name: "Owner of Project 0001", exact: true });
  await input.fill("Draft across languages");
  await page.getByRole("button", { name: "Manage saved views", exact: true }).click();
  await page.getByRole("textbox", { name: "View name", exact: true }).fill("Review");
  await page.getByRole("button", { name: "Save as new view", exact: true }).click();
  await expect(page.locator(".pk-saved-table-views-status")).toHaveText("View saved.");
  await page.getByRole("button", { name: "Fail next detail request", exact: true }).click();
  await row(page, 1).getByRole("button", { name: "Show details for Project 0001", exact: true }).click();
  await expect(page.locator(".pk-table-row-details").getByRole("alert")).toHaveText("Details could not be loaded.");
  const calls = await page.getByRole("status", { name: "Table request count", exact: true }).textContent();
  await page.getByRole("group", { name: "Table language", exact: true }).getByRole("button", { name: "Deutsch", exact: true }).click();
  await expect(input).toHaveValue("Draft across languages");
  await expect(page.locator(".pk-saved-table-views-status")).toHaveText("Ansicht gespeichert.");
  await expect(page.locator(".pk-table-row-details").getByRole("alert")).toHaveText("Details konnten nicht geladen werden.");
  await expect(footer(page)).toHaveText("1–200 von 1.200 Datensätzen · 1 ausgewählt");
  await expect(page.getByRole("columnheader", { name: "Zeilendetails", exact: true })).toBeAttached();
  await expect(page.getByRole("status", { name: "Table request count", exact: true })).toHaveText(calls ?? "");
  await page.getByRole("button", { name: "Return an invalid table page", exact: true }).click();
  await expect(page.locator(".pk-data-table").getByRole("alert")).toContainText("ungültige Seite");
  const failedCalls = await page.getByRole("status", { name: "Table request count", exact: true }).textContent();
  await page.getByRole("button", { name: "العربية", exact: true }).click();
  await expect(page.locator(".pk-data-table").getByRole("alert")).toContainText("أعاد الخادم صفحة أو عددًا غير صالح.");
  await expect(page.getByRole("status", { name: "Table request count", exact: true })).toHaveText(failedCalls ?? "");
  await expect(page.locator(".pk-data-table")).toHaveAttribute("dir", "rtl");
  await page.getByRole("button", { name: "حاول مرة أخرى", exact: true }).click();
  await expect(row(page, 1)).toBeAttached();
  await page.getByRole("button", { name: "Use LTR table", exact: true }).click();
  await expect(page.locator(".pk-data-table")).toHaveAttribute("dir", "ltr");
  await page.getByRole("button", { name: "إعدادات العرض", exact: true }).click();
  expect(await page.locator(".pk-column-settings").evaluate(node => getComputedStyle(node).direction)).toBe("ltr");
  await page.keyboard.press("Escape");
  const icon = row(page, 2).locator('.pk-data-table-expansion [aria-expanded="false"] .pk-icon');
  expect(await icon.evaluate(node => getComputedStyle(node).transform)).toBe("matrix(1, 0, 0, 1, 0, 0)");
});
