import { expect, test } from "@playwright/test";

test("tool approval errors remain recoverable and deny never executes the request", async ({ page }) => {
  await page.goto("/#ai-workflows");
  const task = page.getByRole("region", { name: "Create launch task", exact: true });
  await page.getByRole("button", { name: "Fail next action", exact: true }).click();
  await task.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(task.getByRole("alert")).toContainText("unavailable");
  await expect(task).toHaveAttribute("data-status", "approval");
  await task.getByRole("button", { name: "Deny", exact: true }).click();
  await expect(task).toHaveAttribute("data-status", "denied");
  await expect(task).toBeFocused();
  await expect(task.getByText("Draft task created in Website.")).toHaveCount(0);
  const metrics = page.getByRole("region", { name: "Read release metrics", exact: true });
  await metrics.evaluate(node => {
    node.setAttribute("data-observed-states", node.getAttribute("data-status") ?? "");
    const observer = new MutationObserver(() => {
      const status = node.getAttribute("data-status") ?? "";
      node.setAttribute("data-observed-states", `${node.getAttribute("data-observed-states")},${status}`);
      if (status === "success") observer.disconnect();
    });
    observer.observe(node, { attributes: true, attributeFilter: ["data-status"] });
  });
  await metrics.getByRole("button", { name: "Retry action", exact: true }).click();
  await expect(metrics).toHaveAttribute("data-status", "success");
  await expect(metrics).toHaveAttribute("data-observed-states", /running/);
  await expect(metrics.getByText("Release metrics loaded.")).toBeVisible();
});

test("messages preserve failed drafts, resend edited content, save feedback and manage the conversation", async ({ page }) => {
  await page.goto("/#ai-workflows");
  const chat = page.locator(".pk-ai-workflow");
  await chat.getByRole("combobox", { name: "Model", exact: true }).click();
  await page.getByRole("option", { name: "Reasoning", exact: true }).click();
  await chat.getByRole("checkbox", { name: "Documentation", exact: true }).click();
  await chat.getByRole("textbox", { name: "Message", exact: true }).fill("Add a release review.");
  await page.getByRole("button", { name: "Fail next action", exact: true }).click();
  await chat.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(chat.getByRole("textbox", { name: "Message", exact: true })).toHaveValue("Add a release review.");
  await chat.getByRole("button", { name: "Retry message", exact: true }).click();
  await expect(chat.getByRole("textbox", { name: "Message", exact: true })).toHaveValue("");
  await expect(chat.locator(".pk-ai-message")).toHaveCount(4);
  await expect(chat.locator(".pk-ai-message").last()).toContainText("reasoning model and 2 context");
  await chat.getByRole("button", { name: "Edit message", exact: true }).last().click();
  await chat.getByRole("button", { name: "Cancel edit", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(chat.getByRole("textbox", { name: "Message", exact: true })).toBeFocused();
  await expect(chat.getByRole("textbox", { name: "Message", exact: true })).toHaveValue("");
  await chat.getByRole("button", { name: "Edit message", exact: true }).last().click();
  await chat.getByRole("textbox", { name: "Edit message", exact: true }).fill("Review the release tomorrow.");
  await chat.getByRole("button", { name: "Resend message", exact: true }).click();
  await expect(chat.locator(".pk-ai-message")).toHaveCount(4);
  await expect(chat.locator(".pk-ai-message").nth(2)).toContainText("Review the release tomorrow.");
  await chat.getByRole("button", { name: "Helpful", exact: true }).last().click();
  await expect(chat.getByRole("button", { name: "Helpful", exact: true }).last()).toHaveAttribute("aria-pressed", "true");
  await chat.getByRole("button", { name: "Rename", exact: true }).click();
  await page.getByRole("textbox", { name: "Conversation title", exact: true }).fill("Release review");
  await page.getByRole("button", { name: "Save title", exact: true }).click();
  await expect(chat.getByRole("heading", { name: "Release review", exact: true })).toBeVisible();
  await chat.getByRole("button", { name: "Archive", exact: true }).click();
  await page.getByRole("button", { name: "Archive conversation", exact: true }).click();
  await expect(chat.getByText("This conversation is archived.")).toBeVisible();
  await expect(chat.getByRole("textbox", { name: "Message", exact: true })).toHaveCount(0);
  await expect(chat).toBeFocused();
});

test("API keys reveal once, keep only metadata, and recover from creation failure", async ({ page }) => {
  await page.goto("/#security-settings");
  await page.getByRole("button", { name: "Fail next action", exact: true }).click();
  await page.getByRole("button", { name: "Create API key", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Key name", exact: true }).fill("Build server");
  await dialog.getByRole("button", { name: "Create key", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("unavailable");
  await expect(dialog.getByRole("textbox", { name: "Key name", exact: true })).toHaveValue("Build server");
  await dialog.getByRole("button", { name: "Create key", exact: true }).click();
  await expect(dialog.getByRole("textbox", { name: "API key", exact: true })).toHaveValue("demo_only_not_a_credential_key-1");
  await expect(dialog.getByRole("textbox", { name: "API key", exact: true })).toBeFocused();
  await dialog.getByRole("button", { name: "Done, hide key", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "API key", exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "API keys", exact: true })).toContainText("Build server");
  await expect(page.getByRole("region", { name: "API keys", exact: true })).not.toContainText("demo_only_not_a_credential");
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain("demo_only_not_a_credential");
  await page.getByRole("button", { name: "Create API key", exact: true }).click();
  await expect(dialog.getByRole("textbox", { name: "Key name", exact: true })).toHaveValue("");
  await expect(dialog.getByRole("textbox", { name: "API key", exact: true })).toHaveCount(0);
  await dialog.press("Escape");
  await expect(page.getByRole("button", { name: "Create API key", exact: true })).toBeFocused();
});

test("changing accounts aborts pending key creation and clears secret reveal", async ({ page }) => {
  await page.goto("/#security-settings");
  await page.getByRole("button", { name: "Create API key", exact: true }).click();
  await page.getByRole("textbox", { name: "Key name", exact: true }).fill("Cancelled key");
  await page.getByRole("button", { name: "Create key", exact: true }).click();
  // A host account change can arrive while its modal is open.
  await page.getByRole("button", { name: "Reset account", exact: true, includeHidden: true }).evaluate(button => (button as HTMLButtonElement).click());
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.waitForTimeout(450);
  await expect(page.getByRole("region", { name: "API keys", exact: true })).toContainText("No API keys.");
  await expect(page.getByRole("textbox", { name: "API key", exact: true })).toHaveCount(0);
});

test("revocation retries, reconnect and disconnect, and account deletion require explicit confirmation", async ({ page }) => {
  await page.goto("/#security-settings");
  await page.getByRole("button", { name: "Fail next action", exact: true }).click();
  await page.getByRole("button", { name: "Revoke iPhone", exact: true }).click();
  await page.getByRole("button", { name: "Revoke session", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("unavailable");
  await page.getByRole("button", { name: "Revoke session", exact: true }).click();
  await expect(page.getByRole("button", { name: "Revoke iPhone", exact: true })).toHaveCount(0);
  await expect(page.locator(".pk-security-settings")).toBeFocused();
  await page.getByRole("button", { name: "Reconnect Team Calendar", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("button", { name: "Reconnect Team Calendar", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Disconnect Team Calendar", exact: true }).click();
  await page.getByRole("button", { name: "Disconnect application", exact: true }).click();
  await expect(page.getByRole("button", { name: "Connect Team Calendar", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete account", exact: true }).click();
  const confirm = page.getByRole("button", { name: "Permanently delete account", exact: true });
  await expect(confirm).toBeDisabled();
  await page.getByRole("textbox", { name: "Type Demo workspace to confirm", exact: true }).fill("Demo");
  await expect(confirm).toBeDisabled();
  await page.getByRole("textbox", { name: "Type Demo workspace to confirm", exact: true }).fill("Demo workspace");
  await confirm.click();
  await expect(page.getByText("The account deletion request completed.", { exact: true })).toBeVisible();
  await expect(page.locator(".pk-security-settings")).toBeFocused();
});
