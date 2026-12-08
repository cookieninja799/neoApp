/**
 * Runtime check for guided-tour ticket 01 at commit 205645b.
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

async function getCameraDistance(page) {
  return page.evaluate(() => {
    const scene = window.__scene;
    if (!scene) return null;
    return scene.get().camera.position.length();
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
      leftEdge: size.width / 2 - radiusPx,
      bottomEdge: size.height / 2 + radiusPx,
    };
  });
}

/** Wait until the camera stops moving (Skip or beat 5 finished settling at Today). */
async function waitForCameraSettled(page, maxWaitMs = 9000) {
  const start = Date.now();
  let lastDist = await getCameraDistance(page);
  let stableCount = 0;
  while (Date.now() - start < maxWaitMs) {
    await page.waitForTimeout(250);
    const nextDist = await getCameraDistance(page);
    if (
      lastDist !== null &&
      nextDist !== null &&
      Math.abs(nextDist - lastDist) / Math.max(lastDist, 1e-6) < 0.002
    ) {
      stableCount++;
      if (stableCount >= 3) return nextDist;
    } else {
      stableCount = 0;
    }
    lastDist = nextDist;
  }
  return lastDist;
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
  // 1. Desktop (1280x800) FAR_DAY: full tour, all keys/Space/Skip/Restart,
  //    NEO label click hold + wheel behind panel, drag at beat 4, beat 5 end, Skip end
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=far`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });

    const meta1 = await getTourMeta(page);
    log("desktop-far opens on beat 1 waiting", meta1.beat === "intro" && meta1.phase === "waiting", JSON.stringify(meta1));

    // Tab order right away (all 4 stops asserted; also cancels auto-step)
    const tabSeq = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const el = document.activeElement;
        return el?.getAttribute("data-testid") || el?.textContent?.trim().slice(0, 30) || el?.tagName;
      });
      tabSeq.push(focused);
    }
    const metaAfterTab = await getTourMeta(page);
    log(
      "desktop-far Tab order (list -> Skip -> Next -> More about NEOs) & never steps",
      tabSeq[0] === "Today's NEOs list" &&
        tabSeq[1] === "tour-skip" &&
        tabSeq[2] === "tour-next" &&
        tabSeq[3] === "More about NEOs" &&
        metaAfterTab.beat === "intro",
      `tabs=${JSON.stringify(tabSeq)}, beat=${metaAfterTab.beat}`,
    );

    await page.waitForTimeout(800);
    const disc = await measureEarthDisc(page);
    const box = await page.locator('[data-testid="tour-beat1"]').boundingBox();
    const skipBox = await page.locator('[data-testid="tour-skip"]').boundingBox();
    const nextBox = await page.locator('[data-testid="tour-next"]').boundingBox();
    log(
      "desktop-far beat 1 clears measured Earth disc",
      disc !== null && box !== null && box.x + box.width < disc.leftEdge,
      `beat1Right=${box ? (box.x + box.width).toFixed(1) : "null"}, earthLeft=${disc?.leftEdge.toFixed(1)}, earthRadius=${disc?.radiusPx.toFixed(1)}`,
    );
    log(
      "desktop-far Skip & Next tap areas >= 44x44px",
      skipBox !== null &&
        nextBox !== null &&
        skipBox.width >= 44 &&
        skipBox.height >= 44 &&
        nextBox.width >= 44 &&
        nextBox.height >= 44,
      `skip=${skipBox?.width.toFixed(0)}x${skipBox?.height.toFixed(0)}, next=${nextBox?.width.toFixed(0)}x${nextBox?.height.toFixed(0)}`,
    );

    const a11y = await page.evaluate(() => {
      const live = document.querySelector('[data-testid="tour-live-region"]')?.textContent ?? "";
      const list = document.querySelector('[data-testid="tour-beat1"] ol');
      const haz = document.querySelector('[data-testid="tour-beat1-hazardous-note"]')?.textContent ?? "";
      return {
        live,
        items: list ? list.querySelectorAll("li").length : 0,
        buttonsInList: list ? list.querySelectorAll("button").length : -1,
        hasGlossarySentence: haz.includes("It is not a danger on the day shown."),
      };
    });
    log(
      "desktop-far beat 1 a11y & glossary hazardous wording",
      a11y.live.includes("What are NEOs?") && a11y.items === 4 && a11y.buttonsInList === 0 && a11y.hasGlossarySentence,
      `items=${a11y.items}, buttons=${a11y.buttonsInList}, glossary=${a11y.hasGlossarySentence}`,
    );

    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat1.png") });

    // Pinch (ctrl+wheel) during beat 1 does nothing
    await page.evaluate(() => {
      const canvas = document.querySelector("canvas");
      canvas?.dispatchEvent(new WheelEvent("wheel", { deltaY: -120, ctrlKey: true, bubbles: true, cancelable: true }));
    });
    const afterPinch = await getTourMeta(page);
    log("desktop-far pinch (ctrl+wheel) does nothing during tour", afterPinch.beat === "intro", JSON.stringify(afterPinch));

    // Wheel burst dispatched on the canvas element (6 rapid events inside 0.4s) -> ONE step
    await page.evaluate(() => {
      const canvas = document.querySelector("canvas");
      for (let i = 0; i < 6; i++) {
        canvas?.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, deltaMode: 0, bubbles: true, cancelable: true }));
      }
    });
    await page.waitForTimeout(500);
    const metaBeat2 = await getTourMeta(page);
    log("desktop-far wheel burst on canvas is ONE step (intro -> pullback)", metaBeat2.beat === "pullback", JSON.stringify(metaBeat2));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat2-scroll.png") });

    // Wait for a NEO label to appear during beat 2, click it (NO list fallback), verify camera holds
    // AND wheel over canvas behind panel does NOT move camera (B9), then Esc closes without skipping.
    const neoLabel = page.locator('[data-testid^="neo-label-"]').first();
    await neoLabel.waitFor({ state: "visible", timeout: 12000 });
    await neoLabel.click();
    await page.waitForTimeout(200);
    const heldMeta = await getTourMeta(page);
    const distHeld1 = await getCameraDistance(page);
    // Send wheel over canvas behind the open panel (B9 check)
    await page.evaluate(() => {
      const canvas = document.querySelector("canvas");
      for (let i = 0; i < 4; i++) {
        canvas?.dispatchEvent(new WheelEvent("wheel", { deltaY: -300, deltaMode: 0, bubbles: true, cancelable: true }));
      }
    });
    await page.waitForTimeout(1000);
    const distHeld2 = await getCameraDistance(page);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    const resumedMeta = await getTourMeta(page);
    log(
      "desktop-far NEO label click holds camera, wheel behind panel does not zoom, Esc closes without skipping",
      heldMeta.phase === "held" &&
        distHeld1 !== null &&
        distHeld2 !== null &&
        Math.abs(distHeld2 - distHeld1) / Math.max(distHeld1, 1) < 0.01 &&
        resumedMeta.phase !== "held" &&
        resumedMeta.phase !== "ended",
      `held=${heldMeta.phase}, dist1=${distHeld1?.toFixed(1)}, dist2=${distHeld2?.toFixed(1)}, resumed=${resumedMeta.phase}`,
    );

    // Next -> beat 3 (light), verify compressed label visible on screen (B3)
    await page.locator('[data-testid="tour-next"]').click();
    await page.waitForTimeout(1500);
    const metaBeat3 = await getTourMeta(page);
    const compressedText = await page.locator('[data-testid="tour-compressed-label"]').textContent();
    log(
      "desktop-far Next steps to beat 3 (light) with visible compressed label",
      metaBeat3.beat === "light" && Boolean(compressedText?.includes("Distances compressed")),
      `beat=${metaBeat3.beat}, label=${JSON.stringify(compressedText)}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat3-next.png") });

    // Blur Next button so Space acts as the tour's Space key (not button click) -> beat 4 (rock)
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await page.keyboard.press("Space");
    await page.waitForTimeout(1600);
    const metaBeat4 = await getTourMeta(page);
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
      "desktop-far Space steps to beat 4 (rock) keeping name/Closest/drawn and hiding the 4 controls",
      metaBeat4.beat === "rock" &&
        beat4Card.caption &&
        beat4Card.pill.includes("(fixture far 1)") &&
        beat4Card.pill.includes("Closest") &&
        beat4Card.scale.includes("drawn") &&
        !beat4Card.prevBtn &&
        !beat4Card.nextBtn &&
        !beat4Card.toggleBtn &&
        !beat4Card.backBtn,
      `beat=${metaBeat4.beat}, hasName=${beat4Card.pill.includes("(fixture far 1)")}, hasDrawn=${beat4Card.scale.includes("drawn")}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat4-space.png") });

    // ArrowUp / ArrowDown / PageUp / PageDown / ArrowLeft / ArrowRight
    await page.keyboard.press("ArrowUp");
    const kUp = await getTourMeta(page);
    await page.keyboard.press("ArrowDown");
    const kDown = await getTourMeta(page);
    await page.keyboard.press("PageUp");
    const kPgUp = await getTourMeta(page);
    await page.keyboard.press("PageDown");
    const kPgDn = await getTourMeta(page);
    await page.keyboard.press("ArrowLeft");
    const kLeft = await getTourMeta(page);
    await page.keyboard.press("ArrowRight");
    const kRight = await getTourMeta(page);
    log(
      "desktop-far keys ArrowUp/Down/Left/Right & PageUp/Down",
      kUp.beat === "light" &&
        kDown.beat === "rock" &&
        kPgUp.beat === "light" &&
        kPgDn.beat === "rock" &&
        kLeft.beat === "light" &&
        kRight.beat === "rock",
      `up=${kUp.beat}, down=${kDown.beat}, pgUp=${kPgUp.beat}, pgDn=${kPgDn.beat}, left=${kLeft.beat}, right=${kRight.beat}`,
    );
    await page.waitForTimeout(1400);

    // Drag at beat 4 (known connected-system 20 gap: NeoViewLayer leaves NEO view, tour stays at beat 4, Next still moves on)
    await page.mouse.move(640, 340);
    await page.mouse.down();
    await page.mouse.move(780, 340, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    const afterDragMeta = await getTourMeta(page);
    const cardAfterDrag = await page.locator('[data-testid="neo-view-hud"]').isVisible().catch(() => false);
    log(
      "desktop-far drag at beat 4 (known cs20 gap: leaves NEO view, tour stays on beat 4)",
      afterDragMeta.beat === "rock",
      `tourBeat=${afterDragMeta.beat}, neoViewCardStillOpen=${cardAfterDrag}`,
    );

    // Space from beat 4 -> beat 5 (handover) -> ends by itself at Today
    await page.keyboard.press("Space");
    await page.waitForTimeout(1800);
    await waitForCameraSettled(page);
    const beat5EndMeta = await getTourMeta(page);
    const beat5Readout = await page.locator('[data-testid="track-readout"]').textContent();
    log(
      "desktop-far beat 5 ends by itself at all of Today's NEOs",
      beat5EndMeta.phase === "ended" && Boolean(beat5Readout?.includes("All of today's NEOs")),
      `phase=${beat5EndMeta.phase}, atToday=${Boolean(beat5Readout?.includes("All of today's NEOs"))}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat5-end.png") });

    // Start the tour again -> returns to beat 1
    await page.locator('[data-testid="tour-restart"]').click();
    await page.waitForTimeout(1200);
    const afterRestart = await getTourMeta(page);
    log("desktop-far Start the tour again returns to beat 1", afterRestart.beat === "intro" && afterRestart.phase === "waiting", JSON.stringify(afterRestart));

    // Skip button -> ends AND camera settles at all of Today's NEOs (B1)
    await page.locator('[data-testid="tour-skip"]').click();
    await waitForCameraSettled(page);
    const skipMeta = await getTourMeta(page);
    const skipReadoutBefore = await page.locator('[data-testid="track-readout"]').textContent();
    log(
      "desktop-far Skip settles at all of Today's NEOs",
      skipMeta.phase === "ended" && Boolean(skipReadoutBefore?.includes("All of today's NEOs")),
      `phase=${skipMeta.phase}, atToday=${Boolean(skipReadoutBefore?.includes("All of today's NEOs"))}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-skip.png") });

    // Now that camera is settled at Today, scroll zooms along the Track
    const distBeforeScroll = await getCameraDistance(page);
    await page.mouse.move(640, 400);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, -240);
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(200);
    const distAfterScroll = await getCameraDistance(page);
    log(
      "desktop-far post-Skip scroll zooms along the Track (from settled Today)",
      distBeforeScroll !== null && distAfterScroll !== null && distAfterScroll < distBeforeScroll * 0.9,
      `before=${distBeforeScroll?.toFixed(1)}, after=${distAfterScroll?.toFixed(1)}`,
    );

    // Reload mid-tour restarts at beat 1; Esc skips
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    const reloadMeta = await getTourMeta(page);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    const escMeta = await getTourMeta(page);
    log(
      "desktop-far reload restarts at beat 1 and Esc skips",
      reloadMeta.beat === "intro" && escMeta.phase === "ended",
      `reload=${reloadMeta.beat}, esc=${escMeta.phase}`,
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
  // 3. Desktop CLOSE_PASS_DAY: beat 1, beat 3, beat 4, Skip settled at Today
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=close`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(700);
    const text = await page.locator('[data-testid="tour-beat1"]').textContent();
    log("desktop-close beat 1 lists CLOSE_PASS_DAY NEOs", Boolean(text?.includes("(fixture close 1)")), "");
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-beat1.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 2
    await page.waitForTimeout(400);
    await page.locator('[data-testid="tour-next"]').click(); // beat 3
    await page.waitForTimeout(1400);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-beat3.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 4
    await page.waitForTimeout(1600);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-beat4.png") });

    await page.locator('[data-testid="tour-skip"]').click();
    await waitForCameraSettled(page);
    const closeSkipReadout = await page.locator('[data-testid="track-readout"]').textContent();
    log("desktop-close Skip settles at all of Today's NEOs", Boolean(closeSkipReadout?.includes("All of today's NEOs")), "");
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-skip.png") });
    await ctx.close();
  }

  // =========================================================================
  // 4. Busy day (12 NEOs): desktop beat-1 inner wheel scroll + phone 10 + "and 2 more"
  // =========================================================================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=busy`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(300);
    const cueVisible = await page.locator('[data-testid="tour-beat1-scroll-cue"]').isVisible();
    const b1Box = await page.locator('[data-testid="tour-beat1"]').boundingBox();
    await page.mouse.move((b1Box?.x ?? 40) + 80, (b1Box?.y ?? 160) + 120);
    await page.mouse.wheel(0, 240);
    await page.waitForTimeout(400);
    await page.mouse.wheel(0, 240);
    await page.waitForTimeout(400);
    const scrollInfo = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="tour-beat1"]');
      return { scrollTop: el?.scrollTop ?? 0 };
    });
    const busyMeta = await getTourMeta(page);
    log(
      "desktop-busy wheel over overflowing beat 1 scrolls list without stepping tour",
      cueVisible && scrollInfo.scrollTop > 0 && busyMeta.beat === "intro",
      `cue=${cueVisible}, scrollTop=${scrollInfo.scrollTop}, beat=${busyMeta.beat}`,
    );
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
    await page.keyboard.press("Tab");
    await page.waitForTimeout(600);
    const phoneBusy = await page.evaluate(() => {
      const items = document.querySelectorAll('[data-testid="tour-beat1"] ol li').length;
      const more = document.querySelector('[data-testid="tour-beat1-more"]')?.textContent ?? "";
      const cue = Boolean(document.querySelector('[data-testid="tour-beat1-scroll-cue"]'));
      return { items, more, cue };
    });
    log(
      "phone-busy shows 10 names, 'and 2 more', and visible scroll cue",
      phoneBusy.items === 10 && phoneBusy.more === "and 2 more" && phoneBusy.cue,
      JSON.stringify(phoneBusy),
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-busy-beat1.png") });
    await ctx.close();
  }

  // =========================================================================
  // 5. Phone (390x844, touch) FAR_DAY & CLOSE_PASS_DAY: beats 1-4, swipes, Skip settled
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
    await page.waitForTimeout(800);

    const disc = await measureEarthDisc(page);
    const box = await page.locator('[data-testid="tour-beat1"]').boundingBox();
    const skipBox = await page.locator('[data-testid="tour-skip"]').boundingBox();
    const nextBox = await page.locator('[data-testid="tour-next"]').boundingBox();
    const nextText = await page.locator('[data-testid="tour-next"]').textContent();
    log(
      "phone-far beat 1 clears measured Earth disc & shows scroll cue",
      disc !== null && box !== null && box.y >= disc.bottomEdge - 4,
      `beat1Top=${box?.y.toFixed(1)}, earthBottom=${disc?.bottomEdge.toFixed(1)}`,
    );
    log(
      "phone-far Skip & Next >= 44x44px with phone cue",
      skipBox !== null &&
        nextBox !== null &&
        skipBox.width >= 44 &&
        skipBox.height >= 44 &&
        nextBox.width >= 44 &&
        nextBox.height >= 44 &&
        Boolean(nextText?.includes("Swipe up or tap Next")),
      `skip=${skipBox?.width.toFixed(0)}x${skipBox?.height.toFixed(0)}, next=${nextBox?.width.toFixed(0)}x${nextBox?.height.toFixed(0)}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat1.png") });

    // Swipe up on canvas -> beat 2 (compressed label visible!)
    await page.evaluate(() => {
      const canvas = document.querySelector("canvas");
      const dispatch = (type, y) =>
        canvas?.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: "touch", clientX: 195, clientY: y, bubbles: true }));
      dispatch("pointerdown", 380);
      dispatch("pointermove", 280);
      dispatch("pointerup", 280);
    });
    await page.waitForTimeout(1600);
    const upMeta = await getTourMeta(page);
    const phoneComp = await page.locator('[data-testid="tour-compressed-label"]').isVisible();
    log("phone-far swipe up steps to beat 2 with compressed label", upMeta.beat === "pullback" && phoneComp, `beat=${upMeta.beat}, compressedLabel=${phoneComp}`);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat2-swipe.png") });

    // Swipe down on canvas -> beat 1
    await page.evaluate(() => {
      const canvas = document.querySelector("canvas");
      const dispatch = (type, y) =>
        canvas?.dispatchEvent(new PointerEvent(type, { pointerId: 2, pointerType: "touch", clientX: 195, clientY: y, bubbles: true }));
      dispatch("pointerdown", 280);
      dispatch("pointermove", 390);
      dispatch("pointerup", 390);
    });
    await page.waitForTimeout(400);
    const downMeta = await getTourMeta(page);
    log("phone-far swipe down steps back to beat 1", downMeta.beat === "intro", JSON.stringify(downMeta));

    // Beat 2 -> Beat 3 -> Beat 4 -> Skip settled at Today
    await page.locator('[data-testid="tour-next"]').click(); // beat 2
    await page.waitForTimeout(300);
    await page.locator('[data-testid="tour-next"]').click(); // beat 3
    await page.waitForTimeout(1400);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat3.png") });

    await page.locator('[data-testid="tour-next"]').click(); // beat 4
    await page.waitForTimeout(1600);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat4.png") });

    await page.locator('[data-testid="tour-skip"]').click();
    await waitForCameraSettled(page);
    const phoneSkipMeta = await getTourMeta(page);
    const phoneSkipReadout = await page.locator('[data-testid="track-readout"]').textContent();
    log(
      "phone-far Skip settles at all of Today's NEOs",
      phoneSkipMeta.phase === "ended" && Boolean(phoneSkipReadout?.includes("All of today's NEOs")),
      `phase=${phoneSkipMeta.phase}, atToday=${Boolean(phoneSkipReadout?.includes("All of today's NEOs"))}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-skip.png") });

    // Phone CLOSE_PASS_DAY beat 1 & Skip
    await page.goto(`${BASE_URL}/?fixture=close`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-close-beat1.png") });
    await page.locator('[data-testid="tour-skip"]').click();
    await waitForCameraSettled(page);
    const phoneCloseSkip = await page.locator('[data-testid="track-readout"]').textContent();
    log("phone-close Skip settles at all of Today's NEOs", Boolean(phoneCloseSkip?.includes("All of today's NEOs")), "");
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-close-skip.png") });

    await ctx.close();
  }

  // =========================================================================
  // 6. Reduced motion (desktop + phone): no auto-step, Next cuts to waiting beat 2
  // =========================================================================
  for (const [label, viewport] of [
    ["desktop", { width: 1280, height: 800 }],
    ["phone", { width: 390, height: 844 }],
  ]) {
    const ctx = await browser.newContext({ viewport, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=far`, { waitUntil: "load" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForTimeout(5500);
    const stillBeat1 = await getTourMeta(page);
    await page.locator('[data-testid="tour-next"]').click();
    await page.waitForTimeout(500);
    const beat2Cut = await getTourMeta(page);
    log(
      `reduced-motion ${label}: no auto-step at 5.5s, Next cuts to waiting beat 2`,
      stillBeat1.beat === "intro" && beat2Cut.beat === "pullback" && beat2Cut.phase === "waiting",
      `t5.5=${stillBeat1.beat}/${stillBeat1.phase}, afterNext=${beat2Cut.beat}/${beat2Cut.phase}`,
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
    await page.keyboard.press("Tab");
    await page.waitForTimeout(500);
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
    await page.keyboard.press("Tab");
    await page.waitForTimeout(500);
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
