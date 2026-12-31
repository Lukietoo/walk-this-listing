/* eslint-disable @typescript-eslint/no-require-imports -- Optional external browser dependency; CommonJS supports NODE_PATH. */
// Optional end-to-end regression. Run against the production build with a
// separately installed Playwright (or playwright-core + Chromium executable).
const assert = require("node:assert/strict");
const { chromium } = (() => {
  try {
    return require("playwright");
  } catch {
    return require("playwright-core");
  }
})();
const url = process.env.WALK_TEST_URL || "http://127.0.0.1:3000/walk";

(async () => {
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.CHROMIUM_EXECUTABLE }
      : {}),
    args: [
      "--no-sandbox",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 800, height: 600 },
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90000 });
    const header = page.getByRole("button", { name: "Jump to room" });
    const minimap = page.getByRole("button", { name: /Open room map/ });
    const dialog = page.getByRole("dialog");
    await page.waitForFunction(
      () => !!document.querySelector(".bar button:not([disabled])"),
      undefined,
      { timeout: 60000 },
    );
    const ready = await page.locator("canvas").count();
    assert.equal(ready, 1, "3D view must be ready, not 2D fallback");
    // A slow drag may arrive one pixel at a time. The browser still emits
    // click after pointerup, which should only lock the pointer for a tap.
    const canvas = await page.locator("canvas").boundingBox();
    const x = Math.round(canvas.x + canvas.width / 2);
    const y = Math.round(canvas.y + canvas.height / 2);
    await page.evaluate(() => {
      window.lockRequests = 0;
      const element = document.querySelector("canvas");
      const lock = element.requestPointerLock.bind(element);
      element.requestPointerLock = (...args) => {
        window.lockRequests++;
        return lock(...args);
      };
    });
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 8, y, { steps: 8 });
    await page.mouse.up();
    assert.equal(await page.evaluate(() => window.lockRequests), 0);
    console.log("slow drag leaves the pointer free");

    const lock = async () => {
      await page.locator("canvas").click({ position: { x: 400, y: 250 } });
      await page.waitForFunction(
        () => document.pointerLockElement instanceof HTMLCanvasElement,
      );
    };
    for (const method of ["header", "minimap", "shortcut"]) {
      await lock();
      if (method === "shortcut") await page.keyboard.press("KeyM");
      else {
        const button = method === "header" ? header : minimap;
        await button.focus();
        await page.keyboard.press("Enter");
      }
      await dialog.waitFor();
      await page.waitForFunction(
        () => document.pointerLockElement === null,
        undefined,
        { timeout: 5000 },
      );
      assert.equal(await page.locator(".reticle").count(), 0);
      await dialog.getByRole("button", { name: "Close map" }).click();
      await dialog.waitFor({ state: "hidden" });
      assert.equal(
        await page.evaluate(() => document.pointerLockElement),
        null,
      );
      console.log(
        method +
          ": pointer capture released, room map clickable, close returns unlocked",
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
