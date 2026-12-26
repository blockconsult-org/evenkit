import { expect, test } from "@playwright/test";
import { pausePendingClock } from "../verification/pending-clock.js";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a2ioAAAAASUVORK5CYII=", "base64");

test("profile block keeps drafts and translates retained failures and save feedback", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-10-25T08:00:00Z") });
  await page.goto("/#localization");
  const example = page.getByRole("region", { name: "Localized registry examples", exact: true });
  const block = example.getByRole("region", { name: "Localized profile block", exact: true });
  await block.getByRole("textbox", { name: "Vollständiger Name", exact: true }).fill("Saved host name");
  await page.clock.pauseAt(new Date("2026-10-25T09:00:00Z"));
  await block.getByRole("button", { name: "Profil speichern", exact: true }).click();
  await example.getByRole("button", { name: "العربية", exact: true }).click();
  await expect(block.getByText("جارٍ حفظ الملف…", { exact: true })).toBeVisible();
  await page.clock.runFor(950);
  await expect(block.getByRole("alert")).toHaveText("تعذر حفظ الملف.");
  await expect(block.getByRole("textbox", { name: "الاسم الكامل", exact: true })).toHaveValue("Saved host name");
  await example.getByRole("button", { name: "Deutsch", exact: true }).click();
  await expect(block.getByRole("alert")).toHaveText("Das Profil konnte nicht gespeichert werden.");
  await block.getByRole("button", { name: "Erneut speichern", exact: true }).click();
  await page.clock.runFor(950);
  await expect(block.getByText("Profil gespeichert.", { exact: true })).toBeVisible();
  await example.getByRole("button", { name: "العربية", exact: true }).click();
  await expect(block.getByText("تم حفظ الملف.", { exact: true })).toBeVisible();
  await expect(example.getByTestId("registry-results")).toHaveText("Profile: Saved host name. Image: None. Cancelled requests: 0.");
});

test("avatar block keeps the selected file and translates saved acknowledgement across remount", async ({ page }) => {
  await page.goto("/#localization");
  const example = page.getByRole("region", { name: "Localized registry examples", exact: true });
  const block = example.getByRole("region", { name: "Localized avatar block", exact: true });
  await block.getByLabel("Bild wählen", { exact: true }).setInputFiles({ name: "Host avatar.png", mimeType: "image/png", buffer: png });
  await pausePendingClock(page);
  await block.getByRole("button", { name: "Bild speichern", exact: true }).click();
  await example.getByRole("button", { name: "العربية", exact: true }).click();
  await expect(block.getByRole("list", { name: "الصورة المحددة", exact: true })).toContainText("Host avatar.png");
  await page.clock.runFor(950);
  await expect(block.getByText("تم حفظ الصورة.", { exact: true })).toBeVisible();
  await expect(example.getByTestId("registry-results")).toHaveText("Profile: Host person. Image: Host avatar.png. Cancelled requests: 0.");
  await example.getByRole("button", { name: "Deutsch", exact: true }).click();
  await expect(block.getByText("Bild gespeichert.", { exact: true })).toBeVisible();
  await block.getByRole("button", { name: "Bild entfernen", exact: true }).click();
  await example.getByRole("button", { name: "العربية", exact: true }).click();
  await expect(block.getByText("الإزالة غير محفوظة.", { exact: true })).toBeVisible();
  await block.getByRole("button", { name: "التراجع عن الإزالة", exact: true }).click();
  await expect(block.getByRole("button", { name: "حفظ الصورة", exact: true })).toBeDisabled();
});

test("document block keeps pending removal and restores the same IDs across languages", async ({ page }) => {
  await page.goto("/#localization");
  const example = page.getByRole("region", { name: "Localized registry examples", exact: true });
  const block = example.getByRole("region", { name: "Localized document block", exact: true });
  await example.getByRole("checkbox", { name: "Switch to Arabic during document removal", exact: true }).check();
  await block.getByRole("checkbox", { name: "Auswählen Host notes.txt", exact: true }).check();
  await block.getByRole("button", { name: "Auswahl entfernen", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await pausePendingClock(page);
  await dialog.getByRole("button", { name: "Einträge entfernen", exact: true }).click();
  await page.clock.runFor(250);
  await expect(dialog).toHaveAttribute("dir", "rtl");
  await expect(dialog).toHaveAccessibleName("إزالة العناصر المحددة؟");
  await expect(dialog.getByText("جارٍ إزالة العناصر…", { exact: true })).toBeVisible();
  await page.clock.runFor(700);
  await expect(dialog).not.toBeVisible();
  await expect(block.getByText("تمت إزالة ١ عنصر.", { exact: true })).toBeVisible();
  await expect(block.getByRole("checkbox", { name: "اختيار Host notes.txt", exact: true })).toHaveCount(0);
  await example.getByRole("button", { name: "Deutsch", exact: true }).click();
  await expect(block.getByText("1 Eintrag entfernt.", { exact: true })).toBeVisible();
  await block.getByRole("button", { name: "Entfernen rückgängig", exact: true }).click();
  await example.getByRole("button", { name: "العربية", exact: true }).click();
  await page.clock.runFor(950);
  await expect(block.getByText("تمت استعادة العناصر.", { exact: true })).toBeVisible();
  await expect(block.getByRole("checkbox", { name: "اختيار Host notes.txt", exact: true })).toBeVisible();
  await expect(example.getByTestId("registry-results")).toContainText("Cancelled requests: 0.");
});
