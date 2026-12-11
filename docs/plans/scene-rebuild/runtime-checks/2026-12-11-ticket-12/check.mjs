/**
 * Runtime check for scene-rebuild ticket 12 (phone Scene and reduced-motion Scene), by builder
 * sr12, 2026-12-11, on the Mac mini.
 *
 * Usage (dev server: `npx next dev --webpack -p 3043`):
 *   node check.mjs --base=http://localhost:3043             every section; output.txt and shots/
 *   node check.mjs --only=phone,live --label=rerun-x         some sections; output-rerun-x.txt
 *
 * Sections:
 * - `desktop`: 1280x800 at device scale 2. Frame loop, pixel ratio (cap 2), every NEO drawn,
 *   Earth and the Moon move on their own.
 * - `phone`: 390x844 touch at device scale 3. Pixel ratio (cap 1.5), every NEO drawn, and every
 *   NEO tapped on the canvas where it is drawn opens its own panel, in compressed and in true
 *   distances, none left out.
 * - `reduced`: 1280x800 with `prefers-reduced-motion: reduce`. Frame loop "demand"; over 3 s idle
 *   the renderer draws no frame, Earth's spin, the Moon's place and the camera are unchanged and
 *   two screenshots are byte-identical; a drag draws frames and turns the camera but not Earth;
 *   the track slider draws a frame and moves the camera.
 * - `phoneReduced`: the phone with reduced motion: cap 1.5 and "demand" together.
 * - `live`: 1280x800, reduced motion toggled live with `page.emulateMedia({ reducedMotion })`:
 *   off -> on stops the frames and Earth; on -> off starts them again.
 * - `tour`: reduced motion with the opening tour running (not skipped), desktop and phone: the
 *   tour does not step by itself, nothing is drawn while idle, and Next steps it without travel.
 *
 * It reads from outside the code it checks: `window.__scene` (dev only: R3F's `get` and the
 * controls), `window.__tour` (dev only), the renderer's own frame counter
 * (`gl.info.render.frame`, counted by three.js on every `render` call), and screenshots.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
function loadPlaywright() {
  if (process.env.PLAYWRIGHT_PATH) return require(process.env.PLAYWRIGHT_PATH);
  try {
    return require("playwright");
  } catch {
    const npxRoot = path.join(os.homedir(), ".npm", "_npx");
    for (const entry of fs.existsSync(npxRoot) ? fs.readdirSync(npxRoot) : []) {
      const candidate = path.join(npxRoot, entry, "node_modules", "playwright");
      if (fs.existsSync(candidate)) return require(candidate);
    }
    throw new Error("Playwright not found. Set PLAYWRIGHT_PATH.");
  }
}
const { chromium } = loadPlaywright();

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.join("=") || "1"];
  }),
);
const BASE = args.base ?? "http://localhost:3043";
const LABEL = args.label ?? "main";
const FIXTURE = args.fixture ?? "far";
const ONLY = args.only ? new Set(args.only.split(",")) : null;
const SHOTS = LABEL === "main" ? path.join(HERE, "shots") : path.join(HERE, `shots-${LABEL}`);
const OUTPUT = path.join(HERE, LABEL === "main" ? "output.txt" : `output-${LABEL}.txt`);
fs.mkdirSync(SHOTS, { recursive: true });

const lines = [];
let passCount = 0;
let failCount = 0;
function out(line) {
  lines.push(line);
  console.log(line);
}
function check(section, name, pass, detail = "") {
  if (pass) passCount += 1;
  else failCount += 1;
  out(`${pass ? "PASS" : "FAIL"} [${section}] ${name}${detail ? ` | ${detail}` : ""}`);
  return pass;
}
function info(section, text) {
  out(`INFO [${section}] ${text}`);
}
const r = (x, d = 4) => (typeof x === "number" ? Number(x.toFixed(d)) : x);

const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 },
};
const IDLE_MS = 3000;

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const pageErrors = [];

async function openPage({ size, reduced = false, skipTour = true }) {
  const ctx = await browser.newContext({ ...SIZES[size], reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(`${size}${reduced ? "/reduced" : ""}: ${String(e).slice(0, 200)}`));
  await page.goto(`${BASE}/?fixture=${FIXTURE}`, { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.waitForFunction(
    () => Boolean(window.__tour && window.__scene && window.__tour.getScene().track),
    null,
    { timeout: 90_000 },
  );
  await page.waitForFunction(
    (id) => Boolean(document.querySelector(`[data-testid="neo-label-${id}"]`)),
    `fx-${FIXTURE}-1`,
    { timeout: 60_000 },
  );
  // Leave the guided tour, so the Scene is in free exploration and the tour's HUD is out of the way.
  const skip = page.getByRole("button", { name: /^skip/i }).first();
  if (skipTour && (await skip.isVisible().catch(() => false))) await skip.click();
  await page.waitForTimeout(1500);
  return { ctx, page };
}

/** What the renderer and the Scene are doing now. */
function readState(page) {
  return page.evaluate(() => {
    const g = window.__scene.get();
    const earth = g.scene.getObjectByName("earth");
    const moon = g.scene.getObjectByName("moon");
    const moonPos = moon ? moon.getWorldPosition(g.camera.position.clone()) : null;
    const neosGroup = g.scene.getObjectByName("neos-group");
    return {
      frameloop: g.frameloop,
      frame: g.gl.info.render.frame,
      pixelRatio: g.gl.getPixelRatio(),
      dpr: g.viewport.dpr,
      deviceScale: window.devicePixelRatio,
      earthRotY: earth ? earth.rotation.y : null,
      moon: moonPos ? [moonPos.x, moonPos.y, moonPos.z] : null,
      camera: [g.camera.position.x, g.camera.position.y, g.camera.position.z],
      neoObjects: neosGroup ? neosGroup.children.filter((c) => c.name.startsWith("neo-")).length : 0,
      dayCount: Number(document.querySelector('[data-testid="overlay-count"]')?.textContent?.match(/\d+/)?.[0] ?? NaN),
    };
  });
}

async function canvasShot(page, name) {
  const buffer = await page.locator("canvas").first().screenshot();
  fs.writeFileSync(path.join(SHOTS, `${name}.png`), buffer);
  return buffer;
}

/** Until the camera has not moved for 600 ms (or 30 s pass). */
async function waitCameraSettled(page) {
  let last = (await readState(page)).camera;
  for (let i = 0; i < 100; i += 1) {
    await page.waitForTimeout(300);
    const now = (await readState(page)).camera;
    if (dist(now, last) < 1e-6) {
      await page.waitForTimeout(300);
      if (dist((await readState(page)).camera, now) < 1e-6) return;
    }
    last = now;
  }
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

async function sectionDesktop() {
  const S = "desktop";
  const { ctx, page } = await openPage({ size: "desktop" });
  const a = await readState(page);
  info(S, `state ${JSON.stringify({ ...a, camera: a.camera.map((x) => r(x)) })}`);
  check(S, 'frame loop is "always"', a.frameloop === "always", a.frameloop);
  check(S, "pixel ratio capped at 2 on a device scale of 2", a.pixelRatio === 2 && a.dpr === 2, `gl ${a.pixelRatio}, viewport.dpr ${a.dpr}`);
  check(S, "every NEO of the day is drawn", a.neoObjects > 0 && a.neoObjects === a.dayCount, `${a.neoObjects} drawn, ${a.dayCount} in the day`);
  await page.waitForTimeout(IDLE_MS);
  const b = await readState(page);
  check(S, "frames are drawn while idle", b.frame - a.frame > 10, `${b.frame - a.frame} frames in ${IDLE_MS} ms`);
  check(S, "Earth spins on its own", Math.abs(b.earthRotY - a.earthRotY) > 1e-6, `rotation.y ${r(a.earthRotY, 6)} -> ${r(b.earthRotY, 6)}`);
  check(S, "the Moon moves along its orbit on its own", dist(a.moon, b.moon) > 1e-6, `moved ${r(dist(a.moon, b.moon), 6)}`);
  await page.screenshot({ path: path.join(SHOTS, "desktop.png") });
  await ctx.close();
}

/** Every NEO's hit sprite projected to the screen, with what the page has on top at that point. */
function neoScreenPoints(page) {
  return page.evaluate(() => {
    const g = window.__scene.get();
    const group = g.scene.getObjectByName("neos-group");
    const rect = g.gl.domElement.getBoundingClientRect();
    const points = [];
    for (const child of group?.children ?? []) {
      if (!child.name.startsWith("neo-")) continue;
      const id = child.name.slice(4);
      const v = child.getWorldPosition(g.camera.position.clone()).project(g.camera);
      const x = rect.left + ((v.x + 1) / 2) * rect.width;
      const y = rect.top + ((1 - v.y) / 2) * rect.height;
      const onScreen = v.z < 1 && x >= 0 && y >= 0 && x <= rect.right && y <= rect.bottom;
      const top = onScreen ? document.elementFromPoint(x, y) : null;
      const what = !top ? "off-screen" : top.tagName === "CANVAS" ? "canvas" : (top.closest("[data-testid]")?.getAttribute("data-testid") ?? top.tagName);
      points.push({ id, x, y, onScreen, what });
    }
    return points;
  });
}

async function sectionPhone() {
  const S = "phone";
  const { ctx, page } = await openPage({ size: "phone" });
  const a = await readState(page);
  info(S, `state ${JSON.stringify({ ...a, camera: a.camera.map((x) => r(x)) })}`);
  check(S, "pixel ratio capped at 1.5 on a device scale of 3", a.pixelRatio === 1.5 && a.dpr === 1.5, `gl ${a.pixelRatio}, viewport.dpr ${a.dpr}`);
  check(S, 'frame loop is "always" (motion allowed)', a.frameloop === "always", a.frameloop);
  check(S, "every NEO of the day is drawn", a.neoObjects > 0 && a.neoObjects === a.dayCount, `${a.neoObjects} drawn, ${a.dayCount} in the day`);
  // Frame every NEO (the HUD's stop), and wait for the camera to arrive.
  await page.getByRole("button", { name: /All of today's NEOs/ }).first().click();
  await waitCameraSettled(page);
  await page.screenshot({ path: path.join(SHOTS, "phone.png") });

  await tapEveryNeo(S, page, "compressed distances", a.dayCount, "phone-panel");

  // The phone draws distances compressed, where NEOs at nearly the same distance and direction
  // share a spot. With "Distances: True" (the HUD's control, under "More" on a phone), every NEO
  // is drawn where it is: tap each again there.
  const more = page.getByRole("button", { name: /^More/ }).first();
  if (await more.isVisible().catch(() => false)) await more.click();
  await page.locator('[data-testid="distance-mode-control"] label').filter({ hasText: /^True$/ }).first().click();
  const isTrue = await page
    .waitForFunction(() => window.__tour.getScene().distanceMode === 0, null, { timeout: 15_000 })
    .then(() => true, () => false);
  check(S, "the phone can switch to true distances", isTrue);
  // Fold "More" away again (its button toggles it), so it does not cover the Scene.
  if (await more.isVisible().catch(() => false)) {
    if ((await more.getAttribute("aria-expanded")) === "true") await more.click();
  }
  await page.getByRole("button", { name: /All of today's NEOs/ }).first().click();
  await waitCameraSettled(page);
  await page.screenshot({ path: path.join(SHOTS, "phone-true-distances.png") });
  await tapEveryNeo(S, page, "true distances", a.dayCount, null);
  await ctx.close();
}

/**
 * Tap every NEO of the day on the canvas, once each, at the point where it is drawn (read again
 * before each tap), and check that each opens its own panel. No NEO is left out: one off screen,
 * or one whose tap opens another NEO, fails the check.
 */
async function tapEveryNeo(S, page, mode, dayCount, shotName) {
  const ids = (await neoScreenPoints(page)).map((p) => p.id);
  const before = await neoScreenPoints(page);
  info(S, `${mode}, tap points: ${before.map((p) => `${p.id}@${r(p.x, 1)},${r(p.y, 1)}:${p.what}`).join(" ")}`);
  const close = before.filter((p) => before.some((q) => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 12));
  info(S, `${mode}, NEOs drawn within 12 px of another: ${close.map((p) => p.id).join(", ") || "none"}`);
  const results = [];
  for (const id of ids) {
    const p = (await neoScreenPoints(page)).find((q) => q.id === id);
    if (!p?.onScreen) {
      results.push({ id, ok: false, note: "off-screen" });
      continue;
    }
    await page.touchscreen.tap(p.x, p.y);
    const ok = await page
      .waitForSelector(`[data-testid="neo-panel"][data-neo-id="${id}"]`, { timeout: 4000 })
      .then(() => true, () => false);
    const shown = await page.locator('[data-testid="neo-panel"]').getAttribute("data-neo-id").catch(() => null);
    results.push({ id, ok, note: ok ? `opened at ${r(p.x, 1)},${r(p.y, 1)}` : `top: ${p.what}, opened ${shown ?? "nothing"}` });
    if (ok && shotName && results.filter((x) => x.ok).length === 1) await page.screenshot({ path: path.join(SHOTS, `${shotName}.png`) });
    if (shown) {
      await page.locator('[data-testid="neo-panel-close"]').click();
      await page.waitForSelector('[data-testid="neo-panel"]', { state: "detached", timeout: 4000 }).catch(() => {});
    }
    // Two canvas taps within 350 ms and 24 px are a double tap (the NEO view, NeoViewLayer), which
    // swallows the second tap's click: space the taps as a visitor reading each panel would.
    await page.waitForTimeout(600);
  }
  for (const x of results) info(S, `${mode}, ${x.id}: ${x.ok ? "opened its own panel" : "DID NOT open"} (${x.note})`);
  const opened = results.filter((x) => x.ok).length;
  check(
    S,
    `${mode}: every NEO of the day opens its own panel from a canvas tap where it is drawn`,
    ids.length > 0 && ids.length === dayCount && opened === ids.length,
    `${opened}/${ids.length} (day has ${dayCount})${opened < ids.length ? `; not: ${results.filter((x) => !x.ok).map((x) => x.id).join(", ")}` : ""}`,
  );
}

/** Reduced motion with the opening tour running (not skipped): nothing travels by itself. */
async function sectionTour() {
  const S = "tour";
  for (const size of ["desktop", "phone"]) {
    const { ctx, page } = await openPage({ size, reduced: true, skipTour: false });
    const tourOf = () => page.evaluate(() => {
      const t = window.__tour.getTour();
      return { phase: t.phase, beatIndex: t.beatIndex, beat: t.beat?.id ?? null, autoStepArmed: t.autoStepArmed };
    });
    const t0 = await tourOf();
    const a = await readState(page);
    info(S, `${size}: tour ${JSON.stringify(t0)}, frame loop ${a.frameloop}`);
    check(S, `${size}: the opening tour is running`, t0.phase !== "ended" && t0.beat !== null, `${t0.phase}, beat ${t0.beatIndex} (${t0.beat})`);
    check(S, `${size}: frame loop is "demand" during the tour`, a.frameloop === "demand", a.frameloop);
    check(S, `${size}: the tour's automatic step is off`, t0.autoStepArmed === false, `autoStepArmed=${t0.autoStepArmed}`);
    // Longer than the tour's automatic step (5 s) would wait.
    await page.waitForTimeout(3000);
    await idleStill(S, page, `tour-${size}`);
    const t1 = await tourOf();
    check(S, `${size}: the tour did not step by itself over 6 s`, t1.beatIndex === t0.beatIndex && t1.phase === t0.phase, `beat ${t0.beatIndex} -> ${t1.beatIndex}, ${t0.phase} -> ${t1.phase}`);
    await page.screenshot({ path: path.join(SHOTS, `tour-${size}.png`) });

    // Next: the visitor steps the tour; the camera goes to the next beat's place without travel.
    const beforeNext = await readState(page);
    await page.getByRole("button", { name: /^Next$/ }).first().click();
    await page.waitForTimeout(500);
    const t2 = await tourOf();
    const afterNext = await readState(page);
    check(S, `${size}: Next steps the tour`, t2.beatIndex === t0.beatIndex + 1, `beat ${t0.beatIndex} -> ${t2.beatIndex} (${t2.beat})`);
    check(S, `${size}: Next draws a frame`, afterNext.frame > beforeNext.frame, `${afterNext.frame - beforeNext.frame} frames`);
    info(S, `${size}: camera after Next moved ${r(dist(afterNext.camera, beforeNext.camera), 6)}`);
    const settled = await idleStill(S, page, `tour-${size}-after-next`);
    check(S, `${size}: no travel after Next (the camera is where it was 500 ms after the click)`, dist(settled.camera, afterNext.camera) === 0, `moved ${dist(settled.camera, afterNext.camera)}`);
    await ctx.close();
  }
}

/** Idle stillness: frames, Earth, the Moon, the camera, and two screenshots. */
async function idleStill(S, page, tag) {
  const a = await readState(page);
  const shotA = await canvasShot(page, `${tag}-idle-a`);
  await page.waitForTimeout(IDLE_MS);
  const b = await readState(page);
  const shotB = await canvasShot(page, `${tag}-idle-b`);
  check(S, `no frame drawn in ${IDLE_MS} ms idle`, b.frame === a.frame, `${b.frame - a.frame} frames`);
  check(S, "Earth's spin unchanged", b.earthRotY === a.earthRotY, `rotation.y ${r(a.earthRotY, 6)} -> ${r(b.earthRotY, 6)}`);
  check(S, "the Moon unchanged", dist(a.moon, b.moon) === 0, `moved ${dist(a.moon, b.moon)}`);
  check(S, "the camera unchanged", dist(a.camera, b.camera) === 0, `moved ${dist(a.camera, b.camera)}`);
  check(S, `canvas screenshots ${IDLE_MS} ms apart are byte-identical`, shotA.equals(shotB), `${shotA.length} / ${shotB.length} bytes`);
  return b;
}

async function sectionReduced() {
  const S = "reduced";
  const { ctx, page } = await openPage({ size: "desktop", reduced: true });
  const a = await readState(page);
  info(S, `state ${JSON.stringify({ ...a, camera: a.camera.map((x) => r(x)) })}`);
  check(S, 'frame loop is "demand"', a.frameloop === "demand", a.frameloop);
  check(S, "pixel ratio capped at 2 on desktop", a.pixelRatio === 2, `${a.pixelRatio}`);
  check(S, "every NEO of the day is drawn", a.neoObjects > 0 && a.neoObjects === a.dayCount, `${a.neoObjects} drawn, ${a.dayCount} in the day`);
  const still = await idleStill(S, page, "reduced");
  await page.screenshot({ path: path.join(SHOTS, "reduced.png") });

  // A drag: the visitor still turns the camera; Earth does not turn with the frames it draws.
  const box = await page.locator("canvas").first().boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  for (let i = 1; i <= 10; i += 1) await page.mouse.move(cx + i * 20, cy, { steps: 2 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const dragged = await readState(page);
  check(S, "a drag draws frames", dragged.frame > still.frame, `${dragged.frame - still.frame} frames`);
  check(S, "a drag turns the camera", dist(dragged.camera, still.camera) > 1e-6, `moved ${r(dist(dragged.camera, still.camera), 6)}`);
  check(S, "Earth does not spin in the frames a drag draws", dragged.earthRotY === still.earthRotY, `rotation.y ${r(still.earthRotY, 6)} -> ${r(dragged.earthRotY, 6)}`);
  check(S, "the Moon does not move in the frames a drag draws", dist(dragged.moon, still.moon) === 0, `moved ${dist(dragged.moon, still.moon)}`);
  await page.waitForTimeout(500);
  const afterDrag = await readState(page);
  await page.waitForTimeout(IDLE_MS);
  const later = await readState(page);
  check(S, "after the drag the camera does not glide on (no damping)", dist(later.camera, afterDrag.camera) === 0 && later.frame === afterDrag.frame, `camera moved ${dist(later.camera, afterDrag.camera)}, ${later.frame - afterDrag.frame} frames`);

  // A stop button in the HUD ("Earth"): a store change asks for a frame, and the camera cuts there.
  await page.getByRole("button", { name: /^Earth$/ }).first().click();
  await page.waitForTimeout(500);
  const cut = await readState(page);
  check(S, 'the "Earth" stop button draws a frame', cut.frame > later.frame, `${cut.frame - later.frame} frames`);
  check(S, 'the "Earth" stop button moves the camera', dist(cut.camera, later.camera) > 1e-6, `camera distance ${r(Math.hypot(...later.camera), 2)} -> ${r(Math.hypot(...cut.camera), 2)}`);
  await page.screenshot({ path: path.join(SHOTS, "reduced-after-earth-stop.png") });
  const settled = await idleStill(S, page, "reduced-after-earth-stop");
  check(S, "the move to Earth was a cut (already there 500 ms after the click)", dist(settled.camera, cut.camera) === 0, `moved ${dist(settled.camera, cut.camera)} after`);
  await ctx.close();
}

async function sectionPhoneReduced() {
  const S = "phoneReduced";
  const { ctx, page } = await openPage({ size: "phone", reduced: true });
  const a = await readState(page);
  info(S, `state ${JSON.stringify({ ...a, camera: a.camera.map((x) => r(x)) })}`);
  check(S, 'phone with reduced motion: cap 1.5 and frame loop "demand"', a.pixelRatio === 1.5 && a.frameloop === "demand", `gl ${a.pixelRatio}, ${a.frameloop}`);
  check(S, "every NEO of the day is drawn", a.neoObjects > 0 && a.neoObjects === a.dayCount, `${a.neoObjects} drawn, ${a.dayCount} in the day`);
  await idleStill(S, page, "phone-reduced");
  await page.screenshot({ path: path.join(SHOTS, "phone-reduced.png") });
  await ctx.close();
}

async function sectionLive() {
  const S = "live";
  const { ctx, page } = await openPage({ size: "desktop" });
  const a = await readState(page);
  check(S, 'starts "always"', a.frameloop === "always", a.frameloop);
  const t0 = Date.now();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const switched = await page
    .waitForFunction(() => window.__scene.get().frameloop === "demand", null, { timeout: 10_000, polling: 20 })
    .then(() => true, () => false);
  check(S, 'turning reduced motion on switches to "demand"', switched, `${switched ? `after ${Date.now() - t0} ms` : "not within 10 s"}`);
  await page.waitForTimeout(300);
  await idleStill(S, page, "live-on");
  const t1 = Date.now();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const back = await page
    .waitForFunction(() => window.__scene.get().frameloop === "always", null, { timeout: 10_000, polling: 20 })
    .then(() => true, () => false);
  check(S, 'turning it off switches back to "always"', back, `${back ? `after ${Date.now() - t1} ms` : "not within 10 s"}`);
  const off = await readState(page);
  await page.waitForTimeout(IDLE_MS);
  const off2 = await readState(page);
  check(S, "frames are drawn again", off2.frame - off.frame > 10, `${off2.frame - off.frame} frames in ${IDLE_MS} ms`);
  check(S, "Earth spins again", off2.earthRotY !== off.earthRotY, `rotation.y ${r(off.earthRotY, 6)} -> ${r(off2.earthRotY, 6)}`);
  await ctx.close();
}

/** The phone sheet (the ticket 11 review's notes): height, focus kept inside, the hazard first, the list button. */
async function sectionSheet() {
  const S = "sheet";
  const { ctx, page } = await openPage({ size: "phone" });
  const hazardousId = await page.evaluate(() => {
    const g = window.__scene.get();
    const group = g.scene.getObjectByName("neos-group");
    for (const child of group?.children ?? []) {
      const id = child.name.slice(4);
      if (child.getObjectByName(`neo-halo-${id}`)) return id;
    }
    return null;
  });
  info(S, `hazardous NEO of the fixture day: ${hazardousId ?? "none"}`);
  const id = hazardousId ?? `fx-${FIXTURE}-1`;
  await page.getByRole("button", { name: /All of today's NEOs/ }).first().click();
  await waitCameraSettled(page);
  const target = (await neoScreenPoints(page)).find((p) => p.id === id);
  await page.touchscreen.tap(target.x, target.y);
  await page.waitForSelector(`[data-testid="neo-panel"][data-neo-id="${id}"]`, { timeout: 5000 });
  await page.waitForTimeout(400);
  const geo = await page.evaluate(() => {
    const panel = document.querySelector('[data-testid="neo-panel"]').getBoundingClientRect();
    const expl = document.querySelector('[data-testid="potentially-hazardous-explanation"]')?.getBoundingClientRect() ?? null;
    return {
      vh: window.innerHeight,
      panelTop: panel.top,
      panelHeight: panel.height,
      modal: document.querySelector('[data-testid="neo-panel"]').getAttribute("aria-modal"),
      expl: expl ? { top: expl.top, bottom: expl.bottom } : null,
    };
  });
  info(S, `geometry ${JSON.stringify(geo)}`);
  check(S, "the sheet takes at most 55% of the screen height", geo.panelHeight <= geo.vh * 0.55 + 1, `${Math.round(geo.panelHeight)} of ${geo.vh} px (${Math.round((100 * geo.panelHeight) / geo.vh)}%)`);
  check(S, "the sheet is a modal dialog on the phone", geo.modal === "true", `aria-modal=${geo.modal}`);
  if (hazardousId) {
    check(S, "the Potentially hazardous explanation starts on screen without scrolling", geo.expl !== null && geo.expl.top < geo.vh, geo.expl ? `top ${Math.round(geo.expl.top)} of ${geo.vh}` : "missing");
  }
  await page.screenshot({ path: path.join(SHOTS, "sheet-phone.png") });

  // Tab and Shift+Tab, twice round: focus never leaves the sheet.
  const count = await page.locator('[data-testid="neo-panel"] :is(button, a[href])').count();
  let outside = 0;
  // Where focus is among the sheet's controls after each press (-1: not on one of them).
  const focusIndex = () =>
    page.evaluate(() => {
      const panel = document.querySelector('[data-testid="neo-panel"]');
      return [...panel.querySelectorAll("button, a[href]")].indexOf(document.activeElement);
    });
  let wrappedForward = false;
  let wrappedBack = false;
  for (const key of [...Array(count * 2 + 2).fill("Tab"), ...Array(count * 2 + 2).fill("Shift+Tab")]) {
    const before = await focusIndex();
    await page.keyboard.press(key);
    const inside = await page.evaluate(() => Boolean(document.activeElement?.closest('[data-testid="neo-panel"]')));
    if (!inside) outside += 1;
    const after = await focusIndex();
    if (key === "Tab" && before === count - 1 && after === 0) wrappedForward = true;
    if (key === "Shift+Tab" && before === 0 && after === count - 1) wrappedBack = true;
  }
  check(S, "Tab and Shift+Tab keep focus inside the sheet", outside === 0, `${count} focusables, ${(count * 2 + 2) * 2} presses, ${outside} outside`);
  check(S, "Tab on the last control goes to the first, Shift+Tab on the first to the last", wrappedForward && wrappedBack, `forward ${wrappedForward}, back ${wrappedBack}`);
  await page.locator('[data-testid="neo-panel-close"]').click();

  // The list's "Open panel" button: a 44 px touch target.
  await page.getByRole("button", { name: "Today's NEOs list" }).click();
  const openBox = await page.locator('[data-testid^="list-open-panel-"]').first().boundingBox();
  check(S, 'the list\'s "Open panel" button is at least 44 px tall', openBox && openBox.height >= 44, openBox ? `${openBox.height} px` : "missing");
  await page.screenshot({ path: path.join(SHOTS, "sheet-list.png") });
  await ctx.close();

  // Desktop: the side panel is not modal and does not trap Tab.
  const d = await openPage({ size: "desktop" });
  await d.page.getByRole("button", { name: /All of today's NEOs/ }).first().click();
  await waitCameraSettled(d.page);
  const dPoints = await neoScreenPoints(d.page);
  const dTarget = dPoints.find((p) => p.onScreen && p.what === "canvas") ?? dPoints.find((p) => p.onScreen);
  info(S, `desktop click on ${dTarget?.id} (top: ${dTarget?.what})`);
  await d.page.mouse.click(dTarget.x, dTarget.y);
  await d.page.waitForSelector('[data-testid="neo-panel"]', { timeout: 5000 });
  await d.page.waitForTimeout(400);
  const dModal = await d.page.locator('[data-testid="neo-panel"]').getAttribute("aria-modal");
  check(S, "on desktop the side panel is not modal", dModal === "false", `aria-modal=${dModal}`);
  await d.page.screenshot({ path: path.join(SHOTS, "sheet-desktop.png") });
  await d.ctx.close();
}

const SECTIONS = { sheet: sectionSheet, desktop: sectionDesktop, phone: sectionPhone, reduced: sectionReduced, phoneReduced: sectionPhoneReduced, live: sectionLive, tour: sectionTour };
out(`# scene-rebuild 12 runtime check, ${new Date().toISOString()}, base ${BASE}, fixture ${FIXTURE}, label ${LABEL}`);
for (const [name, run] of Object.entries(SECTIONS)) {
  if (ONLY && !ONLY.has(name)) continue;
  try {
    await run();
  } catch (error) {
    check(name, "section ran", false, String(error).slice(0, 300));
  }
}
check("all", "no page errors", pageErrors.length === 0, pageErrors.join(" ; "));
out(`# ${passCount} passed, ${failCount} failed`);
fs.writeFileSync(OUTPUT, `${lines.join("\n")}\n`);
await browser.close();
process.exit(failCount === 0 ? 0 : 1);
