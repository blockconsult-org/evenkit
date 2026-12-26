import { expect, test, type Page } from "@playwright/test";

async function language(page: Page, name: string) {
  await page.getByRole("group", { name: "Authentication language", exact: true }).getByRole("button", { name, exact: true }).click();
}
async function choose(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test("auth locale changes retain credentials, validation and pending request identity", async ({ page }) => {
  await page.goto("/#login");
  const form = page.locator(".pk-auth-form");
  await form.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(form.getByText("Enter your email address.", { exact: true })).toBeVisible();
  await language(page, "Deutsch");
  await expect(form.getByText("Geben Sie Ihre E-Mail-Adresse ein.", { exact: true })).toBeVisible();
  await expect(form.getByText("Geben Sie Ihr Passwort ein.", { exact: true })).toBeVisible();
  await form.getByRole("textbox", { name: "E-Mail-Adresse", exact: true }).fill("person@example.test");
  await form.locator('[name="password"]').fill("fictional password");
  await choose(page, "Submission outcome", "Rejected request");
  await form.getByRole("button", { name: "Anmelden", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("Die Anfrage konnte nicht abgeschlossen werden.");
  await language(page, "العربية");
  await expect(form.getByRole("alert")).toContainText("تعذر إكمال الطلب. حاول مرة أخرى.");
  await expect(page.getByText("Preview requests: 1", { exact: true })).toBeVisible();
  await expect(form.locator('[name="password"]')).toHaveValue("fictional password");
  await expect(page.locator(".pk-auth-layout")).toHaveAttribute("dir", "rtl");
  await choose(page, "Submission outcome", "Pending");
  await form.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
  await language(page, "Deutsch");
  await expect(form.locator('[name="password"]')).toHaveAttribute("readonly");
  await expect(page.getByText("Preview requests: 2", { exact: true })).toBeVisible();
  await form.getByRole("button", { name: "Anfrage abbrechen", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("Anfrage abgebrochen. Sie können es erneut versuchen.");
  await language(page, "English");
  await expect(form.getByRole("alert")).toContainText("Request canceled. You can try again.");
  await expect(form.locator('[name="password"]')).toHaveValue("fictional password");
  await expect(page.getByText("Preview requests: 2", { exact: true })).toBeVisible();
});

test("password reset success stays private and retranslates after a pending request completes", async ({ page }) => {
  await page.goto("/#password-reset");
  const form = page.locator(".pk-auth-form");
  await form.getByRole("textbox", { name: "Email", exact: true }).fill("person@example.test");
  await choose(page, "Submission outcome", "Pending");
  await form.getByRole("button", { name: "Send reset instructions", exact: true }).click();
  await language(page, "Deutsch");
  await expect(form.getByRole("textbox", { name: "E-Mail-Adresse", exact: true })).toHaveValue("person@example.test");
  await page.getByRole("button", { name: "Complete preview request", exact: true }).click();
  const success = page.locator(".pk-auth-success");
  await expect(success).toBeFocused();
  await expect(success).toContainText("Falls ein Konto zu dieser E-Mail-Adresse existiert");
  await expect(success).not.toContainText("Reset request preview completed");
  await language(page, "العربية");
  await expect(success).toContainText("إذا كان هناك حساب مطابق لهذا البريد الإلكتروني");
  await expect(page.getByText("Preview requests: 1", { exact: true })).toBeVisible();
});

test("blank built-in diagnostics retain an accessible validation and failure message", async ({ page }) => {
  await page.goto("/#login");
  await page.getByRole("button", { name: "Use blank feedback overrides", exact: true }).click();
  const form = page.locator(".pk-auth-form");
  await form.getByRole("button", { name: "Sign in", exact: true }).click();
  const email = form.getByRole("textbox", { name: "Email", exact: true });
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toHaveAccessibleDescription("Enter your email address.");
  await email.fill("person@example.test");
  await form.locator('[name="password"]').fill("fictional password");
  await choose(page, "Submission outcome", "Rejected request");
  await form.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(form.getByRole("alert")).toBeFocused();
  await expect(form.getByRole("alert")).toContainText("We couldn’t complete your request. Please try again.");
});

test("signup keeps host policy text while confirmation and recovery messages change language", async ({ page }) => {
  await page.goto("/#signup");
  const form = page.locator(".pk-auth-form");
  await form.getByRole("textbox", { name: "Email", exact: true }).fill("person@example.test");
  await form.locator('[name="password"]').fill("short");
  await form.getByRole("button", { name: "Create account", exact: true }).click();
  await language(page, "Deutsch");
  await expect(form.locator(".pk-field-error").filter({ hasText: "Use at least 12 characters for this preview." })).toBeVisible();
  await expect(form.getByText("Bestätigen Sie Ihr Passwort.", { exact: true })).toBeVisible();
  await expect(form.locator('[name="password"]')).toHaveValue("short");
  await page.goto("/#new-password");
  await choose(page, "Recovery link state", "Expired");
  await language(page, "Deutsch");
  await expect(page.locator(".pk-auth-recovery")).toContainText("Dieser Link ist abgelaufen.");
  await language(page, "العربية");
  await expect(page.locator(".pk-auth-recovery")).toContainText("انتهت صلاحية هذا الرابط.");
  await expect(page.locator(".pk-auth-form")).toHaveCount(0);
});
