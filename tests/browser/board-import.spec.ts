import { expect, test } from "@playwright/test";

test("board keyboard moves roll back on failure and persist successful order", async ({ page }) => {
  await page.goto("/#kanban-board");
  const board = page.getByRole("region", { name: "Workspace release", exact: true });
  const planned = board.getByRole("region", { name: "Planned", exact: true });
  await page.getByRole("button", { name: "Fail next board save" }).click();
  const handle = board.getByRole("button", { name: "Move Interview workspace owners", exact: true });
  await handle.focus();
  await handle.press("Alt+ArrowDown");
  await expect(board.getByRole("alert")).toContainText("previous order was restored");
  await expect(planned.getByRole("heading", { level: 4 }).first()).toHaveText("Interview workspace owners");
  await expect(handle).toBeFocused();
  await handle.press("Alt+ArrowRight");
  await expect(board.getByRole("status")).toHaveText("Order saved.");
  await expect(board.getByRole("region", { name: "In progress", exact: true }).getByRole("heading", { name: "Interview workspace owners" })).toBeVisible();
  await page.reload();
  await expect(board.getByRole("region", { name: "In progress", exact: true }).getByRole("heading", { name: "Interview workspace owners" })).toBeVisible();
  await board.getByRole("searchbox", { name: "Filter cards" }).fill("theme");
  await expect(board.getByRole("heading", { level: 4 })).toHaveText(["Document theme tokens"]);
});

test("board pointer drag persists the moved card", async ({ page }) => {
  await page.goto("/#kanban-board");
  const board = page.getByRole("region", { name: "Workspace release", exact: true });
  const source = board.getByRole("button", { name: "Move Interview workspace owners", exact: true });
  const target = board.getByRole("region", { name: "Done", exact: true });
  await board.locator(".pk-kanban-columns").scrollIntoViewIfNeeded();
  const start = await source.boundingBox();
  const end = await target.boundingBox();
  expect(start).not.toBeNull(); expect(end).not.toBeNull();
  if (!start || !end) return;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height - 5, { steps: 8 });
  await page.mouse.up();
  await expect(target.getByRole("heading", { name: "Interview workspace owners" })).toBeVisible();
  await expect(board.getByRole("status")).toHaveText("Order saved.");
  const movedCard = target.locator(".pk-kanban-card").filter({ has: page.getByRole("heading", { name: "Interview workspace owners", exact: true }) });
  await movedCard.locator("summary").focus();
  await movedCard.locator("summary").press("Enter");
  await movedCard.getByLabel("Column for Interview workspace owners").selectOption("planned");
  await expect(board.getByRole("region", { name: "Planned", exact: true }).getByRole("heading", { name: "Interview workspace owners", exact: true })).toBeVisible();
  await expect(board.getByRole("button", { name: "Move Interview workspace owners", exact: true })).toBeFocused();
});

test("board native touch drag persists the moved card", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Native touch drag injection requires Chromium CDP; the pointer journey runs in every engine.");
  await page.goto("/#kanban-board");
  const board = page.getByRole("region", { name: "Workspace release", exact: true });
  await board.locator(".pk-kanban-columns").scrollIntoViewIfNeeded();
  const touchSource = await board.getByRole("button", { name: "Move Review empty states", exact: true }).boundingBox();
  const touchTarget = await board.getByRole("region", { name: "In progress", exact: true }).boundingBox();
  expect(touchSource).not.toBeNull(); expect(touchTarget).not.toBeNull();
  if (!touchSource || !touchTarget) return;
  const session = await context.newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: touchSource.x + touchSource.width / 2, y: touchSource.y + touchSource.height / 2 }] });
  await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: touchTarget.x + touchTarget.width / 2, y: touchTarget.y + touchTarget.height - 5 }] });
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(board.getByRole("region", { name: "In progress", exact: true }).getByRole("heading", { name: "Review empty states" })).toBeVisible();
  await expect(board.getByRole("status")).toHaveText("Order saved.");
  await session.detach();
});

test("CSV preview separates invalid and duplicate rows and retries only failed imports", async ({ page }) => {
  await page.goto("/#csv-import");
  const flow = page.getByRole("region", { name: "Import contacts", exact: true });
  await flow.getByLabel("CSV file", { exact: true }).setInputFiles({ name: "contacts.csv", mimeType: "text/csv", buffer: Buffer.from('Name,Email,Team\r\nMira,mira@example.com,Design\r\nJon,jon@example.com,Content\r\nBad,,Research\r\nMira,mira@example.com,Design\r\n"=SUM(1,2)",,Research\r\n') });
  await flow.getByRole("button", { name: "Preview rows" }).click();
  await expect(flow).toContainText("2 ready to import · 2 invalid · 1 duplicates skipped");
  await flow.getByRole("button", { name: "Import valid rows" }).click();
  await expect(flow.getByRole("status").first()).toHaveText("Import finished. 1 imported; 1 rows remain to import.");
  await flow.getByRole("button", { name: "Retry remaining rows" }).click();
  await expect(flow.getByRole("status").first()).toHaveText("Import finished. 2 imported; 0 rows remain to import.");
  const contacts = page.getByRole("region", { name: "Imported contacts", exact: true });
  await expect(contacts.getByRole("listitem")).toHaveCount(2);
  const download = page.waitForEvent("download");
  await flow.getByRole("link", { name: "Download error report" }).click();
  const report = await download;
  const stream = await report.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const content = Buffer.concat(chunks).toString("utf8");
  expect(content).toContain('"\'=SUM(1,2)"');
  expect(content).toContain("Email is required");
  expect(content).not.toContain("contact service timed out");
  await flow.getByRole("button", { name: "Start a new import" }).click();
  await expect(flow.getByLabel("CSV file", { exact: true })).toBeFocused();
  await expect(flow.getByLabel("CSV file", { exact: true })).toHaveValue("");
});

test("CSV cancellation retains committed rows and lets remaining rows resume", async ({ page }) => {
  await page.goto("/#csv-import");
  const flow = page.getByRole("region", { name: "Import contacts", exact: true });
  await flow.getByLabel("CSV file", { exact: true }).setInputFiles({ name: "contacts.csv", mimeType: "text/csv", buffer: Buffer.from("Name,Email\nMira,mira@example.com\nSam,sam@example.com\nLea,lea@example.com") });
  await flow.getByRole("button", { name: "Preview rows" }).click();
  await flow.getByRole("button", { name: "Import valid rows" }).click();
  await expect(page.getByRole("heading", { name: "Imported contacts (1)", exact: true })).toBeVisible();
  const cancel = flow.getByRole("button", { name: "Cancel import", exact: true });
  await cancel.focus();
  await cancel.press("Enter");
  await expect(flow.getByRole("status").first()).toContainText("Import stopped.");
  await expect(flow.getByRole("button", { name: "Retry remaining rows" })).toBeFocused();
  await flow.getByRole("button", { name: "Retry remaining rows" }).click();
  await expect(flow.getByRole("status").first()).toHaveText("Import finished. 3 imported; 0 rows remain to import.");
  await expect(page.getByRole("region", { name: "Imported contacts", exact: true }).getByRole("listitem")).toHaveCount(3);
});
