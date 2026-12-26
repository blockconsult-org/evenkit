import { expect, test } from "@playwright/test";

test("repeatable fields preserve row identity, native values and focus through add/remove", async ({ page }) => {
  await page.goto("/#repeatable-fields");
  const form = page.getByRole("form", { name: "Project contacts", exact: true });
  const row = (id: string) => form.locator(`[data-row-id="${id}"]`);
  await row("contact-2").getByRole("textbox", { name: "Name", exact: true }).fill("Sam Lee");
  const existing = await row("contact-2").getByRole("textbox", { name: "Name", exact: true }).elementHandle();
  await form.getByRole("button", { name: "Add contact", exact: true }).click();
  const addedName = row("contact-3").getByRole("textbox", { name: "Name", exact: true });
  await expect(addedName).toBeFocused();
  await form.getByRole("button", { name: "Review contacts", exact: true }).click();
  await expect(addedName).toBeFocused();
  await expect(addedName).toHaveAccessibleDescription("Add a name and valid email for this contact.");
  await addedName.fill("Robin Shah");
  await row("contact-3").getByRole("textbox", { name: "Email", exact: true }).fill("robin@example.com");
  await row("contact-1").getByRole("button", { name: "Remove Contact 1", exact: true }).click();
  await expect(row("contact-2").getByRole("textbox", { name: "Name", exact: true })).toBeFocused();
  await expect(row("contact-2").getByRole("textbox", { name: "Name", exact: true })).toHaveValue("Sam Lee");
  expect(await existing?.evaluate(element => element === document.querySelector('input[name="contacts[contact-2][name]"]'))).toBe(true);
  const nativeValues = await form.evaluate(node => Object.fromEntries(new FormData(node as HTMLFormElement)));
  expect(nativeValues).toMatchObject({ "contacts[contact-2][name]": "Sam Lee", "contacts[contact-3][email]": "robin@example.com" });
  expect(nativeValues).not.toHaveProperty("contacts[contact-1][name]");
  const reverse = page.getByRole("button", { name: "Reverse contact order", exact: true });
  await reverse.click();
  await expect(reverse).toBeFocused();
  await expect(form.locator("[data-row-id]").first()).toHaveAttribute("data-row-id", "contact-3");
  await expect(row("contact-2").getByRole("textbox", { name: "Name", exact: true })).toHaveValue("Sam Lee");
  await form.getByRole("button", { name: "Review contacts", exact: true }).click();
  await expect(form.getByText("2 contacts ready: Robin Shah, Sam Lee.", { exact: true })).toBeVisible();
  await form.getByRole("button", { name: "Reset contacts", exact: true }).click();
  await expect(row("contact-1").getByRole("textbox", { name: "Name", exact: true })).toHaveValue("Alex Morgan");
  await expect(row("contact-3")).toHaveCount(0);
  await existing?.dispose();
});

test("deferred and rejected row changes keep focus owned by the user and support cancellation", async ({ page }) => {
  await page.goto("/#repeatable-fields");
  const form = page.getByRole("form", { name: "Project contacts", exact: true });
  const add = form.getByRole("button", { name: "Add contact", exact: true });
  const behavior = page.getByRole("combobox", { name: "Update behavior", exact: true });
  await behavior.click();
  await page.getByRole("option", { name: "Delay changes", exact: true }).click();
  await add.click();
  await expect(form.getByText("Updating items…", { exact: true })).toBeVisible();
  await expect(form.getByRole("button", { name: "Cancel update", exact: true })).toBeFocused();
  const note = form.getByRole("textbox", { name: "Project note", exact: true });
  await note.fill("Keep this focus while the request completes.");
  await expect(form.locator("[data-row-id]")).toHaveCount(3);
  await expect(note).toBeFocused();
  await add.click();
  await form.getByRole("button", { name: "Cancel update", exact: true }).click();
  await expect(add).toBeFocused();
  await expect(form.getByText("Update cancelled.", { exact: true })).toBeVisible();
  await expect(form.locator("[data-row-id]")).toHaveCount(3);
  await behavior.click();
  await page.getByRole("option", { name: "Reject changes", exact: true }).click();
  await add.click();
  await expect(form.getByRole("alert")).toHaveText("The contact list could not be updated. Try again.");
  await expect(form.locator("[data-row-id]")).toHaveCount(3);
  await expect(add).toBeFocused();
});

test("native reset, disabled ancestors and external row changes invalidate pending mutations", async ({ page }) => {
  await page.goto("/#repeatable-fields");
  const form = page.getByRole("form", { name: "Project contacts", exact: true });
  const add = form.getByRole("button", { name: "Add contact", exact: true });
  await page.getByRole("combobox", { name: "Update behavior", exact: true }).click();
  await page.getByRole("option", { name: "Delay changes", exact: true }).click();
  await page.clock.install();
  await add.click();
  await form.getByRole("button", { name: "Reset contacts", exact: true }).click();
  await page.clock.runFor(1000);
  await expect(form.locator("[data-row-id]")).toHaveCount(2);
  await expect(form.getByRole("button", { name: "Cancel update", exact: true })).toHaveCount(0);

  // A cancelled reset event must leave the in-flight request alive.
  await page.getByRole("button", { name: "Prevent contact reset", exact: true }).click();
  await add.click();
  const reset = form.getByRole("button", { name: "Reset contacts", exact: true });
  await reset.click();
  await page.clock.runFor(1000);
  await expect(form.locator("[data-row-id]")).toHaveCount(3);
  await expect(reset).toBeFocused();

  await page.getByRole("button", { name: "Allow contact reset", exact: true }).click();
  await form.getByRole("button", { name: "Reset contacts", exact: true }).click();
  await add.click();
  const reverse = page.getByRole("button", { name: "Reverse contact order", exact: true });
  await reverse.click();
  await page.clock.runFor(1000);
  await expect(form.locator("[data-row-id]")).toHaveCount(2);
  await expect(form.locator("[data-row-id]").first()).toHaveAttribute("data-row-id", "contact-2");
  await expect(reverse).toBeFocused();

  await form.locator(".pk-repeatable").evaluate(node => {
    const fieldset = document.createElement("fieldset");
    fieldset.dataset.pendingOwner = "";
    node.before(fieldset); fieldset.append(node);
  });
  await add.click();
  await form.locator("[data-pending-owner]").evaluate(node => { (node as HTMLFieldSetElement).disabled = true; });
  await page.clock.runFor(1000);
  await expect(form.locator("[data-row-id]")).toHaveCount(2);
  await expect(form.getByRole("alert")).toHaveCount(0);
  await expect(form.getByRole("button", { name: "Cancel update", exact: true })).toHaveCount(0);
});

test("row limits and read-only or disabled fields retain native form semantics", async ({ page }) => {
  await page.goto("/#repeatable-fields");
  const form = page.getByRole("form", { name: "Project contacts", exact: true });
  const add = form.getByRole("button", { name: "Add contact", exact: true });
  await add.click();
  await add.click();
  await expect(add).toBeDisabled();
  await expect(add).toHaveAccessibleDescription("All 4 contact slots are in use.");
  await form.getByRole("button", { name: "Reset contacts", exact: true }).click();
  await form.getByRole("button", { name: "Remove Contact 2", exact: true }).click();
  await expect(form.getByRole("button", { name: "Remove Contact 1", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Make contacts read-only", exact: true }).click();
  await expect(add).toHaveCount(0);
  const name = form.getByRole("textbox", { name: "Name", exact: true });
  await expect(name).toHaveAttribute("readonly", "");
  expect(await form.evaluate(node => new FormData(node as HTMLFormElement).get("contacts[contact-1][name]"))).toBe("Alex Morgan");
  await page.getByRole("button", { name: "Disable contacts", exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: "Enable contacts", exact: true })).toBeVisible();
  await expect(name).toBeDisabled();
  expect(await form.evaluate(node => new FormData(node as HTMLFormElement).has("contacts[contact-1][name]"))).toBe(false);
});
