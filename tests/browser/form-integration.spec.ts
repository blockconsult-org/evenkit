import { expect, test, type Page } from "@playwright/test";

async function outcome(page: Page, name: string) {
  await page.getByRole("combobox", { name: "Form save outcome", exact: true }).click();
  await page.getByRole("option", { name, exact: true }).click();
}

test("integrated form validates, retains row identity and resets to accepted server values", async ({ page }) => {
  await page.goto("/#form-integration");
  const form = page.getByRole("form", { name: "Profile integration" });
  const name = form.getByRole("textbox", { name: "Display name", exact: true });
  await name.fill("");
  await form.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await name.fill("  Jamie Rivera  ");
  await form.getByRole("button", { name: "Add email", exact: true }).click();
  const second = form.getByRole("textbox", { name: "Contact 2 email", exact: true });
  await expect(second).toBeFocused();
  await second.fill("jamie@example.com");
  await form.getByRole("button", { name: "Remove Contact 1", exact: true }).click();
  await expect(form.getByRole("textbox", { name: "Contact 1 email", exact: true })).toHaveValue("jamie@example.com");
  await form.getByRole("combobox", { name: "Role", exact: true }).click();
  await page.getByRole("option", { name: "Engineer", exact: true }).click();
  await form.getByRole("checkbox", { name: "Receive project updates" }).uncheck();
  await form.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(form.getByRole("status").last()).toHaveText("Saved Jamie Rivera with 1 contact.");
  await expect(form.getByText("No unsaved changes", { exact: true })).toBeVisible();
  await expect(name).toHaveValue("Jamie Rivera");
  await name.fill("Discard this");
  await form.getByRole("button", { name: "Add email", exact: true }).click();
  await form.getByRole("button", { name: "Reset changes", exact: true }).click();
  await expect(name).toHaveValue("Jamie Rivera");
  await expect(form.getByRole("textbox", { name: /Contact \d email/ })).toHaveCount(1);
  await expect(form.getByRole("combobox", { name: "Role", exact: true })).toHaveText("Engineer");
  await expect(form.getByRole("checkbox", { name: "Receive project updates" })).not.toBeChecked();
  await expect(form.getByText("No unsaved changes", { exact: true })).toBeVisible();
});

test("integrated form preserves drafts on server errors and cancellation and can retry", async ({ page }) => {
  await page.goto("/#form-integration");
  const form = page.getByRole("form", { name: "Profile integration" });
  const name = form.getByRole("textbox", { name: "Display name", exact: true });
  await name.fill("Jamie Rivera");
  await outcome(page, "Connection failure");
  await form.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("could not be saved");
  await expect(name).toHaveValue("Jamie Rivera");
  await outcome(page, "Server field error");
  await form.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(form.getByText("That name is already in use. Choose another name.", { exact: true }).last()).toBeVisible();
  await outcome(page, "Save successfully");
  await name.fill("Jamie Chen");
  await form.getByRole("button", { name: "Save profile", exact: true }).click();
  await form.getByRole("button", { name: "Cancel save", exact: true }).click();
  await expect(form.getByRole("status").last()).toHaveText("Save cancelled. Your changes are still here.");
  await expect(form.getByRole("button", { name: "Save profile", exact: true })).toBeFocused();
  await expect(name).toHaveValue("Jamie Chen");
  await form.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(form.getByRole("status").last()).toHaveText("Saved Jamie Chen with 1 contact.");
});

test("integrated form rejects reentrant saves and malformed snapshots without losing drafts or focus", async ({ page }) => {
  await page.goto("/#form-integration");
  const form = page.getByRole("form", { name: "Profile integration" });
  const name = form.getByRole("textbox", { name: "Display name", exact: true });
  await name.fill("Pending profile");
  await outcome(page, "Hold response");
  await form.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(page.getByRole("button", { name: "Finish held save" })).toBeVisible();
  await form.evaluate(element => (element as HTMLFormElement).requestSubmit());
  await expect(name).toHaveAttribute("readonly", "");
  await expect(form.getByRole("button", { name: "Saving profile…", exact: true })).toHaveAttribute("aria-busy", "true");
  await form.getByRole("button", { name: "Cancel save" }).click();
  await expect(name).not.toHaveAttribute("readonly");
  await name.fill("Keep this draft");
  await page.getByRole("button", { name: "Finish held save" }).click();
  await expect(name).toHaveValue("Keep this draft");
  await expect(form.getByText("Unsaved changes", { exact: true })).toBeVisible();
  await outcome(page, "Malformed server response");
  await form.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(form.getByRole("alert")).toContainText("could not be saved");
  await expect(form.getByRole("textbox", { name: /Contact \d email/ })).toHaveCount(1);
  await expect(name).toHaveValue("Keep this draft");
  await outcome(page, "Server field error");
  await form.getByRole("button", { name: "Save profile", exact: true }).click();
  const outside = page.getByRole("combobox", { name: "Form save outcome", exact: true });
  await outside.focus();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(outside).toBeFocused();
});
