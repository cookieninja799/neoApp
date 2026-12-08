/**
 * Runtime check for guided-tour ticket 01 at commit 1a68833.
 * Captures screenshots into `./shots/` (inside the repo) and prints structured
 * PASS/FAIL lines for every interaction check.
 *
 * Usage: node docs/plans/guided-tour/runtime-checks/2026-12-07-ticket-01/check.mjs [baseUrl]
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("/home/cookieninja/.npm/_npx/13ab0715f9f30c2e/node_modules/playwright");

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHOTS_DIR = path.join(HERE, "shots");
const BASE_URL = process.argv[2] ?? "http://localhost:3041";
const ONLY = process.argv.find((a) => a.startsWith("--only="))?.slice(7) ?? null;
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const results = [];
function log(name, pass, detail = "") {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function waitForHydratedScene(page) {
  await page.waitForSelector("canvas", { timeout: 20000 });
  await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });
  await page.waitForTimeout(800);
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
  // 1. Desktop (1280x800) FAR_DAY: beat 1, a11y, Tab order, wheel burst, beat 2 hold/resume,
  //    Next -> beat 3, ArrowDown -> beat 4, keys, reload, Esc skip + Track scroll
  if (!ONLY || ONLY === "1") {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=far`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 20000 });

    const meta1 = await getTourMeta(page);
    log("desktop-far opens on beat 1 waiting", meta1.beat === "intro" && meta1.phase === "waiting", JSON.stringify(meta1));

    // Tab order right away (also cancels auto-step so Beat 1 stays put for measurements & shot)
    const tabSequence = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const el = document.activeElement;
        return el?.getAttribute("data-testid") || el?.textContent?.trim().slice(0, 30) || el?.tagName;
      });
      tabSequence.push(focused);
    }
    const metaAfterTab = await getTourMeta(page);
    log(
      "desktop-far Tab order & Tab never steps",
      tabSequence[1] === "tour-skip" && tabSequence[2] === "tour-next" && tabSequence[3] === "More about NEOs" && metaAfterTab.beat === "intro",
      `tabs=${JSON.stringify(tabSequence)}, beat=${metaAfterTab.beat}`,
    );

    const box = await page.locator('[data-testid="tour-beat1"]').boundingBox();
    const skipBox = await page.locator('[data-testid="tour-skip"]').boundingBox();
    const nextBox = await page.locator('[data-testid="tour-next"]').boundingBox();
    log(
      "desktop-far beat 1 clears Earth disc (right <= 300px)",
      box !== null && box.x + box.width <= 300,
      `x=${box?.x.toFixed(0)}, w=${box?.width.toFixed(0)}, right=${box ? (box.x + box.width).toFixed(0) : "null"}, h=${box?.height.toFixed(0)}`,
    );
    log(
      "desktop-far Skip & Next tap areas >= 44px",
      skipBox !== null && nextBox !== null && skipBox.height >= 44 && nextBox.height >= 44,
      `skip=${skipBox?.width.toFixed(0)}x${skipBox?.height.toFixed(0)}, next=${nextBox?.width.toFixed(0)}x${nextBox?.height.toFixed(0)}`,
    );

    const a11y = await page.evaluate(() => {
      const live = document.querySelector('[data-testid="tour-live-region"]')?.textContent ?? "";
      const list = document.querySelector('[data-testid="tour-beat1"] ol');
      const items = list ? list.querySelectorAll("li").length : 0;
      const buttonsInList = list ? list.querySelectorAll("button").length : -1;
      return { live, items, buttonsInList };
    });
    log(
      "desktop-far beat 1 a11y (live region + real <ol> list, no buttons)",
      a11y.live.includes("What are NEOs?") && a11y.items === 4 && a11y.buttonsInList === 0,
      `items=${a11y.items}, buttons=${a11y.buttonsInList}`,
    );

    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat1.png") });

    // Wheel burst (8 rapid wheel events inside 0.4s debounce) -> ONE step only
    await page.evaluate(() => {
      for (let i = 0; i < 8; i++) {
        window.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, deltaMode: 0, bubbles: true, cancelable: true }));
      }
    });
    await page.waitForTimeout(600);
    const metaAfterBurst = await getTourMeta(page);
    log("desktop-far wheel burst is ONE step (intro -> pullback)", metaAfterBurst.beat === "pullback", JSON.stringify(metaAfterBurst));
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat2-scroll.png") });

    // Click NEO label (or open panel from list) during beat 2 -> holds & Esc closes panel without skipping
    await page.waitForTimeout(1500);
    const neoLabel = page.locator('[data-testid^="neo-label-"]').first();
    const viaLabel = await neoLabel.isVisible().catch(() => false);
    if (viaLabel) {
      await neoLabel.click();
    } else {
      await page.getByRole("button", { name: "Today's NEOs list" }).click();
      await page.locator('[data-testid^="list-open-panel-"]').first().click();
    }
    await page.waitForTimeout(200);
    const heldMeta = await getTourMeta(page);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    const resumedMeta = await getTourMeta(page);
    log(
      "desktop-far NEO panel during beat 2 holds & Esc closes panel without skipping",
      heldMeta.phase === "held" && resumedMeta.phase !== "held" && resumedMeta.phase !== "ended",
      `held=${heldMeta.phase}, resumed=${resumedMeta.phase}, viaLabel=${viaLabel}`,
    );

    // Next -> beat 3 (light)
    await page.locator('[data-testid="tour-next"]').click();
    await page.waitForTimeout(600);
    const metaBeat3 = await getTourMeta(page);
    log("desktop-far Next steps to beat 3 (light)", metaBeat3.beat === "light", JSON.stringify(metaBeat3));
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat3-next.png") });

    // ArrowDown -> beat 4 (rock), caption-only card
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(1200);
    const metaBeat4 = await getTourMeta(page);
    const beat4Card = await page.evaluate(() => ({
      caption: Boolean(document.querySelector('[data-testid="neo-view-caption"]')),
      prevBtn: Boolean(document.querySelector('[data-testid="neo-view-prev"]')),
      nextBtn: Boolean(document.querySelector('[data-testid="neo-view-next"]')),
      toggleBtn: Boolean(document.querySelector('[data-testid="neo-view-toggle"]')),
      backBtn: Boolean(document.querySelector('[data-testid="neo-view-back"]')),
    }));
    log(
      "desktop-far ArrowDown steps to beat 4 (rock) with caption-only card",
      metaBeat4.beat === "rock" && beat4Card.caption && !beat4Card.prevBtn && !beat4Card.nextBtn && !beat4Card.toggleBtn && !beat4Card.backBtn,
      `beat=${metaBeat4.beat}, card=${JSON.stringify(beat4Card)}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-beat4-key.png") });

    // ArrowUp / PageDown / PageUp / ArrowRight / ArrowLeft
    await page.keyboard.press("ArrowUp");
    const afterUp = await getTourMeta(page);
    await page.keyboard.press("PageDown");
    const afterPgDn = await getTourMeta(page);
    await page.keyboard.press("PageUp");
    const afterPgUp = await getTourMeta(page);
    await page.keyboard.press("ArrowRight");
    const afterRight = await getTourMeta(page);
    await page.keyboard.press("ArrowLeft");
    const afterLeft = await getTourMeta(page);
    log(
      "desktop-far keys ArrowUp/PageDown/PageUp/ArrowRight/ArrowLeft",
      afterUp.beat === "light" && afterPgDn.beat === "rock" && afterPgUp.beat === "light" && afterRight.beat === "rock" && afterLeft.beat === "light",
      `up=${afterUp.beat}, pgDn=${afterPgDn.beat}, pgUp=${afterPgUp.beat}, right=${afterRight.beat}, left=${afterLeft.beat}`,
    );

    // Reload mid-tour restarts at beat 1
    await page.reload({ waitUntil: "load" });
    await waitForHydratedScene(page);
    const metaReload = await getTourMeta(page);
    log("desktop-far reload mid-tour restarts at beat 1", metaReload.beat === "intro" && metaReload.phase === "waiting", JSON.stringify(metaReload));

    // Esc skips -> ended, readout & Restart visible, scroll zooms Track
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1000);
    const metaEsc = await getTourMeta(page);
    const readoutVisible = await page.locator('[data-testid="track-readout"]').isVisible();
    const restartVisible = await page.locator('[data-testid="tour-restart"]').isVisible();
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-skip.png") });

    const distBefore = await page.locator('[data-testid="track-readout"]').textContent();
    await page.mouse.move(640, 400);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, -200);
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(200);
    const distAfter = await page.locator('[data-testid="track-readout"]').textContent();
    log(
      "desktop-far Esc skips to ended, readout & Restart visible, scroll zooms Track",
      metaEsc.phase === "ended" && readoutVisible && restartVisible && distBefore !== distAfter,
      `phase=${metaEsc.phase}, readout=${readoutVisible}, restart=${restartVisible}, scrollChanged=${distBefore !== distAfter}`,
    );
    await ctx.close();
  }

  // 2. Desktop auto-step at ~5s with no input + cancelled by click at 2s
  if (!ONLY || ONLY === "2") {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=far`, { waitUntil: "load" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForTimeout(5500);
    const metaAuto = await getTourMeta(page);
    log("desktop-far auto-step fires at ~5s with no input", metaAuto.beat === "pullback", JSON.stringify(metaAuto));
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-far-autostep.png") });

    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("canvas", { timeout: 20000 });
    await page.waitForTimeout(2000);
    await page.mouse.click(640, 400);
    await page.waitForTimeout(4000);
    const metaNoAuto = await getTourMeta(page);
    log("desktop-far click at 2s cancels auto-step", metaNoAuto.beat === "intro", JSON.stringify(metaNoAuto));
    await ctx.close();
  }

  // 3. Desktop CLOSE_PASS_DAY beat 1
  if (!ONLY || ONLY === "3") {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=close`, { waitUntil: "load" });
    await waitForHydratedScene(page);
    await page.keyboard.press("Tab");
    const text = await page.locator('[data-testid="tour-beat1"]').textContent();
    log("desktop-close beat 1 lists CLOSE_PASS_DAY NEOs", Boolean(text?.includes("(fixture close 1)")), "");
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-desktop-close-beat1.png") });
    await ctx.close();
  }

  // 4. Phone (390x844, touch) FAR_DAY: beat 1 under Earth, 44px tap areas, swipes, Skip
  if (!ONLY || ONLY === "4") {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=far`, { waitUntil: "load" });
    await waitForHydratedScene(page);
    await page.keyboard.press("Tab"); // hold beat 1 for measurement & screenshot
    await page.waitForTimeout(300);

    const box = await page.locator('[data-testid="tour-beat1"]').boundingBox();
    const skipBox = await page.locator('[data-testid="tour-skip"]').boundingBox();
    const nextBox = await page.locator('[data-testid="tour-next"]').boundingBox();
    const nextText = await page.locator('[data-testid="tour-next"]').textContent();
    log(
      "phone-far beat 1 sits under Earth disc (y >= 575px)",
      box !== null && box.y >= 575,
      `y=${box?.y.toFixed(0)}, h=${box?.height.toFixed(0)}, bottom=${box ? (box.y + box.height).toFixed(0) : "null"}`,
    );
    log(
      "phone-far Skip & Next >= 44px with phone cue",
      skipBox !== null && nextBox !== null && skipBox.height >= 44 && nextBox.height >= 44 && Boolean(nextText?.includes("Swipe up or tap Next")),
      `skip=${skipBox?.width.toFixed(0)}x${skipBox?.height.toFixed(0)}, next=${nextBox?.width.toFixed(0)}x${nextBox?.height.toFixed(0)}`,
    );
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat1.png") });

    // Swipe up (intro -> pullback) and swipe down (pullback -> intro)
    await page.evaluate(() => {
      const dispatch = (type, y) =>
        window.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: "touch", clientX: 195, clientY: y, bubbles: true }));
      dispatch("pointerdown", 400);
      dispatch("pointermove", 320);
      dispatch("pointerup", 320);
    });
    await page.waitForTimeout(600);
    const upMeta = await getTourMeta(page);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-beat2-swipe.png") });

    await page.evaluate(() => {
      const dispatch = (type, y) =>
        window.dispatchEvent(new PointerEvent(type, { pointerId: 2, pointerType: "touch", clientX: 195, clientY: y, bubbles: true }));
      dispatch("pointerdown", 320);
      dispatch("pointermove", 420);
      dispatch("pointerup", 420);
    });
    await page.waitForTimeout(300);
    const downMeta = await getTourMeta(page);
    log(
      "phone-far swipe up steps forward & swipe down steps back",
      upMeta.beat === "pullback" && downMeta.beat === "intro",
      `up=${upMeta.beat}, down=${downMeta.beat}`,
    );

    await page.locator('[data-testid="tour-skip"]').click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-phone-far-skip.png") });
    await ctx.close();
  }

  // 5. Reduced motion (desktop + phone): no auto-step, Next cuts to waiting beat 2
  if (!ONLY || ONLY === "5") for (const [label, viewport] of [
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
    await page.waitForTimeout(300);
    const beat2Cut = await getTourMeta(page);
    log(
      `reduced-motion ${label}: no auto-step at 5.5s, Next cuts to waiting beat 2`,
      stillBeat1.beat === "intro" && beat2Cut.beat === "pullback" && beat2Cut.phase === "waiting",
      `t5.5=${stillBeat1.beat}/${stillBeat1.phase}, afterNext=${beat2Cut.beat}/${beat2Cut.phase}`,
    );
    if (label === "desktop") {
      await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-reduced-motion-desktop.png") });
    }
    await ctx.close();
  }

  // 6. No WebGL fallback
  if (!ONLY || ONLY === "6") {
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

  // 7. Zero-NEO day & Stored day
  if (!ONLY || ONLY === "7") {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/?fixture=empty`, { waitUntil: "load" });
    await waitForHydratedScene(page);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(300);
    const emptyText = await page.locator('[data-testid="tour-beat1"]').textContent();
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-empty-day-beat1.png") });
    await page.locator('[data-testid="tour-next"]').click(); // beat 2
    await page.locator('[data-testid="tour-next"]').click(); // beat 3
    await page.locator('[data-testid="tour-next"]').click(); // beat 5 (skips beat 4)
    const afterBeat3 = await getTourMeta(page);
    log(
      "zero-NEO day: empty wording in beat 1, skips beat 4",
      Boolean(emptyText?.includes("No NEOs have a Close approach")) && afterBeat3.beat !== "rock",
      `afterBeat3=${JSON.stringify(afterBeat3)}`,
    );

    await page.goto(`${BASE_URL}/?fixture=stored`, { waitUntil: "load" });
    await waitForHydratedScene(page);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(300);
    const storedNotice = await page.locator('[data-testid="stored-day-notice"]').isVisible();
    log("stored day: title card shows stored-day notice during beat 1", storedNotice, "");
    await page.screenshot({ path: path.join(SHOTS_DIR, "gt01-stored-day-beat1.png") });
    await ctx.close();
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed`);
if (failed.length > 0) {
  process.exit(1);
}
