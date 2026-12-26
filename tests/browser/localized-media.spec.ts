import { expect, test } from "@playwright/test";

const accepted = { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("Notes") };
const rejected = { name: "photo.png", mimeType: "image/png", buffer: Buffer.from("Image") };

test("file errors retranslate and cancelled or accepted resets survive host rerenders", async ({ page }) => {
  await page.goto("/#localization");
  const section = page.getByRole("region", { name: "Localized files example" });
  const form = section.getByTestId("localized-file-form");
  const input = form.getByLabel("Review files", { exact: true });
  await input.setInputFiles([accepted, rejected]);
  await expect(form.getByRole("alert")).toHaveText("photo.png: this file type is not accepted.");
  await section.getByRole("button", { name: "Translate file controls" }).click();
  await expect(form.getByRole("alert")).toHaveText("photo.png: Dateityp nicht erlaubt.");
  await form.getByRole("button", { name: "Reset review files" }).click();
  await expect(form.getByLabel("File reset attempts")).toHaveText("1");
  await expect(form.getByRole("alert")).toBeVisible();
  await expect.poll(() => input.evaluate(node => Array.from((node as HTMLInputElement).files ?? [], file => file.name))).toEqual(["notes.txt"]);
  await form.getByRole("checkbox", { name: "Keep files on reset" }).uncheck();
  await form.getByRole("button", { name: "Reset review files" }).click();
  await expect(form.getByLabel("File reset attempts")).toHaveText("2");
  await expect(form.getByRole("alert")).toHaveCount(0);
  await input.dispatchEvent("cancel");
  await expect(form).toContainText("Picker cancelled after reset 2.");
  await expect.poll(() => input.evaluate(node => Array.from((node as HTMLInputElement).files ?? [], file => file.name))).toEqual([]);
});

test("upload fallback errors retranslate while host errors and explicit formatting stay intact", async ({ page }) => {
  await page.goto("/#localization");
  const section = page.getByRole("region", { name: "Localized files example" });
  const queue = section.getByRole("group", { name: "Example uploads", exact: true });
  await queue.getByLabel("Example uploads", { exact: true }).setInputFiles([accepted, { ...accepted, name: "host.txt" }]);
  await expect(queue.getByText("The file could not be uploaded. Try again.", { exact: true })).toBeVisible();
  await expect(queue.getByText("Storage quota reached.", { exact: true })).toBeVisible();
  await section.getByRole("button", { name: "Translate file controls" }).click();
  await expect(queue.getByText("Die Datei konnte nicht hochgeladen werden.", { exact: true })).toBeVisible();
  await expect(queue.getByText("Storage quota reached.", { exact: true })).toBeVisible();
  await expect(queue.getByRole("button", { name: "notes.txt erneut versuchen" })).toBeVisible();
  await expect(queue).toHaveAttribute("dir", "rtl");
  for (const row of await queue.locator(".pk-file-row, .pk-file-input").all()) expect(await row.evaluate(node => getComputedStyle(node).direction)).toBe("rtl");
  const progress = section.getByRole("progressbar", { name: "Upload progress for Metrics.csv" });
  const expectedProgress = await page.evaluate(() => new Intl.NumberFormat("ar", { style: "percent", maximumFractionDigits: 0 }).format(0.25));
  await expect(progress).toHaveAttribute("aria-valuetext", expectedProgress);
});

test("translated preview recovery keeps host content, portal direction and local overrides", async ({ page }) => {
  await page.goto("/#localization");
  const section = page.getByRole("region", { name: "Localized files example" });
  await section.getByRole("button", { name: "Translate file controls" }).click();
  const launcher = section.getByRole("button", { name: "Preview translated file" });
  await launcher.click();
  const dialog = page.getByRole("dialog", { name: "Notes.txt", exact: true });
  await expect(dialog).toHaveAttribute("dir", "rtl");
  await expect(dialog.getByText("Vorschau abgelaufen", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Host access notice.", { exact: true })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Dateivorschau schließen", exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Vorschau für Notes.txt erneuern" }).click();
  await expect(dialog.getByRole("region", { name: "Vorschau von Notes.txt", exact: true })).toBeFocused();
  await expect(dialog.getByRole("region", { name: "Inhalt von Notes.txt", exact: true })).toHaveText("<script>host content stays text</script>");
  await expect(dialog.locator("script, iframe, object")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Return to files", exact: true }).click();
  await expect(launcher).toBeFocused();
});

test("invalid document identities retranslate without reloading the source", async ({ page }) => {
  await page.goto("/#localization");
  const section = page.getByRole("region", { name: "Localized files example" });
  const response = section.getByTestId("localized-document-response");
  await expect(response.getByRole("alert")).toHaveText("Documents must have unique, non-empty IDs.");
  const requests = await response.getByLabel("Document requests").textContent();
  await section.getByRole("button", { name: "Translate file controls" }).click();
  await expect(response.getByRole("alert")).toHaveText("Dokumente benötigen eindeutige IDs.");
  await expect(response.getByLabel("Document requests")).toHaveText(requests!);
});
