import { expect, test } from "@playwright/test";

test("RTL board moves and rollback notices follow live language without resetting list order", async ({ page }) => {
  await page.goto("/#localization");
  const region = page.getByRole("region", { name: "Localized workflow examples", exact: true });
  const board = region.getByRole("region", { name: "Host work board", exact: true });
  const queued = board.getByRole("region", { name: "Host queued", exact: true });
  const review = board.getByRole("region", { name: "Host review", exact: true });
  await page.clock.install();
  await queued.getByRole("button", { name: "Host research verschieben", exact: true }).focus();
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(review.getByRole("button", { name: "Host research verschieben", exact: true })).toBeFocused();
  await expect(board.getByRole("status")).toHaveText("Reihenfolge wird gespeichert…");
  await region.getByRole("button", { name: "Use English workflow labels", exact: true }).click();
  await expect(board.getByRole("status")).toHaveText("Saving order…");
  await expect(region.getByRole("region", { name: "Host ordered list", exact: true }).getByRole("region", { name: "Items", exact: true })).toBeVisible();
  await page.clock.runFor(1000);
  await expect(queued.getByRole("button", { name: "Move Host research", exact: true })).toBeVisible();
  await expect(board.getByRole("alert")).toHaveText("Host service unavailable. The previous order was restored.");
  await region.getByRole("button", { name: "Use German workflow labels", exact: true }).click();
  await expect(board.getByRole("alert")).toHaveText("Host service unavailable. Die vorherige Reihenfolge wurde wiederhergestellt.");
});

test("image crop errors and completed export use current messages without losing pixels", async ({ page }) => {
  await page.goto("/#localization");
  const region = page.getByRole("region", { name: "Localized workflow examples", exact: true });
  const editor = region.locator(".pk-image-editor");
  const data = await page.evaluate(() => {
    const canvas = document.createElement("canvas"); canvas.width = 128; canvas.height = 128;
    const context = canvas.getContext("2d")!; context.fillStyle = "#336699"; context.fillRect(0, 0, 128, 128);
    return canvas.toDataURL("image/png").split(",")[1]!;
  });
  await editor.getByLabel("Bild wählen", { exact: true }).setInputFiles({ name: "Host image.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") });
  await expect(editor.getByRole("img", { name: "Bildvorschau", exact: true })).toBeVisible();
  await editor.getByRole("slider", { name: "Vergrößerung", exact: true }).press("End");
  await expect(editor.getByRole("alert")).toHaveText("Mindestens 32 × 32 Pixel erforderlich.");
  await region.getByRole("button", { name: "Use English workflow labels", exact: true }).click();
  const zoom = editor.getByRole("slider", { name: "Zoom", exact: true });
  await expect(zoom).toHaveValue("8");
  await expect(editor.getByRole("alert")).toContainText("The crop must provide at least 32 × 32 pixels.");
  await zoom.press("Home");
  await editor.getByRole("button", { name: "Save image", exact: true }).click();
  await region.getByRole("button", { name: "Use German workflow labels", exact: true }).click();
  await expect(editor.locator(".pk-image-editor-status")).toHaveText("Bild bereit: 128 × 128 Pixel.");
  await expect(editor.getByRole("slider", { name: "Vergrößerung", exact: true })).toHaveValue("1");
  expect(await editor.locator("canvas").evaluate(canvas => [...(canvas as HTMLCanvasElement).getContext("2d")!.getImageData(64, 64, 1, 1).data])).toEqual([51, 102, 153, 255]);
  await region.getByRole("checkbox", { name: "Return blank service errors", exact: true }).check();
  await editor.getByRole("button", { name: "Bild speichern", exact: true }).click();
  await expect(editor.getByRole("alert")).toHaveText("Das Bild konnte nicht gespeichert werden.");
});

test("scheduler keeps invalid draft and pending save across external locale changes", async ({ page }) => {
  await page.goto("/#localization");
  const region = page.getByRole("region", { name: "Localized workflow examples", exact: true, includeHidden: true });
  await region.getByRole("button", { name: "Termin erstellen", exact: true }).click();
  const dialog = page.locator(".pk-scheduler-dialog");
  await expect(dialog).toHaveCSS("direction", "rtl");
  await dialog.getByRole("textbox", { name: "Termintitel", exact: true }).fill("Host appointment");
  await dialog.getByRole("textbox", { name: "Ende", exact: true }).fill("2026-11-19T09:00");
  await dialog.getByRole("button", { name: "Termin speichern", exact: true }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Das Ende muss nach dem Beginn liegen.");
  // A host can replace its locale while a modal owns focus; this simulates that external update.
  await region.getByRole("button", { name: "Use English workflow labels", exact: true, includeHidden: true }).evaluate(button => (button as HTMLButtonElement).click());
  await expect(dialog.getByRole("textbox", { name: "Event title", exact: true })).toHaveValue("Host appointment");
  await expect(dialog.getByRole("alert")).toHaveText("The end must be after the start.");
  await dialog.getByRole("textbox", { name: "Ends", exact: true }).fill("2026-11-19T11:00");
  await dialog.getByRole("button", { name: "Save event", exact: true }).click();
  await region.getByRole("button", { name: "Use German workflow labels", exact: true, includeHidden: true }).evaluate(button => (button as HTMLButtonElement).click());
  await expect(dialog).toBeHidden();
  await expect(region.locator(".pk-scheduler-notice")).toHaveText("Termin gespeichert.");
  await expect(region.getByRole("button", { name: /Host appointment/ })).toBeVisible();
  await region.getByRole("checkbox", { name: "Return blank service errors", exact: true }).check();
  await region.getByRole("button", { name: /Host appointment/ }).click();
  await dialog.getByRole("button", { name: "Termin speichern", exact: true }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Der Termin konnte nicht gespeichert werden.");
});

test("CSV validation and reports retranslate while host failures and formula protection remain intact", async ({ page }) => {
  await page.goto("/#localization");
  const region = page.getByRole("region", { name: "Localized workflow examples", exact: true });
  const flow = region.getByRole("region", { name: "Host contact import", exact: true });
  await flow.getByLabel("CSV-Datei", { exact: true }).setInputFiles({ name: "Host contacts.csv", mimeType: "text/csv", buffer: Buffer.from("Name,Email\n,missing@example.com\n=1+1,\nHost blocked,blocked@example.com\n") });
  await flow.getByRole("button", { name: "Zeilen prüfen", exact: true }).click();
  await expect(flow).toContainText("Host name fehlt.");
  await region.getByRole("button", { name: "Use English workflow labels", exact: true }).click();
  await expect(flow).toContainText("Host name is required.");
  await page.clock.install();
  await flow.getByRole("button", { name: "Import valid rows", exact: true }).click();
  await expect(flow.locator(".pk-csv-notice")).toHaveText("Importing rows…");
  await region.getByRole("button", { name: "Use German workflow labels", exact: true }).click();
  await expect(flow.locator(".pk-csv-notice")).toHaveText("Zeilen werden importiert…");
  await page.clock.runFor(1000);
  await expect(flow.locator(".pk-csv-notice")).toHaveText("Import beendet. 0 importiert; 1 verbleiben.");
  await expect(flow).toContainText("Host row rejected.");
  const download = page.waitForEvent("download");
  await flow.getByRole("link", { name: "Fehlerbericht herunterladen", exact: true }).click();
  const stream = await (await download).createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const report = Buffer.concat(chunks).toString("utf8");
  expect(report).toContain('"Quellzeile"');
  expect(report).toContain("Host name fehlt.");
  expect(report).toContain("Host row rejected.");
  expect(report).toContain('"\'=1+1"');
  await region.getByRole("checkbox", { name: "Return blank service errors", exact: true }).check();
  await flow.getByRole("button", { name: "Übrige Zeilen erneut importieren", exact: true }).click();
  await page.clock.runFor(1000);
  await expect(flow).toContainText("Prüfen Sie die CSV-Daten.");
});
