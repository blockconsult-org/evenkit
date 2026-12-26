import { expect, test, type Locator } from "@playwright/test";
import * as kit from "@evenkit/ui";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

async function artwork(icon: Locator) {
  return icon.evaluate(svg => [...svg.querySelectorAll("*")].map(element => {
    const style = getComputedStyle(element);
    return [element.getAttribute("d"), element.getAttribute("points"), style.transform, style.opacity, style.strokeDasharray, style.strokeDashoffset];
  }));
}

test("moving artwork remains visible beyond its SVG in standalone icons, compact buttons and badges", async ({ page }) => {
  await page.goto("/#icons");
  await expect(page.locator(".icon-gallery")).toBeVisible();
  // Host-fixture Vite builds can change NODE_ENV in a reused test worker. A fresh
  // renderer process keeps React and react-dom on the same production runtime.
  const { names, markup } = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../fixtures/icon-artwork-ssr.mjs", import.meta.url))], {
    encoding: "utf8", env: { ...process.env, NODE_ENV: "production" }, timeout: 30_000,
  })) as { names: string[]; markup: string };
  await page.evaluate(markup => {
    const fixture = document.createElement("div");
    fixture.id = "icon-paint-fixture";
    fixture.style.cssText = "position:fixed;left:40px;top:180px;z-index:9999;background:white;padding:24px";
    fixture.innerHTML = markup;
    fixture.firstElementChild?.setAttribute("style", "display:flex;align-items:center;gap:40px");
    document.body.append(fixture);
  }, markup);
  try {
    const beforePaint = await page.screenshot({ scale: "css" });
    const positions = await page.locator("#icon-paint-fixture").evaluate(fixture => {
      return [...fixture.querySelectorAll<HTMLElement>("[data-motion-case]")].map(container => {
        const svg = container.querySelector("svg")!;
        const search = container.dataset.motionCase!.includes("search");
        const shape = svg.querySelector<SVGGraphicsElement>(search ? "circle" : "rect")!;
        const group = shape.parentElement!;
        const before = [svg, container].map(node => node.getBoundingClientRect().toJSON());
        // Freeze a real hover pose. Compare rendered pixels outside the SVG:
        // WebKit's SVG hit testing can exclude a visibly painted overflow stroke.
        group.style.transform = search ? "translateY(-4px)" : "translateX(-4px)";
        const point = new DOMPoint(search ? 11 : 2, search ? 3 : 12).matrixTransform(shape.getScreenCTM()!);
        const bounds = svg.getBoundingClientRect();
        return {
          name: container.dataset.motionCase,
          outsideViewport: point.x < bounds.left || point.y < bounds.top,
          point: { x: point.x, y: point.y },
          bounds: bounds.toJSON() as { left: number; top: number },
          layoutUnchanged: JSON.stringify(before) === JSON.stringify([svg, container].map(node => node.getBoundingClientRect().toJSON())),
        };
      });
    });
    const afterPaint = await page.screenshot({ scale: "css" });
    const results = await page.evaluate(async ({ before, after, positions }) => {
      async function pixels(base64: string) {
        const image = new Image();
        image.src = `data:image/png;base64,${base64}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width; canvas.height = image.height;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        return { width: image.width, data: context.getImageData(0, 0, image.width, image.height).data };
      }
      const [first, second] = await Promise.all([pixels(before), pixels(after)]);
      return positions.map(({ point, bounds, ...result }) => {
        let painted = false;
        // A small neighborhood includes subpixel antialiasing while remaining
        // strictly outside the original SVG viewport on either axis.
        for (let y = Math.floor(point.y) - 2; y <= Math.ceil(point.y) + 2; y++) {
          for (let x = Math.floor(point.x) - 2; x <= Math.ceil(point.x) + 2; x++) {
            if (x + 0.5 >= bounds.left && y + 0.5 >= bounds.top) continue;
            const offset = (y * first.width + x) * 4;
            if ([0, 1, 2].some(channel => Math.abs(first.data[offset + channel]! - second.data[offset + channel]!) > 20)) painted = true;
          }
        }
        return { ...result, painted };
      });
    }, { before: beforePaint.toString("base64"), after: afterPaint.toString("base64"), positions });
    expect(results).toEqual(names.map(name => ({ name, outsideViewport: true, painted: true, layoutUnchanged: true })));
  } finally {
    await page.locator("#icon-paint-fixture").evaluate(fixture => fixture.remove());
  }
});

test("every catalog icon stays still at rest, animates its artwork, and resets on leave", async ({ page }) => {
  await page.goto("/#icons");
  await expect(page.locator(".icon-card")).toHaveCount(Object.keys(kit).filter(name => name.endsWith("Icon")).length);
  const result = await page.locator(".icon-gallery").evaluate(async gallery => {
    const cards = [...gallery.querySelectorAll<HTMLElement>(".icon-card")];
    const triggers = cards.map(card => card.querySelector("summary")!);
    const icons = cards.map(card => card.querySelector<SVGSVGElement>(".icon-card-sample svg")!);
    const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    const snapshot = (svg: SVGSVGElement) => JSON.stringify([...svg.querySelectorAll("*")].map(element => {
      const style = getComputedStyle(element);
      const matrix = new DOMMatrix(style.transform === "none" ? undefined : style.transform);
      const geometry = ["d", "points", "x", "x1", "x2", "y", "y1", "y2", "cx", "cy", "r", "width", "height"].map(name => element.getAttribute(name));
      return [geometry, [...matrix.toFloat64Array()].map(value => Number(value.toFixed(4))), style.opacity, style.strokeDasharray, style.strokeDashoffset];
    }));
    await frame();
    await frame();
    const before = icons.map(snapshot);
    for (let i = 0; i < 8; i++) await frame();
    const movingAtRest = cards.filter((_, index) => snapshot(icons[index]!) !== before[index]).map(card => card.dataset.icon);
    triggers.forEach(trigger => trigger.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" })));
    const changed = new Set<number>();
    for (let i = 0; i < 50; i++) {
      await frame();
      icons.forEach((icon, index) => { if (snapshot(icon) !== before[index]) changed.add(index); });
    }
    triggers.forEach(trigger => trigger.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" })));
    await frame();
    await frame();
    return {
      movingAtRest,
      neverAnimated: cards.filter((_, index) => !changed.has(index)).map(card => card.dataset.icon),
      failedToReset: cards.filter((_, index) => snapshot(icons[index]!) !== before[index]).map(card => card.dataset.icon),
      remainingAnimations: icons.flatMap(icon => icon.getAnimations({ subtree: true })).filter(animation => animation.playState === "running").length,
    };
  });
  expect(result).toEqual({ movingAtRest: [], neverAnimated: [], failedToReset: [], remainingAnimations: 0 });
});

test("hover follows controls and respects static overrides, disabled states, touch and reduced motion", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#icons");
  const examples = page.getByRole("region", { name: "Icon animation comparison" });
  const animated = examples.locator('[data-icon-animation="hover"]');
  const still = examples.locator('[data-icon-animation="static"]');
  const before = await artwork(animated);
  // Record changes before hovering; polling can miss an entire short animation.
  const movement = await animated.evaluateHandle(svg => {
    const before = svg.innerHTML;
    const result = { changed: false, observer: new MutationObserver(() => {
      if (svg.innerHTML !== before) result.changed = true;
    }) };
    result.observer.observe(svg, { subtree: true, attributes: true, attributeFilter: ["style", "d"] });
    return result;
  });
  await examples.locator(".icon-motion-example").first().hover();
  await expect(animated).toHaveAttribute("data-icon-hovered", "true");
  await expect.poll(() => movement.evaluate(result => result.changed)).toBe(true);
  await movement.evaluate(result => result.observer.disconnect());
  await movement.dispose();
  await examples.locator(".icon-motion-example").last().hover();
  await expect(animated).not.toHaveAttribute("data-icon-hovered");
  await expect.poll(() => artwork(animated)).toEqual(before);
  expect(await artwork(still)).toEqual(before);

  await page.getByRole("combobox", { name: "Icon animation", exact: true }).click();
  await page.getByRole("option", { name: "Static", exact: true }).click();
  const galleryIcon = page.locator('.icon-card[data-icon="ActivityIcon"] .icon-card-sample svg');
  await expect(galleryIcon).toHaveAttribute("data-icon-animation", "static");
  await galleryIcon.hover();
  await expect(galleryIcon).not.toHaveAttribute("data-icon-hovered");
  // Explicit props override a provider default in both directions.
  await examples.locator(".icon-motion-example").first().hover();
  await expect(animated).toHaveAttribute("data-icon-hovered", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(animated).not.toHaveAttribute("data-icon-hovered");
  await expect.poll(() => artwork(animated)).toEqual(before);
  await still.hover();
  await animated.hover();
  await expect(animated).not.toHaveAttribute("data-icon-hovered");
  await page.emulateMedia({ reducedMotion: "no-preference" });

  await page.getByRole("combobox", { name: "Icon animation", exact: true }).click();
  await page.getByRole("option", { name: "Hover animation", exact: true }).click();
  const button = page.getByRole("button", { name: "Create preview project", exact: true });
  const icon = button.locator("svg");
  await button.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await button.focus();
  await expect(icon).not.toHaveAttribute("data-icon-hovered");
  // Hover the text/padding, outside the icon itself.
  await button.hover({ position: { x: 110, y: 15 } });
  await expect(icon).toHaveAttribute("data-icon-hovered", "true");
  await button.evaluate(element => element.setAttribute("disabled", ""));
  await expect(icon).not.toHaveAttribute("data-icon-hovered");
  await page.mouse.move(0, 0);
  await button.evaluate(element => element.removeAttribute("disabled"));
  await button.dispatchEvent("pointerenter", { pointerType: "touch" });
  await expect(icon).not.toHaveAttribute("data-icon-hovered");
  await button.hover();
  await expect(icon).toHaveAttribute("data-icon-hovered", "true");
  await button.evaluate(element => element.setAttribute("aria-busy", "true"));
  await expect(icon).not.toHaveAttribute("data-icon-hovered");
  await expect(icon).toHaveAttribute("aria-hidden", "true");
  // Route changes can remove an icon while its parent remains hovered.
  await examples.locator(".icon-motion-example").first().hover();
  await expect(animated).toHaveAttribute("data-icon-hovered", "true");
  await page.evaluate(() => { location.hash = "#buttons"; });
  await expect(examples).toHaveCount(0);
  expect(errors).toEqual([]);
});
