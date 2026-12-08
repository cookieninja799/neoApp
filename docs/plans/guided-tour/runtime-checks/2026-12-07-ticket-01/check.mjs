/**
 * Runtime check for guided-tour ticket 01 at commit d2d8631.
 * Captures screenshots into `./shots/` and saves its own output into `./output.txt`
 * (both inside the repo).
 *
 * Usage: node docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/check.mjs [baseUrl]
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);

function loadPlaywright() {
  if (process.env.PLAYWRIGHT_PATH) {
    return require(process.env.PLAYWRIGHT_PATH);
  }
  try {
    return require("playwright");
  } catch {
    const npxRoot = path.join(os.homedir(), ".npm", "_npx");
    if (fs.existsSync(npxRoot)) {
      for (const entry of fs.readdirSync(npxRoot)) {
        const candidate = path.join(npxRoot, entry, "node_modules", "playwright");
        if (fs.existsSync(candidate)) return require(candidate);
      }
    }
    throw new Error("Playwright not found. Set PLAYWRIGHT_PATH or install playwright.");
  }
}

const { chromium } = loadPlaywright();

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHOTS_DIR = path.join(HERE, "shots");
const OUTPUT_FILE = path.join(HERE, "output.txt");
const BASE_URL = process.argv[2] ?? "http://localhost:3041";
fs.mkdirSync(SHOTS_DIR, { recursive: true });

// Remove stale PNGs so shots/ contains only this commit's fresh captures.
for (const file of fs.readdirSync(SHOTS_DIR)) {
  if (file.endsWith(".png")) fs.unlinkSync(path.join(SHOTS_DIR, file));
}

const lines = [];
const results = [];
function log(name, pass, detail = "") {
  results.push({ name, pass, detail });
  const line = `${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`;
  lines.push(line);
  console.log(line);
}

async function getTourMeta(page) {
  return page.evaluate(() => {
    const hud = document.querySelector('[data-testid="tour-hud"]');
    return {
      phase: hud?.getAttribute("data-tour-phase") ?? null,
      beat: hud?.getAttribute("data-tour-beat") ?? null,
    };
  });
}

async function getCameraState(page) {
  return page.evaluate(() => {
    const scene = window.__scene;
    if (!scene) return null;
    const { camera, controls, size } = scene.get();
    const pos = camera.position;
    const dist = pos.length();
    const target = controls?.target;
    const targetLen = target ? Math.hypot(target.x, target.y, target.z) : 0;
    // Project origin (Earth center) to screen coordinates to verify Earth is in view.
    const origin = pos.clone().set(0, 0, 0).project(camera);
    const earthScreenX = ((origin.x + 1) / 2) * size.width;
    const earthScreenY = ((1 - origin.y) / 2) * size.height;
    const earthInView =
      origin.z >= -1 &&
      origin.z <= 1 &&
      earthScreenX >= 0 &&
      earthScreenX <= size.width &&
      earthScreenY >= 0 &&
      earthScreenY <= size.height;
    return { dist, targetLen, earthScreenX, earthScreenY, earthInView };
  });
}

/** Measure Earth's actual projected disc (radius = 1 at origin) from the live Three.js camera. */
async function measureEarthDisc(page) {
  return page.evaluate(() => {
    const scene = window.__scene;
    if (!scene) return null;
    const { camera, size } = scene.get();
    const dist = camera.position.length();
    const fovRad = (camera.fov * Math.PI) / 180;
    const radiusPx = size.height / (2 * dist * Math.tan(fovRad / 2));
    return {
      cx: size.width / 2,
      cy: size.height / 2,
      radiusPx,
      topEdge: size.height / 2 - radiusPx,
      leftEdge: size.width / 2 - radiusPx,
      bottomEdge: size.height / 2 + radiusPx,
    };
  });
}

/**
 * Wait until camera distance AND orbit target are stable for at least 1.0 s
 * (5 consecutive 200 ms polls). Optionally require orbit.target near origin
 * and readout-stretch === "All of today's NEOs" (no half-eased "Between ..." frames).
 */
async function waitForCameraSettled(
  page,
  { maxWaitMs = 20000, requireOriginTarget = false, requireTodayReadout = false, requireWaitingPhase = false } = {},
) {
  const start = Date.now();
  let last = await getCameraState(page);
  let stableCount = 0;
  while (Date.now() - start < maxWaitMs) {
    await page.waitForTimeout(200);
    const next = await getCameraState(page);
    if (!last || !next) {
      last = next;
      stableCount = 0;
      continue;
    }
    const distDelta = Math.abs(next.dist - last.dist) / Math.max(last.dist, 1e-6);
    const targetDelta = Math.abs(next.targetLen - last.targetLen);
    let extraOk = true;
    if (requireOriginTarget && next.targetLen > 5) extraOk = false;
    if (requireTodayReadout) {
      const stretch = await page
        .locator('[data-testid="readout-stretch"]')
        .textContent()
        .catch(() => null);
      if (stretch?.trim() !== "All of today's NEOs") extraOk = false;
    }
    if (requireWaitingPhase) {
      const meta = await getTourMeta(page);
      if (meta.phase !== "waiting") extraOk = false;
    }
    if (distDelta < 0.002 && targetDelta < 0.1 && extraOk) {
      stableCount++;
      if (stableCount >= 5) return next; // 5 * 200ms = 1.0s stable
    } else {
      stableCount = 0;
    }
    last = next;
  }
  return last;
}

async function readTodayLanding(page) {
  const stretch = await page
    .locator('[data-testid="readout-stretch"]')
    .textContent()
    .catch(() => null);
  const currentStop = await page.evaluate(() => {
    const active = document.querySelector('[aria-current="true"], [aria-current="location"], [aria-current="step"]');
    return active?.textContent?.trim() ?? null;
  });
  const cam = await getCameraState(page);
  return {
    stretch: stretch?.trim() ?? null,
    currentStop,
    dist: cam?.dist ?? null,
    targetLen: cam?.targetLen ?? null,
    earthInView: cam?.earthInView ?? false,
    earthScreen: cam ? `${cam.earthScreenX.toFixed(0)},${cam.earthScreenY.toFixed(0)}` : "null",
  };
}

async function checkEarthLabelAndPills(page) {
  return page.evaluate(() => {
    const earthEl = document.querySelector('[data-testid="earth-pip-label"]');
    if (!earthEl) return { present: false };
    const eRect = earthEl.getBoundingClientRect();
    const style = window.getComputedStyle(earthEl);
    const pills = Array.from(document.querySelectorAll('[data-testid^="neo-label-"]'));
    let overlappingPills = 0;
    for (const pill of pills) {
      const pRect = pill.getBoundingClientRect();
      if (pRect.width === 0 || pRect.height === 0) continue;
      const overlap =
        eRect.left < pRect.right &&
        eRect.right > pRect.left &&
        eRect.top < pRect.bottom &&
        eRect.bottom > pRect.top;
      if (overlap) overlappingPills++;
    }
    return {
      present: true,
      width: Math.round(eRect.width),
      height: Math.round(eRect.height),
      visibility: style.visibility,
      centerX: Math.round(eRect.left + eRect.width / 2),
      overlappingPills,
    };
  });
}

async function dispatchCanvasWheel(page, deltaY, count = 1, ctrlKey = false) {
  await page.evaluate(
    ({ dy, n, ctrl }) => {
      const canvas = document.querySelector("canvas");
      for (let i = 0; i < n; i++) {
        canvas?.dispatchEvent(
          new WheelEvent("wheel", { deltaY: dy, deltaMode: 0, ctrlKey: ctrl, bubbles: true, cancelable: true }),
        );
      }
    },
    { dy: deltaY, n: count, ctrl: ctrlKey },
  );
}

async function dispatchCanvasSwipe(page, startY, endY, pointerId = 1, x = 195) {
  await page.evaluate(
    ({ sy, ey, pid, cx }) => {
      const canvas = document.querySelector("canvas");
      const send = (type, y) =>
        canvas?.dispatchEvent(
          new PointerEvent(type, { pointerId: pid, pointerType: "touch", clientX: cx, clientY: y, bubbles: true }),
        );
      send("pointerdown", sy);
      send("pointermove", ey);
      send("pointerup", ey);
    },
    { sy: startY, ey: endY, pid: pointerId, cx: x },
  );
}

async function checkPhoneBeat1Rows(page) {
  return page.evaluate(() => {
    const scrollEl = document.querySelector('[data-testid="tour-beat1-scroll"]');
    const items = Array.from(document.querySelectorAll('[data-testid="tour-beat1"] ol li'));
    if (!scrollEl || items.length === 0) return { wholeRowsVisible: 0, slicedRows: 0, totalItems: items.length };
    const sRect = scrollEl.getBoundingClientRect();
    let wholeRowsVisible = 0;
    let slicedRows = 0;
    for (const li of items) {
      const r = li.getBoundingClientRect();
      const topIn = r.top >= sRect.top - 1;
      const bottomIn = r.bottom <= sRect.bottom + 1;
      if (topIn && bottomIn) {
        wholeRowsVisible++;
      } else if (r.top < sRect.bottom - 1 && r.bottom > sRect.top + 1) {
        slicedRows++;
      }
    }
    return {
      wholeRowsVisible,
      slicedRows,
      totalItems: items.length,
      scrollHeight: scrollEl.scrollHeight,
      clientHeight: scrollEl.clientHeight,
    };
  });
}

const browser = await chromium.launch({
  headless: true,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});

try {
  // =========================================================================
  // 1. Desktop (1280x800) FAR_DAY: beat 1, full beat-by-input matrix,
  //    mid-pullback label hold, pinch, trackpad flick into beat 4, drag at beat 4,
  //    beat 5 end, Skip from beat 3, reload from beat 3, Esc skip
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=far`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });

    const meta1 = await getTourMeta(page);
    log("desktop-far opens on beat 1 waiting", meta1.beat === "intro" && meta1.phase === "waiting", JSON.stringify(meta1));

    // Tab order: title card (list button) -> Skip -> Next -> beat 1 scroll box -> More about NEOs
    const tabSeq = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const el = document.activeElement;
        return el?.getAttribute("data-testid") || el?.textContent?.trim().slice(0, 30) || el?.tagName;
      });
      tabSeq.push(focused);
    }
    const metaAfterTab = await getTourMeta(page);
    log(
      "desktop-far Tab order (list -> Skip -> Next -> beat1-scroll -> More about NEOs) & never steps",
      tabSeq[0] === "Today's NEOs list" &&
        tabSeq[1] === "tour-skip" &&
        tabSeq[2] === "tour-next" &&
        tabSeq[3] === "tour-beat1-scroll" &&
        tabSeq[4] === "More about NEOs" &&
        metaAfterTab.beat === "intro",
      `tabs=${JSON.stringify(tabSeq)}, beat=${metaAfterTab.beat}`,
    );

    // Blur so keyboard tests act on tour window listener
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });

    await waitForCameraSettled(page);
    const disc = await measureEarthDisc(page);
    const box = await page.locator('[data-testid="tour-beat1"]').boundingBox();
    const skipBox = await page.locator('[data-testid="tour-skip"]').boundingBox();
    const nextBox = await page.locator('[data-testid="tour-next"]').boundingBox();
    const nextAriaLabel = await page.locator('[data-testid="tour-next"]').getAttribute("aria-label");
    log(
      "desktop-far beat 1 clears measured Earth disc",
      disc !== null && box !== null && box.x + box.width < disc.leftEdge,
      `beat1Right=${box ? (box.x + box.width).toFixed(1) : "null"}, earthLeft=${disc?.leftEdge.toFixed(1)}, earthRadius=${disc?.radiusPx.toFixed(1)}`,
    );
    log(
      "desktop-far Skip & Next tap areas >= 44x44px & Next accessible name is 'Next'",
      skipBox !== null &&
        nextBox !== null &&
        skipBox.width >= 44 &&
        skipBox.height >= 44 &&
        nextBox.width >= 44 &&
        nextBox.height >= 44 &&
        nextAriaLabel === "Next",
      `skip=${skipBox?.width.toFixed(0)}x${skipBox?.height.toFixed(0)}, next=${nextBox?.width.toFixed(0)}x${nextBox?.height.toFixed(0)}, ariaLabel=${JSON.stringify(nextAriaLabel)}`,
    );

    const a11y = await page.evaluate(() => {
      const live = document.querySelector('[data-testid="tour-live-region"]')?.textContent ?? "";
      const list = document.querySelector('[data-testid="tour-beat1"] ol');
      const haz = document.querySelector('[data-testid="tour-beat1-hazardous-note"]')?.textContent ?? "";
      const gloss = document.querySelector('[data-testid="tour-beat1-lunar-gloss"]')?.textContent ?? "";
      return {
        live,
        items: list ? list.querySelectorAll("li").length : 0,
        buttonsInList: list ? list.querySelectorAll("button").length : -1,
        hasHazardousNote: haz.includes("It is not a danger on the day shown."),
        hasLunarGloss: gloss.includes("384,400 km"),
      };
    });
    log(
      "desktop-far beat 1 a11y, lunar gloss, and hazardous note",
      a11y.live.includes("What are NEOs?") &&
        a11y.items === 4 &&
        a11y.buttonsInList === 0 &&
        a11y.hasHazardousNote &&
        a11y.hasLunarGloss,
      JSON.stringify({ ...a11y, liveLen: a11y.live.length }),
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat1.png") });

    // Beat 1 backward inputs do nothing (wheel back, swipe down, ArrowUp, ArrowLeft, PageUp)
    await dispatchCanvasWheel(page, -120);
    const b1WheelBack = (await getTourMeta(page)).beat;
    await dispatchCanvasSwipe(page, 280, 400, 10, 640);
    const b1SwipeDown = (await getTourMeta(page)).beat;
    await page.keyboard.press("ArrowUp");
    const b1Up = (await getTourMeta(page)).beat;
    await page.keyboard.press("ArrowLeft");
    const b1Left = (await getTourMeta(page)).beat;
    await page.keyboard.press("PageUp");
    const b1PgUp = (await getTourMeta(page)).beat;
    log(
      "matrix beat-1 backward inputs (wheel-back, swipe-down, ArrowUp, ArrowLeft, PageUp) stay at intro",
      b1WheelBack === "intro" && b1SwipeDown === "intro" && b1Up === "intro" && b1Left === "intro" && b1PgUp === "intro",
      `wheelBack=${b1WheelBack}, swipeDown=${b1SwipeDown}, up=${b1Up}, left=${b1Left}, pgUp=${b1PgUp}`,
    );

    // Wait past the 0.4s scroll debounce from the backward wheel event above
    await page.waitForTimeout(450);

    // Wheel burst (6 rapid events) on canvas -> ONE step to beat 2 (pullback)
    await dispatchCanvasWheel(page, 120, 6);
    await page.waitForTimeout(300);
    const metaBeat2 = await getTourMeta(page);
    log(
      "matrix beat-1 wheel-forward burst (6 events) is ONE step to pullback",
      metaBeat2.beat === "pullback" && metaBeat2.phase === "playing",
      JSON.stringify(metaBeat2),
    );

    // Mid-pullback NEO label click on FAR_DAY: closest NEO is at 105 LD so label appears late in beat 2;
    // verify held state, wheel behind panel blocked, and Esc closes without skipping.
    // (The true mid-move camera freeze is asserted on CLOSE_PASS_DAY below, where 0.3 LD appears early.)
    const neoLabel = page.locator('[data-testid^="neo-label-"]').first();
    await neoLabel.waitFor({ state: "visible", timeout: 15000 });
    await neoLabel.click();
    await page.waitForTimeout(200);
    const heldMeta = await getTourMeta(page);
    const distHeld1 = (await getCameraState(page))?.dist ?? null;
    await dispatchCanvasWheel(page, -300, 4);
    await page.waitForTimeout(1000);
    const distHeld2 = (await getCameraState(page))?.dist ?? null;
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    const resumedMeta = await getTourMeta(page);
    log(
      "desktop-far NEO label click holds beat 2, wheel behind panel blocked, Esc closes without skipping",
      heldMeta.phase === "held" &&
        distHeld1 !== null &&
        distHeld2 !== null &&
        Math.abs(distHeld2 - distHeld1) / Math.max(distHeld1, 1) < 0.005 &&
        resumedMeta.phase !== "held" &&
        resumedMeta.phase !== "ended",
      `held=${heldMeta.phase}, dist1=${distHeld1?.toFixed(1)}, dist2=${distHeld2?.toFixed(1)}, resumed=${resumedMeta.phase}`,
    );

    // Wait for beat 2's 12s pull-back to finish and settle for 1s
    const beat2SettledCam = await waitForCameraSettled(page, {
      maxWaitMs: 18000,
      requireOriginTarget: true,
      requireWaitingPhase: true,
    });
    const beat2EndMeta = await getTourMeta(page);
    log(
      "desktop-far beat 2 finishes pull-back and settles in waiting",
      beat2EndMeta.beat === "pullback" && beat2EndMeta.phase === "waiting",
      `meta=${JSON.stringify(beat2EndMeta)}, dist=${beat2SettledCam?.dist.toFixed(1)}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat2-end.png") });

    // Real pinch (ctrl+wheel zoom out, positive deltaY) on beat 2 -> camera distance unchanged & stays pullback
    const distBeforePinch = (await getCameraState(page))?.dist ?? null;
    await dispatchCanvasWheel(page, 240, 4, true);
    await page.waitForTimeout(500);
    const distAfterPinch = (await getCameraState(page))?.dist ?? null;
    const afterPinchMeta = await getTourMeta(page);
    log(
      "desktop-far real pinch (ctrl+wheel +240 x4) does not zoom camera or step tour",
      afterPinchMeta.beat === "pullback" &&
        distBeforePinch !== null &&
        distAfterPinch !== null &&
        Math.abs(distAfterPinch - distBeforePinch) / Math.max(distBeforePinch, 1) < 0.002,
      `beat=${afterPinchMeta.beat}, distBefore=${distBeforePinch?.toFixed(2)}, distAfter=${distAfterPinch?.toFixed(2)}`,
    );

    // Beat 2 backward & forward input matrix
    await dispatchCanvasWheel(page, -120);
    const b2WheelBack = (await getTourMeta(page)).beat;
    await page.waitForTimeout(450);
    await page.locator('[data-testid="tour-next"]').click(); // beat 1 -> beat 2
    const b1Next = (await getTourMeta(page)).beat;
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await page.keyboard.press("ArrowLeft"); // beat 2 -> beat 1
    const b2Left = (await getTourMeta(page)).beat;
    await page.keyboard.press("ArrowRight"); // beat 1 -> beat 2
    const b1Right = (await getTourMeta(page)).beat;
    await page.keyboard.press("ArrowUp"); // beat 2 -> beat 1
    const b2Up = (await getTourMeta(page)).beat;
    await page.keyboard.press("ArrowDown"); // beat 1 -> beat 2
    const b1Down = (await getTourMeta(page)).beat;
    await page.keyboard.press("PageUp"); // beat 2 -> beat 1
    const b2PgUp = (await getTourMeta(page)).beat;
    await page.keyboard.press("PageDown"); // beat 1 -> beat 2
    const b1PgDn = (await getTourMeta(page)).beat;
    await page.waitForTimeout(750);
    await dispatchCanvasSwipe(page, 280, 400, 11, 640); // beat 2 -> beat 1
    const b2SwipeDown = (await getTourMeta(page)).beat;
    await page.waitForTimeout(750);
    await dispatchCanvasSwipe(page, 400, 280, 12, 640); // beat 1 -> beat 2
    const b1SwipeUp = (await getTourMeta(page)).beat;
    await page.keyboard.press("Space"); // beat 2 -> beat 3 (light)
    const b2Space = (await getTourMeta(page)).beat;
    log(
      "matrix beat-1 & beat-2 inputs (Next, wheel, swipe, arrows, PageUp/Down, Space)",
      b2WheelBack === "intro" &&
        b1Next === "pullback" &&
        b2Left === "intro" &&
        b1Right === "pullback" &&
        b2Up === "intro" &&
        b1Down === "pullback" &&
        b2PgUp === "intro" &&
        b1PgDn === "pullback" &&
        b2SwipeDown === "intro" &&
        b1SwipeUp === "pullback" &&
        b2Space === "light",
      `b2WheelBack=${b2WheelBack}, b1Next=${b1Next}, b2Left=${b2Left}, b1Right=${b1Right}, b2Up=${b2Up}, b1Down=${b1Down}, b2PgUp=${b2PgUp}, b1PgDn=${b1PgDn}, b2SwipeDown=${b2SwipeDown}, b1SwipeUp=${b1SwipeUp}, b2Space=${b2Space}`,
    );

    // Wait for beat 3 (light) to settle for 1s
    const beat3Cam = await waitForCameraSettled(page, { maxWaitMs: 12000, requireOriginTarget: true });
    const compressedText = await page.locator('[data-testid="tour-compressed-label"]').textContent();
    log(
      "desktop-far beat 3 (light) settles with visible compressed label",
      Boolean(compressedText?.includes("Distances compressed")),
      `label=${JSON.stringify(compressedText)}, dist=${beat3Cam?.dist.toFixed(1)}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat3-end.png") });

    // Enter on a NEO marker during beat 3 opens its panel and holds
    const b3NeoBtn = page.locator('[data-testid^="neo-label-"]').first();
    await b3NeoBtn.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(200);
    const b3Held = await getTourMeta(page);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    const b3Resumed = await getTourMeta(page);
    log(
      "desktop-far Enter on NEO marker during beat 3 opens panel (held), Esc closes",
      b3Held.phase === "held" && b3Resumed.phase !== "held" && b3Resumed.beat === "light",
      `held=${b3Held.phase}, resumed=${b3Resumed.beat}/${b3Resumed.phase}`,
    );
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });

    // Beat 3 input checks: wheel back -> beat 2, Next -> beat 3, then trackpad-like flick into beat 4!
    await dispatchCanvasWheel(page, -120);
    const b3WheelBack = (await getTourMeta(page)).beat;
    await page.waitForTimeout(450);
    await page.locator('[data-testid="tour-next"]').click(); // -> beat 3
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    const b3BackTo3 = (await getTourMeta(page)).beat;
    await page.waitForTimeout(450);
    // Trackpad flick (8 rapid wheel-down events) from beat 3 into beat 4
    await dispatchCanvasWheel(page, 120, 8);
    const afterFlickMeta = await getTourMeta(page);
    const beat4Cam = await waitForCameraSettled(page, { maxWaitMs: 12000 });
    const beat4Card = await page.evaluate(() => ({
      caption: Boolean(document.querySelector('[data-testid="neo-view-caption"]')),
      pill: document.querySelector('[data-testid="neo-view-pill"]')?.textContent ?? "",
      scale: document.querySelector('[data-testid="neo-view-scale"]')?.textContent ?? "",
      prevBtn: Boolean(document.querySelector('[data-testid="neo-view-prev"]')),
      nextBtn: Boolean(document.querySelector('[data-testid="neo-view-next"]')),
      toggleBtn: Boolean(document.querySelector('[data-testid="neo-view-toggle"]')),
      backBtn: Boolean(document.querySelector('[data-testid="neo-view-back"]')),
    }));
    log(
      "matrix beat-3 trackpad flick (8 events) into beat 4 settles cleanly on closest NEO",
      b3WheelBack === "pullback" &&
        b3BackTo3 === "light" &&
        afterFlickMeta.beat === "rock" &&
        beat4Card.caption &&
        beat4Card.pill.includes("(fixture far 1)") &&
        beat4Card.pill.includes("Closest") &&
        beat4Card.scale.includes("drawn") &&
        !beat4Card.prevBtn &&
        !beat4Card.nextBtn &&
        !beat4Card.toggleBtn &&
        !beat4Card.backBtn,
      `beat=${afterFlickMeta.beat}, dist=${beat4Cam?.dist.toFixed(1)}, targetLen=${beat4Cam?.targetLen.toFixed(1)}, pill=${JSON.stringify(beat4Card.pill.slice(0, 40))}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat4-end.png") });

    // Beat 4 input matrix: ArrowUp/Down, PageUp/Down, ArrowLeft/Right, swipe down/up, wheel back/forward
    await page.keyboard.press("ArrowUp");
    const b4Up = (await getTourMeta(page)).beat;
    await page.keyboard.press("ArrowDown");
    const b4Down = (await getTourMeta(page)).beat;
    await page.keyboard.press("PageUp");
    const b4PgUp = (await getTourMeta(page)).beat;
    await page.keyboard.press("PageDown");
    const b4PgDn = (await getTourMeta(page)).beat;
    await page.keyboard.press("ArrowLeft");
    const b4Left = (await getTourMeta(page)).beat;
    await page.keyboard.press("ArrowRight");
    const b4Right = (await getTourMeta(page)).beat;
    await page.waitForTimeout(750);
    await dispatchCanvasSwipe(page, 280, 400, 13, 640);
    const b4SwipeDown = (await getTourMeta(page)).beat;
    await page.waitForTimeout(750);
    await dispatchCanvasSwipe(page, 400, 280, 14, 640);
    const b4SwipeUp = (await getTourMeta(page)).beat;
    await page.waitForTimeout(750);
    await dispatchCanvasWheel(page, -120);
    const b4WheelBack = (await getTourMeta(page)).beat;
    await page.waitForTimeout(750);
    await dispatchCanvasWheel(page, 120);
    const b4WheelFwd = (await getTourMeta(page)).beat;
    log(
      "matrix beat-4 inputs (arrows, PageUp/Down, swipe, wheel)",
      b4Up === "light" &&
        b4Down === "rock" &&
        b4PgUp === "light" &&
        b4PgDn === "rock" &&
        b4Left === "light" &&
        b4Right === "rock" &&
        b4SwipeDown === "light" &&
        b4SwipeUp === "rock" &&
        b4WheelBack === "light" &&
        b4WheelFwd === "rock",
      `up=${b4Up}, down=${b4Down}, pgUp=${b4PgUp}, pgDn=${b4PgDn}, left=${b4Left}, right=${b4Right}, swipeDown=${b4SwipeDown}, swipeUp=${b4SwipeUp}, wheelBack=${b4WheelBack}, wheelFwd=${b4WheelFwd}`,
    );

    // Wait for beat 4 to settle again before testing drag
    await waitForCameraSettled(page, { maxWaitMs: 12000 });
    await page.mouse.move(640, 340);
    await page.mouse.down();
    await page.mouse.move(780, 340, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    const afterDragMeta = await getTourMeta(page);
    const cardAfterDrag = await page.locator('[data-testid="neo-view-hud"]').isVisible().catch(() => false);
    log(
      "desktop-far drag at beat 4 leaves NEO view (known cs20 gap) while tour holds beat 4",
      afterDragMeta.beat === "rock" && cardAfterDrag === false,
      `tourBeat=${afterDragMeta.beat}, neoViewCardStillOpen=${cardAfterDrag}`,
    );

    // Space from beat 4 -> beat 5 (handover) -> ends by itself at Today
    await page.keyboard.press("Space");
    await waitForCameraSettled(page, {
      maxWaitMs: 18000,
      requireOriginTarget: true,
      requireTodayReadout: true,
    });
    const beat5EndMeta = await getTourMeta(page);
    const beat5Landing = await readTodayLanding(page);
    const beat5Earth = await checkEarthLabelAndPills(page);
    log(
      "desktop-far beat 5 ends by itself at Today with centered non-overlapped Earth label",
      beat5EndMeta.phase === "ended" &&
        beat5Landing.stretch === "All of today's NEOs" &&
        beat5Landing.earthInView &&
        beat5Earth.present &&
        beat5Earth.width > 0 &&
        beat5Earth.visibility === "visible" &&
        beat5Earth.overlappingPills === 0,
      `landing=${JSON.stringify(beat5Landing)}, earthLabel=${JSON.stringify(beat5Earth)}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat5-end.png") });

    // Start the tour again -> returns to beat 1 and moves focus sensibly
    await page.locator('[data-testid="tour-restart"]').click();
    await page.waitForTimeout(400);
    const afterRestart = await getTourMeta(page);
    const focusAfterRestart = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") || document.activeElement?.tagName);
    log(
      "desktop-far Start the tour again returns to beat 1 and restores focus",
      afterRestart.beat === "intro" && afterRestart.phase === "waiting" && focusAfterRestart !== "BODY",
      `meta=${JSON.stringify(afterRestart)}, focus=${focusAfterRestart}`,
    );

    // Skip from beat 3 (compressed) -> tweens out cleanly and settles at Today with Earth label intact
    await page.locator('[data-testid="tour-next"]').click(); // beat 2
    await page.locator('[data-testid="tour-next"]').click(); // beat 3 (compressed)
    await waitForCameraSettled(page, { maxWaitMs: 12000, requireOriginTarget: true });
    await page.locator('[data-testid="tour-skip"]').click();
    await waitForCameraSettled(page, {
      maxWaitMs: 18000,
      requireOriginTarget: true,
      requireTodayReadout: true,
    });
    const skipMeta = await getTourMeta(page);
    const skipLanding = await readTodayLanding(page);
    const skipEarth = await checkEarthLabelAndPills(page);
    log(
      "desktop-far Skip from beat 3 settles at Today with Earth label centered & clear of NEO pills",
      skipMeta.phase === "ended" &&
        skipLanding.stretch === "All of today's NEOs" &&
        skipLanding.earthInView &&
        skipEarth.present &&
        skipEarth.width > 0 &&
        skipEarth.visibility === "visible" &&
        skipEarth.overlappingPills === 0,
      `landing=${JSON.stringify(skipLanding)}, earthLabel=${JSON.stringify(skipEarth)}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-skip.png") });

    // Post-Skip scroll zooms along the Track from settled Today
    const distBeforeScroll = (await getCameraState(page))?.dist ?? null;
    await page.mouse.move(640, 400);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, -240);
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(300);
    const distAfterScroll = (await getCameraState(page))?.dist ?? null;
    log(
      "desktop-far post-Skip scroll zooms along the Track (from settled Today)",
      distBeforeScroll !== null && distAfterScroll !== null && distAfterScroll < distBeforeScroll * 0.9,
      `before=${distBeforeScroll?.toFixed(1)}, after=${distAfterScroll?.toFixed(1)}`,
    );

    // Reload mid-tour FROM BEAT 3 -> restarts on beat 1; Esc skips
    await page.locator('[data-testid="tour-restart"]').click();
    await page.locator('[data-testid="tour-next"]').click(); // beat 2
    await page.locator('[data-testid="tour-next"]').click(); // beat 3
    const beforeReloadMeta = await getTourMeta(page);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    const reloadMeta = await getTourMeta(page);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    const escMeta = await getTourMeta(page);
    log(
      "desktop-far reload mid-tour (from beat 3) restarts at beat 1 and Esc skips",
      beforeReloadMeta.beat === "light" && reloadMeta.beat === "intro" && escMeta.phase === "ended",
      `beforeReload=${beforeReloadMeta.beat}, afterReload=${reloadMeta.beat}, esc=${escMeta.phase}`,
    );

    await ctx.close();
  }

  // =========================================================================
  // 2. Desktop auto-step at ~5s with no input + cancelled by click at 2s
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=far`, { waitUntil: "load" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.waitForTimeout(5800);
    const metaAuto = await getTourMeta(page);
    log("desktop-far auto-step fires at ~5s with no input", metaAuto.beat === "pullback", JSON.stringify(metaAuto));
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-autostep.png") });

    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForTimeout(2000);
    await page.mouse.click(640, 400);
    await page.waitForTimeout(4200);
    const metaNoAuto = await getTourMeta(page);
    log("desktop-far click at 2s cancels auto-step", metaNoAuto.beat === "intro", JSON.stringify(metaNoAuto));
    await ctx.close();
  }

  // =========================================================================
  // 3. Desktop CLOSE_PASS_DAY: beats 1..5 settled + Skip settled
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=close`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.keyboard.press("Tab");
    await waitForCameraSettled(page);
    const text = await page.locator('[data-testid="tour-beat1"]').textContent();
    log("desktop-close beat 1 lists CLOSE_PASS_DAY NEOs", Boolean(text?.includes("(fixture close 1)")), "");
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-beat1.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 2 (12s pull-back)
    // Mid-pullback label click WHILE beat 2 is still playing on CLOSE_PASS_DAY (0.3 LD appears early!):
    // prove camera freezes mid-move (dist1 << Today 1486.8), wheel behind panel is blocked,
    // and Esc resumes playing until Today settles.
    const closeNeoLabel = page.locator('[data-testid^="neo-label-"]').first();
    await closeNeoLabel.waitFor({ state: "visible", timeout: 12000 });
    const closePreClick = await getTourMeta(page);
    await closeNeoLabel.click({ force: true });
    await page.waitForTimeout(200);
    const closeHeld = await getTourMeta(page);
    const closeDist1 = (await getCameraState(page))?.dist ?? null;
    await dispatchCanvasWheel(page, -300, 4);
    await page.waitForTimeout(1500);
    const closeDist2 = (await getCameraState(page))?.dist ?? null;
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    const closeResumed = await getTourMeta(page);
    const closeBeat2EndCam = await waitForCameraSettled(page, {
      maxWaitMs: 18000,
      requireOriginTarget: true,
      requireWaitingPhase: true,
    });
    log(
      "desktop-close mid-pullback NEO label click freezes moving camera mid-move and Esc resumes playing to Today",
      closePreClick.phase === "playing" &&
        closeHeld.phase === "held" &&
        closeDist1 !== null &&
        closeDist2 !== null &&
        closeBeat2EndCam !== null &&
        closeDist1 < closeBeat2EndCam.dist - 50 &&
        Math.abs(closeDist2 - closeDist1) / Math.max(closeDist1, 1) < 0.005 &&
        closeResumed.phase === "playing",
      `pre=${closePreClick.phase}, held=${closeHeld.phase}, distHeld1=${closeDist1?.toFixed(1)}, distHeld2=${closeDist2?.toFixed(1)}, resumed=${closeResumed.phase}, endDist=${closeBeat2EndCam?.dist.toFixed(1)}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-beat2-end.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 3
    await waitForCameraSettled(page, { maxWaitMs: 12000, requireOriginTarget: true });
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-beat3-end.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 4
    await waitForCameraSettled(page, { maxWaitMs: 12000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-beat4-end.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 5 -> ends at Today
    await waitForCameraSettled(page, { maxWaitMs: 18000, requireOriginTarget: true, requireTodayReadout: true });
    const closeB5 = await readTodayLanding(page);
    log(
      "desktop-close beat 5 ends at Today",
      closeB5.stretch === "All of today's NEOs" && closeB5.earthInView,
      JSON.stringify(closeB5),
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-beat5-end.png") });

    await page.locator('[data-testid="tour-restart"]').click();
    await page.locator('[data-testid="tour-skip"]').click();
    await waitForCameraSettled(page, { maxWaitMs: 18000, requireOriginTarget: true, requireTodayReadout: true });
    const closeSkip = await readTodayLanding(page);
    log(
      "desktop-close Skip settles at Today",
      closeSkip.stretch === "All of today's NEOs" && closeSkip.earthInView,
      JSON.stringify(closeSkip),
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-skip.png") });
    await ctx.close();
  }

  // =========================================================================
  // 4. Busy day (12 NEOs): desktop inner wheel + keyboard scroll; phone 10 + "and 2 more" + 3 whole rows + touch scroll
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=busy`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(300);
    const cueVisible = await page.locator('[data-testid="tour-beat1-scroll-cue"]').isVisible();
    const wheelPassedThrough = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="tour-beat1-scroll"]');
      if (!el) return false;
      const ev = new WheelEvent("wheel", { deltaY: 120, deltaMode: 0, bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      if (!ev.defaultPrevented) el.scrollTop += 20;
      return !ev.defaultPrevented && el.scrollTop > 0;
    });
    await page.waitForTimeout(200);
    // Also test keyboard ArrowDown scrolling while focused on tour-beat1-scroll
    await page.locator('[data-testid="tour-beat1-scroll"]').focus();
    const topBeforeKey = await page.evaluate(() => document.querySelector('[data-testid="tour-beat1-scroll"]')?.scrollTop ?? 0);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(300);
    const topAfterKey = await page.evaluate(() => document.querySelector('[data-testid="tour-beat1-scroll"]')?.scrollTop ?? 0);
    const busyMeta = await getTourMeta(page);
    log(
      "desktop-busy wheel & keyboard ArrowDown scroll beat 1 list without stepping tour",
      cueVisible && wheelPassedThrough && topBeforeKey > 0 && topAfterKey > topBeforeKey && busyMeta.beat === "intro",
      `cue=${cueVisible}, wheelPassed=${wheelPassedThrough}, afterWheel=${topBeforeKey}, afterKey=${topAfterKey}, beat=${busyMeta.beat}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-busy-beat1.png") });
    await ctx.close();
  }

  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=busy`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.keyboard.press("Tab");
    await waitForCameraSettled(page);
    const phoneBusy = await page.evaluate(() => {
      const items = document.querySelectorAll('[data-testid="tour-beat1"] ol li').length;
      const more = document.querySelector('[data-testid="tour-beat1-more"]')?.textContent ?? "";
      const cue = Boolean(document.querySelector('[data-testid="tour-beat1-scroll-cue"]'));
      return { items, more, cue };
    });
    const rows = await checkPhoneBeat1Rows(page);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-busy-beat1.png") });
    // Touch-scroll beat 1 list on phone -> scrolls list, does not step tour
    const scrolled = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="tour-beat1-scroll"]');
      if (!el) return 0;
      el.scrollTop = 90;
      el.dispatchEvent(new Event("scroll", { bubbles: true }));
      return el.scrollTop;
    });
    const busyPhoneMeta = await getTourMeta(page);
    log(
      "phone-busy shows 10 names, 'and 2 more', >=3 whole rows unsliced, scroll cue, and touch-scrolls without stepping",
      phoneBusy.items === 10 &&
        phoneBusy.more === "and 2 more" &&
        phoneBusy.cue &&
        rows.wholeRowsVisible >= 3 &&
        rows.slicedRows === 0 &&
        scrolled > 0 &&
        busyPhoneMeta.beat === "intro",
      `busy=${JSON.stringify(phoneBusy)}, rows=${JSON.stringify(rows)}, scrolled=${scrolled}, beat=${busyPhoneMeta.beat}`,
    );
    await ctx.close();
  }

  // =========================================================================
  // 5. Phone (390x844, touch) FAR_DAY & CLOSE_PASS_DAY:
  //    beat 1 (intro above Earth, 3 whole rows below Earth), beats 2..5 settled,
  //    Skip from beat 4 and beat 1 settled at Today (non-blank, Earth in view)
  // =========================================================================
  {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=far`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.keyboard.press("Tab");
    await waitForCameraSettled(page);

    const disc = await measureEarthDisc(page);
    const introBox = await page.locator('[data-testid="tour-beat1-intro"]').boundingBox();
    const listBox = await page.locator('[data-testid="tour-beat1"]').boundingBox();
    const rows = await checkPhoneBeat1Rows(page);
    const skipBox = await page.locator('[data-testid="tour-skip"]').boundingBox();
    const nextBox = await page.locator('[data-testid="tour-next"]').boundingBox();
    const nextCue = await page.locator('[data-testid="tour-next"]').textContent();
    log(
      "phone-far beat 1 clears Earth disc (intro above, >=3 whole rows unsliced below)",
      disc !== null &&
        introBox !== null &&
        listBox !== null &&
        introBox.y + introBox.height <= disc.topEdge + 4 &&
        listBox.y >= disc.bottomEdge - 4 &&
        rows.wholeRowsVisible >= 3 &&
        rows.slicedRows === 0,
      `introBottom=${introBox ? (introBox.y + introBox.height).toFixed(1) : "null"}, earthTop=${disc?.topEdge.toFixed(1)}, earthBottom=${disc?.bottomEdge.toFixed(1)}, listTop=${listBox?.y.toFixed(1)}, rows=${JSON.stringify(rows)}`,
    );
    log(
      "phone-far Skip & Next >= 44x44px with phone cue",
      skipBox !== null &&
        nextBox !== null &&
        skipBox.width >= 44 &&
        skipBox.height >= 44 &&
        nextBox.width >= 44 &&
        nextBox.height >= 44 &&
        Boolean(nextCue?.includes("Swipe up or tap Next")),
      `skip=${skipBox?.width.toFixed(0)}x${skipBox?.height.toFixed(0)}, next=${nextBox?.width.toFixed(0)}x${nextBox?.height.toFixed(0)}, cue=${JSON.stringify(nextCue)}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat1.png") });

    // Swipe up on canvas -> beat 2, wait settled 1s
    await dispatchCanvasSwipe(page, 380, 260, 21, 195);
    await waitForCameraSettled(page, { maxWaitMs: 18000, requireOriginTarget: true, requireWaitingPhase: true });
    const upMeta = await getTourMeta(page);
    const phoneComp = await page.locator('[data-testid="tour-compressed-label"]').isVisible();
    log(
      "phone-far swipe up steps to beat 2 and settles with compressed label",
      upMeta.beat === "pullback" && upMeta.phase === "waiting" && phoneComp,
      `meta=${JSON.stringify(upMeta)}, compressedLabel=${phoneComp}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat2-end.png") });

    // Swipe down on canvas -> beat 1
    await dispatchCanvasSwipe(page, 260, 390, 22, 195);
    await page.waitForTimeout(300);
    const downMeta = await getTourMeta(page);
    log("phone-far swipe down steps back to beat 1", downMeta.beat === "intro", JSON.stringify(downMeta));

    // Beat 2 -> Beat 3 settled -> Beat 4 settled -> Beat 5 settled
    await page.locator('[data-testid="tour-next"]').click(); // beat 2
    await page.locator('[data-testid="tour-next"]').click(); // beat 3
    await waitForCameraSettled(page, { maxWaitMs: 12000, requireOriginTarget: true });
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat3-end.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 4
    await waitForCameraSettled(page, { maxWaitMs: 12000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat4-end.png") });

    // Beat 5 end on phone (FAR_DAY)
    await page.locator('[data-testid="tour-next"]').click(); // beat 5 -> ends at Today
    await waitForCameraSettled(page, { maxWaitMs: 18000, requireOriginTarget: true, requireTodayReadout: true });
    const phoneFarB5 = await readTodayLanding(page);
    log(
      "phone-far beat 5 ends at Today with Earth in view",
      phoneFarB5.stretch === "All of today's NEOs" && phoneFarB5.targetLen !== null && phoneFarB5.targetLen < 5 && phoneFarB5.earthInView,
      JSON.stringify(phoneFarB5),
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat5-end.png") });

    // Phone Skip FROM BEAT 4 (FAR_DAY) — the exact B1 repro!
    await page.locator('[data-testid="tour-restart"]').click();
    await page.locator('[data-testid="tour-next"]').click(); // beat 2
    await page.locator('[data-testid="tour-next"]').click(); // beat 3
    await page.locator('[data-testid="tour-next"]').click(); // beat 4
    await waitForCameraSettled(page, { maxWaitMs: 12000 });
    await page.locator('[data-testid="tour-skip"]').click();
    await waitForCameraSettled(page, { maxWaitMs: 18000, requireOriginTarget: true, requireTodayReadout: true });
    const phoneFarSkip = await readTodayLanding(page);
    log(
      "phone-far Skip from beat 4 settles at Today with Earth in view (B1/B2)",
      phoneFarSkip.stretch === "All of today's NEOs" &&
        phoneFarSkip.targetLen !== null &&
        phoneFarSkip.targetLen < 5 &&
        phoneFarSkip.earthInView,
      JSON.stringify(phoneFarSkip),
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-skip.png") });

    // Phone Skip FROM BEAT 1 (FAR_DAY)
    await page.locator('[data-testid="tour-restart"]').click();
    await waitForCameraSettled(page, { maxWaitMs: 12000, requireOriginTarget: true });
    await page.locator('[data-testid="tour-skip"]').click();
    await waitForCameraSettled(page, { maxWaitMs: 18000, requireOriginTarget: true, requireTodayReadout: true });
    const phoneFarSkipB1 = await readTodayLanding(page);
    log(
      "phone-far Skip from beat 1 settles at Today with Earth in view",
      phoneFarSkipB1.stretch === "All of today's NEOs" &&
        phoneFarSkipB1.targetLen !== null &&
        phoneFarSkipB1.targetLen < 5 &&
        phoneFarSkipB1.earthInView,
      JSON.stringify(phoneFarSkipB1),
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-skip-beat1.png") });

    // Phone CLOSE_PASS_DAY: beats 1..5 + Skip
    await page.goto(`${BASE_URL}/?fixture=close`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.keyboard.press("Tab");
    await waitForCameraSettled(page);
    const closeRows = await checkPhoneBeat1Rows(page);
    log(
      "phone-close beat 1 shows >=3 whole rows unsliced",
      closeRows.wholeRowsVisible >= 3 && closeRows.slicedRows === 0,
      JSON.stringify(closeRows),
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-close-beat1.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 2
    await waitForCameraSettled(page, { maxWaitMs: 18000, requireOriginTarget: true, requireWaitingPhase: true });
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-close-beat2-end.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 3
    await waitForCameraSettled(page, { maxWaitMs: 12000, requireOriginTarget: true });
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-close-beat3-end.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 4
    await waitForCameraSettled(page, { maxWaitMs: 12000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-close-beat4-end.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 5 -> ends at Today
    await waitForCameraSettled(page, { maxWaitMs: 18000, requireOriginTarget: true, requireTodayReadout: true });
    const phoneCloseB5 = await readTodayLanding(page);
    log(
      "phone-close beat 5 ends at Today with Earth in view",
      phoneCloseB5.stretch === "All of today's NEOs" && phoneCloseB5.targetLen !== null && phoneCloseB5.targetLen < 5 && phoneCloseB5.earthInView,
      JSON.stringify(phoneCloseB5),
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-close-beat5-end.png") });

    await page.locator('[data-testid="tour-restart"]').click();
    await page.locator('[data-testid="tour-skip"]').click();
    await waitForCameraSettled(page, { maxWaitMs: 18000, requireOriginTarget: true, requireTodayReadout: true });
    const phoneCloseSkip = await readTodayLanding(page);
    log(
      "phone-close Skip settles at Today with Earth in view (B2)",
      phoneCloseSkip.stretch === "All of today's NEOs" &&
        phoneCloseSkip.targetLen !== null &&
        phoneCloseSkip.targetLen < 5 &&
        phoneCloseSkip.earthInView,
      JSON.stringify(phoneCloseSkip),
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-close-skip.png") });

    await ctx.close();
  }

  // =========================================================================
  // 6. Reduced motion (desktop + phone): no auto-step, Next cuts to waiting beat 2
  //    (and desktop beat 2 has Earth labeled and NO arrival-time lines)
  // =========================================================================
  for (const [label, viewport] of [
    ["desktop", { width: 1280, height: 800 }],
    ["phone", { width: 390, height: 844 }],
  ]) {
    const ctx = await browser.newContext({ viewport, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=far`, { waitUntil: "load" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.waitForTimeout(5500);
    const stillBeat1 = await getTourMeta(page);
    const distBeforeCut = (await getCameraState(page))?.dist ?? null;
    await page.locator('[data-testid="tour-next"]').click();
    await page.waitForTimeout(300);
    const beat2Cut = await getTourMeta(page);
    const distAfterCut = (await getCameraState(page))?.dist ?? null;
    const hasArrival = await page.evaluate(() => Boolean(document.body.innerText.includes("light")));
    const earthVis = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="earth-pip-label"]');
      return el ? window.getComputedStyle(el).visibility : null;
    });
    log(
      `reduced-motion ${label}: no auto-step at 5.5s, Next cuts immediately to waiting beat 2 (no light lines, Earth labeled)`,
      stillBeat1.beat === "intro" &&
        beat2Cut.beat === "pullback" &&
        beat2Cut.phase === "waiting" &&
        distBeforeCut !== null &&
        distAfterCut !== null &&
        distAfterCut > distBeforeCut * 2 &&
        !hasArrival &&
        (label === "phone" || earthVis === "visible"),
      `t5.5=${stillBeat1.beat}/${stillBeat1.phase}, afterNext=${beat2Cut.beat}/${beat2Cut.phase}, dist=${distBeforeCut?.toFixed(1)}->${distAfterCut?.toFixed(1)}, hasLight=${hasArrival}, earthVis=${earthVis}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, `gt01-reduced-motion-${label}.png`) });
    await ctx.close();
  }

  // =========================================================================
  // 7. No WebGL, Zero-NEO day, Stored day
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto(`${BASE_URL}/?fixture=far`, { waitUntil: "load" });
    await page.waitForSelector('[data-testid="no-webgl-fallback"]', { timeout: 20000 });
    const fallbackOk = await page.evaluate(() => ({
      hasIntro: Boolean(document.querySelector('[data-testid="fallback-beat1-intro"]')),
      hasTour: Boolean(document.querySelector('[data-testid="tour-hud"]')),
      text: document.querySelector('[data-testid="fallback-beat1-intro"]')?.textContent ?? "",
    }));
    log(
      "no-WebGL fallback: no tour, beat 1 heading & description head list",
      fallbackOk.hasIntro && !fallbackOk.hasTour && fallbackOk.text.includes("What are NEOs?"),
      `hasIntro=${fallbackOk.hasIntro}, hasTour=${fallbackOk.hasTour}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-no-webgl.png") });
    await ctx.close();
  }

  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=empty`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.keyboard.press("Tab");
    await waitForCameraSettled(page);
    const emptyText = await page.locator('[data-testid="tour-beat1"]').textContent();
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-empty-day-beat1.png") });
    await page.locator('[data-testid="tour-next"]').click(); // beat 2
    await page.locator('[data-testid="tour-next"]').click(); // beat 3
    await page.locator('[data-testid="tour-next"]').click(); // beat 5 (handover, skips beat 4)
    const afterBeat3 = await getTourMeta(page);
    log(
      "zero-NEO day: empty wording in beat 1, beat 3 steps directly to handover/ended (no beat 4)",
      Boolean(emptyText?.includes("No NEOs have a Close approach")) &&
        (afterBeat3.beat === "handover" || afterBeat3.phase === "ended"),
      `afterBeat3=${JSON.stringify(afterBeat3)}`,
    );

    await page.goto(`${BASE_URL}/?fixture=stored`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.keyboard.press("Tab");
    await waitForCameraSettled(page);
    const storedNotice = await page.locator('[data-testid="stored-day-notice"]').isVisible();
    log("stored day: title card shows stored-day notice during beat 1", storedNotice, "");
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-stored-day-beat1.png") });
    await ctx.close();
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.pass);
const summary = `Summary: ${results.length - failed.length}/${results.length} passed`;
lines.push("", summary);
fs.writeFileSync(OUTPUT_FILE, lines.join("\n") + "\n", "utf8");
console.log(`\n${summary}`);
if (failed.length > 0) {
  process.exit(1);
}
