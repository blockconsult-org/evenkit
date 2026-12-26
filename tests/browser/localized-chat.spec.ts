import { expect, test } from "@playwright/test";
import { pausePendingClock } from "../verification/pending-clock.js";

test("chat language changes retain drafts and pending response while source portals follow direction", async ({ page }) => {
  await page.goto("/#localization");
  await page.getByRole("button", { name: "Projekthilfe öffnen", exact: true }).click();
  const chat = page.locator(".pk-chat-widget");
  await expect(chat).toHaveAttribute("dir", "rtl");
  const draft = chat.getByRole("textbox", { name: "Nachricht", exact: true });
  await draft.fill("Retained host draft");
  const source = chat.getByRole("button", { name: "Host project guide ansehen", exact: true });
  await source.click();
  const preview = page.getByRole("dialog", { name: "Host project guide", exact: true });
  await expect(preview).toHaveCSS("direction", "rtl");
  await expect(preview).toContainText("Host supplied source excerpt.");
  await preview.getByRole("button", { name: "Vorschau schließen", exact: true }).click();
  await expect(source).toBeFocused();
  await chat.getByRole("button", { name: "Use English chat labels", exact: true }).click();
  await expect(chat).toHaveAttribute("dir", "ltr");
  await expect(chat.getByRole("textbox", { name: "Message", exact: true })).toHaveValue("Retained host draft");
  await expect(chat.getByText("Host brief.pdf", { exact: true })).toBeVisible();
  await expect(chat.getByText("Attachment unavailable", { exact: true })).toBeVisible();
  await pausePendingClock(page);
  await chat.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(chat.locator(".pk-chat-responding")).toHaveText("Assistant is responding");
  await chat.getByRole("textbox", { name: "Message", exact: true }).fill("Next host draft");
  await chat.getByRole("button", { name: "Use German chat labels", exact: true }).click();
  await expect(chat.locator(".pk-chat-responding")).toHaveText("Antwort wird vorbereitet…");
  await page.clock.runFor(1000);
  await page.clock.resume();
  await expect(chat.locator('.pk-chat-message[data-role="assistant"]').last()).toContainText("Host response completed.");
  await expect(chat.getByRole("textbox", { name: "Nachricht", exact: true })).toHaveValue("Next host draft");
  await chat.getByRole("button", { name: "Chat schließen", exact: true }).click();
  await expect(page.getByRole("button", { name: "Projekthilfe öffnen", exact: true })).toBeFocused();
});

test("pending code copy announces the current language and keeps code left-to-right", async ({ page }) => {
  await page.goto("/#localization");
  await page.getByRole("button", { name: "Projekthilfe öffnen", exact: true }).click();
  const chat = page.locator(".pk-chat-widget");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
    writeText: () => new Promise<void>(resolve => window.addEventListener("finish-code-copy", () => resolve(), { once: true })),
  } }));
  const code = chat.locator(".pk-code-block");
  await code.getByRole("button", { name: "Code kopieren", exact: true }).click();
  await expect(code.getByRole("status")).toHaveText("Code wird kopiert…");
  await chat.getByRole("button", { name: "Use English chat labels", exact: true }).click();
  await expect(code.getByRole("status")).toHaveText("Copying…");
  await expect(code.getByRole("region", { name: "Code block", exact: true })).toHaveAttribute("dir", "ltr");
  await page.evaluate(() => window.dispatchEvent(new Event("finish-code-copy")));
  await expect(code.getByRole("status")).toHaveText("Copied to clipboard.");
});
