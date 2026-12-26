import { expect, test } from "@playwright/test";
import { pausePendingClock } from "../verification/pending-clock.js";

test("language changes retain drafts and retranslate pending and completed announcements", async ({ page }) => {
  await page.goto("/#localization");
  const workspace = page.getByTestId("localized-workspace");
  const language = page.getByRole("group", { name: "Example language", exact: true });
  await workspace.getByRole("button", { name: "Edit Project name", exact: true }).click();
  await workspace.getByRole("textbox", { name: "Project name", exact: true }).fill("A preserved draft");
  await language.getByRole("button", { name: "Deutsch", exact: true }).click();
  await expect(workspace.getByRole("textbox", { name: "Projektname", exact: true })).toHaveValue("A preserved draft");
  await expect(page.getByTestId("localized-number")).toHaveText("1.234,5");
  await expect(page.getByTestId("nested-labels")).toHaveText("Für die Zustellung benötigt · Empfohlen");
  await pausePendingClock(page);
  await workspace.getByRole("button", { name: "Vollständigen Projektnamen speichern", exact: true }).click();
  await expect(workspace.locator(".pk-inline-edit-status")).toHaveText("Änderungen werden gespeichert…");
  await language.getByRole("button", { name: "العربية", exact: true }).click();
  await expect(workspace).toHaveAttribute("dir", "rtl");
  await expect(workspace.locator(".pk-inline-edit-status")).toHaveText("جارٍ حفظ التغييرات…");
  await page.clock.fastForward(1000);
  await expect(workspace.locator(".pk-inline-edit-value")).toHaveText("A preserved draft");
  await expect(workspace.locator(".pk-inline-edit-status")).toHaveText("تم حفظ التغييرات.");
  await workspace.getByRole("button", { name: "إضافة جهة اتصال", exact: true }).click();
  await language.getByRole("button", { name: "Deutsch", exact: true }).press("Enter");
  await expect(workspace.locator(".pk-repeatable-status")).toHaveText("Kontakte werden aktualisiert…");
  await page.clock.fastForward(1000);
  await expect(workspace.locator(".pk-repeatable-status")).toHaveText("Kontakt 2 hinzugefügt.");
  await expect(language.getByRole("button", { name: "Deutsch", exact: true })).toBeFocused();
});

test("portal content inherits translated messages and explicit RTL direction at narrow width", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/#localization");
  await page.getByRole("group", { name: "Example language", exact: true }).getByRole("button", { name: "العربية", exact: true }).click();
  await page.getByRole("button", { name: "فتح تفاصيل المشروع", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "تفاصيل المشروع", exact: true });
  await expect(dialog).toHaveAttribute("dir", "rtl");
  await expect(dialog).toHaveAttribute("lang", "ar");
  expect(await dialog.evaluate(node => getComputedStyle(node).direction)).toBe("rtl");
  expect(await dialog.evaluate(node => node.closest('[data-testid="localized-workspace"]') === null)).toBe(true);
  await dialog.getByRole("button", { name: "تعديل اسم المشروع", exact: true }).click();
  await expect(dialog.getByRole("textbox", { name: "اسم المشروع", exact: true })).toBeFocused();
  await dialog.getByRole("textbox").fill("اسم طويل للمشروع لاختبار العرض على شاشة صغيرة");
  await dialog.getByRole("button", { name: "إلغاء", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "تعديل اسم المشروع", exact: true })).toBeFocused();
  expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await dialog.getByRole("button", { name: "إغلاق التفاصيل", exact: true }).click();
  await expect(page.getByRole("button", { name: "فتح تفاصيل المشروع", exact: true })).toBeFocused();
});
