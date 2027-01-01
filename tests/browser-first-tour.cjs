/* eslint-disable @typescript-eslint/no-require-imports -- Optional external Playwright dependency, as in browser-room-map.cjs. */
// Actual browser M0 visitor workflow: no direct camera/store writes and no mocked WebGL.
const assert = require("node:assert/strict");
const { performance } = require("node:perf_hooks");
const { chromium } = (() => {
  try {
    return require("playwright");
  } catch {
    return require("playwright-core");
  }
})();
const base = (process.env.WALK_TEST_BASE || "http://127.0.0.1:3000").replace(
  /\/$/,
  "",
);
// The visible minimap marker is the same pose the actual walking controller renders.
const marker = "button.mini svg.plan > g:has(> circle[fill='#2461ed'])";
const poseInPage = (selector) => {
  const el = document.querySelector(selector);
  const transform = el?.getAttribute("transform") || "";
  const match = transform.match(
    /translate\(([^ ]+) ([^)]+)\) rotate\(([^)]+)\)/,
  );
  return match
    ? { x: Number(match[1]), z: Number(match[2]), yaw: Number(match[3]) }
    : null;
};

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
      viewport: { width: 640, height: 480 },
    });
    console.log("Chromium", browser.version(), "640x480, software WebGL");
    const errors = [],
      requests = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => requests.push(request.url()));
    const start = performance.now();
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    await page
      .getByRole("link", { name: "Walk this listing", exact: true })
      .click();
    await page.waitForURL(base + "/walk");
    await page.getByRole("button", { name: "Jump to room" }).waitFor();
    await page.waitForFunction(
      () =>
        !document.querySelector(".bar button[aria-label='Jump to room']")
          ?.disabled,
    );
    await page.locator(marker).waitFor();
    assert.equal(
      await page.locator("canvas").count(),
      1,
      "Real WebGL view, not fallback plan",
    );
    assert.equal(
      await page
        .getByRole("button", { name: /Open room map, currently Living room/ })
        .count(),
      1,
    );
    const pose = () => page.evaluate(poseInPage, marker);
    const spawn = await pose();
    assert.ok(
      spawn &&
        Math.abs(spawn.x - 14.75) < 0.15 &&
        Math.abs(spawn.z - 32.85) < 0.15,
      JSON.stringify(spawn),
    );
    // Real drag-to-look rotates the front-door spawn from -21 degrees to north.
    // A drag is not a tap that requests pointer lock.
    const b = await page.locator("canvas").boundingBox();
    const cx = b.x + b.width / 2,
      cy = b.y + b.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + Math.round(-spawn.yaw / 0.16), cy, {
      steps: 14,
    });
    await page.mouse.up();
    await page.waitForFunction(
      (s) => {
        const t = document.querySelector(s)?.getAttribute("transform") || "";
        const m = t.match(/rotate\(([^)]+)\)/);
        return m && Math.abs(Number(m[1])) < 1;
      },
      marker,
      { timeout: 5000 },
    );
    assert.equal(await page.evaluate(() => document.pointerLockElement), null);
    console.log(
      "Actual walk ready, spawn",
      JSON.stringify(spawn),
      "aligned",
      JSON.stringify(await pose()),
    );
    // Keyboard movement is real. Stop from visible minimap coordinates rather
    // than sleeping a fixed time or setting simulation/state directly.
    const moveUntil = async (key, axis, threshold, sense, timeout = 45000) => {
      await page.keyboard.down("Shift");
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(
          ({ selector, axis, threshold, sense }) => {
            const t =
              document.querySelector(selector)?.getAttribute("transform") || "";
            const m = t.match(/translate\(([^ ]+) ([^)]+)\)/);
            if (!m) return false;
            const v = Number(m[axis === "x" ? 1 : 2]);
            return sense === "lt" ? v <= threshold : v >= threshold;
          },
          { selector: marker, axis, threshold, sense },
          { timeout },
        );
      } catch (error) {
        console.error("Movement checkpoint", key, await pose());
        throw error;
      } finally {
        await page.keyboard.up(key);
        await page.keyboard.up("Shift");
      }
      console.log("Reached", key, JSON.stringify(await pose()));
    };

    // Approach the real interior opening first using the supported Shift
    // faster-walk key. The front-door spawn is within the living room.
    await moveUntil("KeyW", "z", 22.8, "lt");
    const atDoor = await pose();
    assert.ok(atDoor.z > 19 && atDoor.z < 23.28, JSON.stringify(atDoor));
    await moveUntil("KeyD", "x", 21.9, "gt");
    await page
      .getByRole("button", { name: /Open room map, currently Hall$/ })
      .waitFor();
    const inHall = await pose();
    assert.ok(
      inHall.x > 21.7 && inHall.z > 19 && inHall.z < 23.28,
      JSON.stringify(inHall),
    );
    const seconds = (performance.now() - start) / 1000;
    assert.ok(
      seconds < 60,
      `Visitor took ${seconds.toFixed(2)}s to reach the hall`,
    );
    console.log(
      "Crossed first interior doorway from listing to Hall in",
      seconds.toFixed(2),
      "seconds",
      JSON.stringify(inHall),
    );
    if (process.env.WALK_TEST_SCREENSHOT)
      await page.screenshot({ path: process.env.WALK_TEST_SCREENSHOT });
    // From Hall, walk north of the door (z=18..24), then push west
    // against the adjacent solid part of spine wall (x=21).
    await moveUntil("KeyW", "z", 16.2, "lt");
    const aboveDoor = await pose();
    assert.ok(
      aboveDoor.z > 14 && aboveDoor.z < 17.5,
      JSON.stringify(aboveDoor),
    );
    await page.keyboard.down("KeyA");
    let blocked, held;
    try {
      await page.waitForFunction(
        (selector) => {
          const t =
            document.querySelector(selector)?.getAttribute("transform") || "";
          const m = t.match(/translate\(([^ ]+) ([^)]+)\)/);
          return m && Number(m[1]) <= 22.05;
        },
        marker,
        { timeout: 10000 },
      );
      await page.waitForTimeout(650);
      blocked = await pose();
      await page.waitForTimeout(950);
      held = await pose();
    } finally {
      await page.keyboard.up("KeyA");
    }
    assert.ok(blocked.x > 21.8 && blocked.x <= 22.05, JSON.stringify(blocked));
    assert.ok(
      held.x > 21.8 && Math.abs(held.x - blocked.x) < 0.06,
      JSON.stringify({ blocked, held }),
    );
    console.log(
      "Adjacent solid spine wall stops the moving player center",
      JSON.stringify({ blocked, held }),
    );
    await page.getByRole("link", { name: "Listing", exact: true }).click();
    await page.waitForURL(base + "/");
    await page.getByRole("link", { name: "Expand floor plan" }).click();
    await page.waitForURL(base + "/preview");
    const plan = page.locator("svg.plan");
    await plan.waitFor({ state: "visible" });
    assert.match(await plan.getAttribute("aria-label"), /Furnished floor plan/);
    await page.getByRole("link", { name: "Listing", exact: true }).click();
    await page.waitForURL(base + "/");
    await page
      .getByRole("link", { name: "Walk this listing", exact: true })
      .waitFor();
    assert.ok(
      requests.every(
        (u) =>
          u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:"),
      ),
      "Unexpected network requests",
    );
    assert.deepEqual(errors, []);
    console.log(
      "Preview route and return to listing passed; no external requests or JS page errors.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
