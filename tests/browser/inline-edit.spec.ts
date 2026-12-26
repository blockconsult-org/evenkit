import { expect, test, type Page } from "@playwright/test";

async function behavior(page: Page, name: string) {
  await page.getByRole("combobox", { name: "Save behavior", exact: true }).click();
  await page.getByRole("option", { name, exact: true }).click();
}

test("inline editing keeps drafts out of forms and recovers validation and failed saves", async ({ page }) => {
  await page.goto("/#inline-edit");
  const form = page.getByRole("form", { name: "Project settings" });
  const editor = page.getByRole("group", { name: "Project name", exact: true });
  const edit = editor.getByRole("button", { name: "Edit Project name", exact: true });
  await edit.click();
  const input = editor.getByRole("textbox", { name: "Project name", exact: true });
  await expect(input).toBeFocused();
  await input.fill("");
  await input.press("Enter");
  await expect(editor.getByRole("alert")).toHaveText("Enter a project name.");
  expect(await form.evaluate(node => (node as HTMLFormElement).checkValidity())).toBe(true);
  expect(await form.evaluate(node => new FormData(node as HTMLFormElement).get("projectName"))).toBe("Workshop");
  await input.fill("  Workshop launch  ");
  await behavior(page, "Return an error");
  await editor.getByRole("button", { name: "Save", exact: true }).click();
  await expect(editor.getByRole("alert")).toContainText("could not be saved");
  await expect(input).toHaveValue("  Workshop launch  ");
  expect(await form.evaluate(node => new FormData(node as HTMLFormElement).get("projectName"))).toBe("Workshop");
  await behavior(page, "Save successfully");
  await input.press("Enter");
  await expect(edit).toBeFocused();
  await expect(editor.getByRole("status")).toHaveText("Changes saved.");
  expect(await form.evaluate(node => new FormData(node as HTMLFormElement).get("projectName"))).toBe("Workshop launch");
  await expect(form.getByText(/^Saved name:/)).toHaveCount(0);
});

test("inline editing rejects duplicate and cancelled responses, including equal-value context switches", async ({ page }) => {
  await page.goto("/#inline-edit");
  await behavior(page, "Hold the response");
  const editor = page.getByRole("group", { name: "Project name", exact: true });
  const edit = editor.getByRole("button", { name: "Edit Project name", exact: true });
  await edit.click();
  await editor.getByRole("textbox").fill("Obsolete name");
  await editor.getByRole("button", { name: "Save", exact: true }).evaluate(node => {
    node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
  await expect(page.getByText("1 response waiting.", { exact: true })).toBeVisible();
  await editor.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(edit).toBeFocused();
  await page.getByRole("button", { name: "Finish delayed response" }).click();
  await expect(editor.locator(".pk-inline-edit-value")).toHaveText("Workshop");
  await expect(editor.getByRole("status")).toHaveText("Changes cancelled.");

  await edit.click();
  await editor.getByRole("textbox").fill("Previous project response");
  await editor.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Switch project", exact: true }).click();
  await expect(page.getByText(/^Current project: planning\./)).toBeVisible();
  await page.getByRole("button", { name: "Finish delayed response" }).click();
  await expect(editor.locator(".pk-inline-edit-value")).toHaveText("Workshop");
  await expect(editor.getByRole("status")).toBeEmpty();
});

test("inline editing keeps conflicting drafts and requires explicit reload", async ({ page }) => {
  await page.goto("/#inline-edit");
  const editor = page.getByRole("group", { name: "Project name", exact: true });
  await editor.getByRole("button", { name: "Edit Project name", exact: true }).click();
  const input = editor.getByRole("textbox");
  await input.fill("");
  await input.press("Enter");
  const refresh = page.getByRole("button", { name: "Update from another session" });
  await refresh.click();
  await expect(input).toHaveValue("");
  await expect(editor.getByRole("alert")).toContainText("changed while you were editing");
  await expect(editor.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
  await expect(refresh).toBeFocused();
  await editor.getByRole("button", { name: "Use latest value", exact: true }).click();
  await expect(input).toHaveValue("Workshop updated elsewhere");
  await expect(input).toBeFocused();
  await expect(editor.getByRole("alert")).toHaveCount(0);

  await behavior(page, "Return a newer version");
  await input.fill("Local draft");
  await input.press("Enter");
  await expect(editor.getByRole("alert")).toContainText("changed while you were editing");
  await expect(input).toHaveValue("Local draft");
  await editor.getByRole("button", { name: "Use latest value", exact: true }).click();
  await expect(input).toHaveValue("Workshop planning");
  const form = page.getByRole("form", { name: "Project settings" });
  expect(await form.evaluate(node => new FormData(node as HTMLFormElement).get("projectName"))).toBe("Workshop planning");
});

test("native resets respect cancellation and restore focus only when the editor owned it", async ({ page }) => {
  await page.goto("/#inline-edit");
  const form = page.getByRole("form", { name: "Project settings" });
  const editor = page.getByRole("group", { name: "Project name", exact: true });
  const edit = editor.getByRole("button", { name: "Edit Project name", exact: true });
  await edit.click();
  const input = editor.getByRole("textbox");
  await input.fill("Keep this draft");
  await form.evaluate(node => {
    node.addEventListener("reset", event => event.preventDefault(), { once: true });
    (node as HTMLFormElement).reset();
  });
  await expect(input).toHaveValue("Keep this draft");
  await expect(input).toBeFocused();
  await form.evaluate(node => (node as HTMLFormElement).reset());
  await expect(edit).toBeFocused();
  await edit.click();
  const reset = page.getByRole("button", { name: "Reset draft", exact: true });
  await reset.click();
  await expect(reset).toBeFocused();
  await expect(input).toHaveCount(0);
});

test("a React-cancelled reset button preserves an active draft and pending response", async ({ page }) => {
  await page.goto("/#inline-edit");
  await behavior(page, "Hold the response");
  await page.getByRole("button", { name: "Prevent draft reset", exact: true }).click();
  const editor = page.getByRole("group", { name: "Project name", exact: true });
  await editor.getByRole("button", { name: "Edit Project name", exact: true }).click();
  const input = editor.getByRole("textbox");
  await input.fill("Preserved draft");
  const reset = page.getByRole("button", { name: "Reset draft", exact: true });
  await reset.click();
  await expect(input).toHaveValue("Preserved draft");
  await editor.getByRole("button", { name: "Save", exact: true }).click();
  await reset.click();
  await expect(editor.getByRole("status")).toHaveText("Saving changes…");
  await page.getByRole("button", { name: "Finish delayed response", exact: true }).click();
  await expect(editor.locator(".pk-inline-edit-value")).toHaveText("Preserved draft");
  await expect(editor.getByRole("status")).toHaveText("Changes saved.");
});

test("Escape targets the focused inline editor before a dialog, and respects composition", async ({ page }) => {
  await page.goto("/#inline-edit");
  await page.getByRole("button", { name: "Open project details" }).click();
  const dialog = page.getByRole("dialog", { name: "Project details" });
  const name = dialog.getByRole("group", { name: "Dialog project name", exact: true });
  const reference = dialog.getByRole("group", { name: "Project reference", exact: true });
  await name.getByRole("button", { name: "Edit Dialog project name" }).click();
  await reference.getByRole("button", { name: "Edit Project reference" }).click();
  const input = name.getByRole("textbox");
  await input.fill("Composition draft");
  await input.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  await input.dispatchEvent("keydown", { key: "Escape", isComposing: true });
  await expect(input).toHaveValue("Composition draft");
  await expect(dialog).toBeVisible();
  await input.press("Shift+Enter");
  await expect(input).toHaveValue("Composition draft");
  await input.press("Escape");
  await expect(name.getByRole("button", { name: "Edit Dialog project name" })).toBeFocused();
  await expect(reference.getByRole("textbox")).toBeVisible();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close details", exact: true }).focus();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("disabling an editor prevents a held response from committing and preserves its draft", async ({ page }) => {
  await page.goto("/#inline-edit");
  await behavior(page, "Hold the response");
  const editor = page.getByRole("group", { name: "Project name", exact: true });
  await editor.getByRole("button", { name: "Edit Project name" }).click();
  await editor.getByRole("textbox").fill("Held draft");
  await editor.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Disable editor", exact: true }).click();
  await expect(editor.getByRole("textbox")).toBeDisabled();
  await page.getByRole("button", { name: "Finish delayed response" }).click();
  await page.getByRole("button", { name: "Enable editor", exact: true }).click();
  await expect(editor.getByRole("textbox")).toHaveValue("Held draft");
  await editor.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(editor.locator(".pk-inline-edit-value")).toHaveText("Workshop");
});
