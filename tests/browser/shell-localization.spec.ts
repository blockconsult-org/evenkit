import { expect, test } from "@playwright/test";

test("shell translations retain navigation, focused controls and RTL resize behavior", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/#localization");
  const example = page.getByRole("region", { name: "Localized shell example", exact: true, includeHidden: true });
  // This route normally caps examples at reading width. Exercise the shell's
  // desktop container breakpoint independently of that fixture constraint.
  await example.evaluate(node => { const preview = node.closest<HTMLElement>(".forms-preview"); if (preview) preview.style.maxWidth = "none"; });
  const shell = example.locator(".pk-admin-shell");
  const sidebar = shell.locator(".pk-admin-sidebar");
  await expect(shell.locator(".pk-admin-sidebar-controls")).toBeVisible();
  await sidebar.getByRole("link", { name: "Projects", exact: true }).click();
  const cycle = shell.locator(".pk-admin-sidebar-controls button");
  // Keyboard activation gives the control focus on every engine, including WebKit.
  await cycle.press("Enter");
  await expect(cycle).toHaveAccessibleName("Seitenleiste ausblenden");
  await expect(cycle).toBeFocused();
  await cycle.evaluate(node => node.setAttribute("data-original-control", "true"));
  // A host setting can change without moving focus from a control in the shell.
  await example.getByRole("button", { name: "العربية", exact: true }).dispatchEvent("click");
  await expect(cycle).toHaveAccessibleName("إخفاء الشريط الجانبي");
  await expect(cycle).toBeFocused();
  await expect(cycle).toHaveAttribute("data-original-control", "true");
  await expect(shell).toHaveAttribute("dir", "rtl");
  await expect(sidebar.getByRole("link", { name: "Projects", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(shell.getByRole("heading", { name: "Projects content", exact: true })).toBeVisible();
  const resize = shell.getByRole("separator", { name: "تغيير عرض الشريط الجانبي", exact: true });
  await expect(resize).toHaveAttribute("aria-valuetext", "مصغّر");
  await resize.focus();
  await resize.press("ArrowLeft");
  await expect(resize).toHaveAttribute("aria-valuetext", "موسّع");
  await expect(sidebar.locator(".pk-admin-nav-group-count")).toHaveText("٣");
  await resize.press("ArrowRight");
  await expect(resize).toHaveAttribute("aria-valuetext", "مصغّر");
  await expect(resize).toBeFocused();
});

test("open shell drawer translates in place and keeps explicit direction through its portal", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/#localization");
  const example = page.getByRole("region", { name: "Localized shell example", exact: true, includeHidden: true });
  const shell = example.locator(".pk-admin-shell");
  await shell.getByRole("button", { name: "Navigation öffnen", exact: true }).click();
  const drawer = page.locator(".pk-admin-drawer");
  const projects = drawer.getByRole("link", { name: "Projects", exact: true });
  await projects.focus();
  await projects.evaluate(node => node.setAttribute("data-original-link", "true"));
  // Simulate the host locale changing while the background is inert.
  await example.getByRole("button", { name: "العربية", exact: true, includeHidden: true }).dispatchEvent("click");
  await expect(drawer).toHaveAccessibleName("التنقل الرئيسي");
  await expect(drawer).toHaveAttribute("dir", "rtl");
  await expect(projects).toBeFocused();
  await expect(projects).toHaveAttribute("data-original-link", "true");
  await expect(drawer.getByRole("button", { name: "إغلاق التنقل", exact: true })).toBeVisible();
  await example.getByRole("checkbox", { name: "Keep shell left to right", exact: true, includeHidden: true }).dispatchEvent("click");
  await expect(drawer).toHaveAttribute("dir", "ltr");
  await expect(shell).toHaveAttribute("dir", "ltr");
  await expect(projects).toBeFocused();
  await projects.press("Enter");
  await expect(drawer).toHaveCount(0);
  await expect(shell.getByRole("button", { name: "فتح التنقل", exact: true })).toBeFocused();
  await expect(shell.getByRole("heading", { name: "Projects content", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
