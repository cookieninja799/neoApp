/**
 * Runtime check for guided-tour ticket 02 (beat 2: the pull-back's captions, the distance line,
 * the ease), by builder gt02, 2026-12-08; reworked in fix round 1.
 *
 * Usage (dev server: `npx next dev --webpack -p <port>`; read the port it prints):
 *   node check.mjs --base=http://localhost:3043            every section; output.txt and shots/
 *   node check.mjs --only=main,step --label=break-x         some sections; output-break-x.txt
 *
 * It reads from outside the code it checks: the tour and Scene state (`window.__tour`, dev only),
 * the camera (`window.__scene`, dev only), and DOM geometry and computed style. Where a caption's
 * thing is on screen is projected here with the real camera: Earth's disc (the sphere's outline
 * from the camera's distance), the Moon's ring (sampled points of a circle of the Moon's orbit
 * radius), the closest NEO's center.
 *
 * Two ways of running time:
 * - `main`: the real clock. The in-page sampler records every animation frame; this is what
 *   measures the pull-back's 12 s and the live region.
 * - `moments`, `step`, `back`, `drag`: Playwright's clock, paused, driven forward in steps
 *   (`clock.fastForward`: each step fires one animation frame at that time). The camera's place
 *   and the captions are then exactly those of that moment of the beat, however slow the
 *   software renderer here is, and a screenshot does not stall the flight.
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
const r = (x, d = 2) => (typeof x === "number" ? Number(x.toFixed(d)) : x);

/** A caption counts as beside its thing within this many px of it. */
const NEAR_PX = 40;
/** No frame of a camera move covers more than this share of the whole move (a cut covers all). */
const MAX_FRAME_SHARE = 0.25;
/** The picture counts as drawn compressed when a NEO is drawn more than this share from its true place. */
const COMPRESSED_SHARE = 0.02;

const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  "1024x768": { viewport: { width: 1024, height: 768 } },
  "800x600": { viewport: { width: 800, height: 600 } },
  "700x500": { viewport: { width: 700, height: 500 } },
  "667x375": { viewport: { width: 667, height: 375 } },
  "640x360": { viewport: { width: 640, height: 360 } },
  // Touch (the Scene draws distances compressed on touch, at any width).
  "820x1180-touch": { viewport: { width: 820, height: 1180 }, hasTouch: true },
  "1180x820-touch": { viewport: { width: 1180, height: 820 }, hasTouch: true },
  "1024x768-touch": { viewport: { width: 1024, height: 768 }, hasTouch: true },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 },
};

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const pageErrors = [];
// Console warnings and errors that name getServerSnapshot (React's "should be cached" warning).
const snapshotWarnings = [];

async function openPage({ size, fixture, reduced = false, clock = false }) {
  const ctx = await browser.newContext({ ...SIZES[size], reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(`${size}/${fixture}: ${String(e).slice(0, 200)}`));
  page.on("console", (m) => {
    if ((m.type() === "warning" || m.type() === "error") && /getServerSnapshot/.test(m.text())) snapshotWarnings.push(`${size}/${fixture}: ${m.text().slice(0, 160)}`);
  });
  if (clock) await page.clock.install();
  await page.goto(`${BASE}/?fixture=${fixture}`, { waitUntil: "domcontentloaded" });
  // Beat 1 steps on by itself 5 s after it starts waiting, unless the visitor does something. As
  // soon as the tour is there, a pointerdown (as a visitor's) disarms that, so the script takes
  // each step itself however slowly the page loads; it says so if beat 1 was already over.
  const opened = await page
    .waitForFunction(
      () => {
        if (!window.__tour) return false;
        const t = window.__tour.getTour();
        if (t.phase === "ended" || t.beat?.id !== "intro") return { late: true, beat: t.phase === "ended" ? "ended" : t.beat?.id };
        if (!t.autoStepArmed) return { late: false };
        document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
        return window.__tour.getTour().autoStepArmed ? false : { late: false };
      },
      null,
      { timeout: 90_000, polling: 20 },
    )
    .then((h) => h.jsonValue());
  if (opened.late) {
    await ctx.close();
    throw new Error(`the page opened past beat 1 (in ${opened.beat}): the tour stepped on by itself before the script could disarm it`);
  }
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.waitForFunction(
    () => Boolean(window.__tour && window.__scene && window.__tour.getScene().track),
    null,
    { timeout: 90_000 },
  );
  await page.waitForFunction(
    (id) => Boolean(document.querySelector(`[data-testid="neo-label-${id}"]`)),
    `fx-${fixture}-1`,
    { timeout: 60_000 },
  );
  await page.waitForTimeout(500);
  await installReader(page);
  return { ctx, page };
}

/**
 * `window.__readFrame()`: the tour, the camera, each caption (box, opacity, placement, and its
 * distance to its thing on screen), the distance line, Skip. The sampler (real clock only) pushes
 * one every animation frame.
 */
async function installReader(page) {
  await page.evaluate(() => {
    window.__samples = [];
    window.__live = [];
    window.__tourLog = [];
    window.__tour.subscribe(() => {
      const s = window.__tour.getTour();
      window.__tourLog.push({ t: performance.now(), beat: s.phase === "ended" ? "ended" : s.beat?.id, phase: s.phase });
    });
    const live = document.querySelector('[data-testid="tour-captions-live"]');
    if (live) {
      new MutationObserver(() => window.__live.push({ t: performance.now(), text: live.textContent })).observe(live, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
    const rectToPoint = ([x0, y0, x1, y1], p) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(y0 - p.y, 0, p.y - y1));
    window.__readFrame = () => {
      const t = window.__tour.getTour();
      const s = window.__tour.getScene();
      const g = window.__scene.get();
      const cam = g.camera;
      const w = g.size.width;
      const h = g.size.height;
      const proj = (x, y, z) => {
        const v = cam.position.clone().set(x, y, z).project(cam);
        return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, front: v.z < 1 };
      };
      const dist = cam.position.length();
      const discR = (h / 2) * (Math.tan(Math.asin(Math.min(1, 1 / dist))) / Math.tan((cam.fov * Math.PI) / 360));
      const earth = proj(0, 0, 0);
      const ring = [];
      // The ring as drawn: compressed distances scale the Moon's orbit group toward Earth.
      const R = s.track.moonOrbitRadius * (g.scene.getObjectByName("moon-orbit-group")?.scale.x ?? 1);
      for (let i = 0; i < 180; i += 1) {
        const a = (i / 180) * Math.PI * 2;
        const p = proj(R * Math.cos(a), 0, R * Math.sin(a));
        if (p.front) ring.push(p);
      }
      let closestStop = null;
      for (const stop of s.track.neoStops) if (!closestStop || stop.neoDistance < closestStop.neoDistance) closestStop = stop;
      // Each NEO where it is drawn (its object in the scene), and how far that is from where it
      // truly is: the drawn picture is compressed when the two differ.
      const drawnAt = (stop) => {
        const obj = g.scene.getObjectByName(`neo-${stop.neoId}`);
        if (!obj) return null;
        return obj.getWorldPosition(cam.position.clone());
      };
      let compression = 0;
      const others = [];
      let neo = null;
      for (const stop of s.track.neoStops) {
        const at = drawnAt(stop);
        if (!at) continue;
        const c = stop.neoCenter;
        const len = Math.hypot(c.x, c.y, c.z);
        if (len > 0) compression = Math.max(compression, Math.hypot(at.x - c.x, at.y - c.y, at.z - c.z) / len);
        const p = proj(at.x, at.y, at.z);
        if (!p.front) continue;
        if (stop === closestStop) neo = p;
        else others.push(p);
      }
      const caps = [];
      for (const el of document.querySelectorAll('[data-testid^="tour-caption-"]')) {
        const cs = getComputedStyle(el);
        const rc = el.getBoundingClientRect();
        const rect = [rc.left, rc.top, rc.right, rc.bottom];
        const id = el.dataset.testid.replace("tour-caption-", "");
        let thingDist = null;
        let otherDist = null;
        if (id === "earth") thingDist = Math.max(0, rectToPoint(rect, earth) - discR);
        else if (id === "moon") thingDist = ring.length ? Math.min(...ring.map((p) => rectToPoint(rect, p))) : null;
        else if (id === "today" && neo) {
          thingDist = rectToPoint(rect, neo);
          otherDist = others.length ? Math.min(...others.map((p) => rectToPoint(rect, p))) : null;
        }
        caps.push({
          id,
          shown: el.dataset.shown === "true",
          opacity: Number(cs.opacity),
          drawn: cs.visibility !== "hidden",
          placement: el.dataset.placement,
          rect,
          text: el.textContent,
          thingDist,
          otherDist,
        });
      }
      const box = (el) => (el ? (() => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; })() : null);
      const amount = document.querySelector('[data-testid="tour-distance-amount"]');
      return {
        t: performance.now(),
        beat: t.phase === "ended" ? "ended" : t.beat?.id,
        phase: t.phase,
        u: s.trackPosition,
        dist,
        discR,
        compression,
        distanceMode: s.distanceMode,
        azimuth: Math.atan2(cam.position.x, cam.position.z),
        // The NEO name pills on screen (drawn, not faded out).
        pills: [...document.querySelectorAll('[data-testid^="neo-label-"]')]
          .filter((el) => {
            const cs = getComputedStyle(el);
            const b = el.getBoundingClientRect();
            return cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05 && b.width > 0;
          })
          .map((el) => ({ id: el.dataset.testid.replace("neo-label-", ""), rect: box(el) })),
        earth: { x: earth.x, y: earth.y },
        w,
        h,
        caps,
        amount: amount?.textContent ?? null,
        lineRect: box(document.querySelector('[data-testid="tour-distance-line"]')),
        skipRect: box(document.querySelector('[data-testid="tour-skip"]')),
        nextRect: box(document.querySelector('[data-testid="tour-next"]')),
      };
    };
    const frame = () => {
      window.__samples.push(window.__readFrame());
      window.__samplerRaf = requestAnimationFrame(frame);
    };
    window.__samplerRaf = requestAnimationFrame(frame);
  });
}

async function samples(page, from = 0) {
  return page.evaluate((f) => window.__samples.filter((x) => x.t >= f), from);
}
async function readFrame(page) {
  return page.evaluate(() => window.__readFrame());
}
async function now(page) {
  return page.evaluate(() => performance.now());
}
async function state(page) {
  return page.evaluate(() => {
    const t = window.__tour.getTour();
    const s = window.__tour.getScene();
    const stops = s.track.trackStops;
    return {
      beat: t.phase === "ended" ? "ended" : t.beat?.id,
      phase: t.phase,
      u: s.trackPosition,
      earthU: stops.find((x) => x.kind === "earth").trackPosition,
      todayU: (stops.find((x) => x.kind === "today") ?? stops[stops.length - 1]).trackPosition,
    };
  });
}
async function waitState(page, pred, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const s = await state(page);
    if (pred(s)) return s;
    await page.waitForTimeout(50);
  }
  return null;
}
async function shot(page, name) {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  return `${name}.png`;
}
/**
 * The end of beat 2 shot on the real clock, on a page of its own, by the same steps as a driven
 * section (the drag, drag-before, replay and size sections' screenshots hung on the driven clock,
 * 30 s each, at the beat's end and 2 s after it). Returns the shot's name and what it shows.
 */
async function realEndShot(size, fixture, name, { dragBefore = false, dragDuring = false } = {}) {
  const { ctx, page } = await openPage({ size, fixture });
  const realDrag = async () => {
    await page.mouse.move(850, 600);
    await page.mouse.down();
    for (let i = 1; i <= 10; i += 1) {
      await page.mouse.move(850 + i * 30, 600);
      await page.waitForTimeout(30);
    }
    await page.mouse.up();
  };
  try {
    if (dragBefore) {
      await waitState(page, (s) => s.beat === "intro" && s.phase === "waiting");
      await realDrag();
      await page.waitForTimeout(1500);
    }
    await pressNext(page);
    if (dragDuring) {
      await waitState(page, (s) => s.beat === "pullback");
      await page.waitForTimeout(3000);
      await realDrag();
    }
    await waitState(page, (s) => s.beat === "pullback" && s.phase === "waiting", 60_000);
    await page.waitForTimeout(2500);
    const f = await readFrame(page);
    const seen = f.caps.filter((c) => c.shown).map((c) => `${c.id} ${c.placement}${c.thingDist !== null && c.placement === "beside" ? ` ${r(c.thingDist, 1)} px from its thing` : ""}`).join(", ");
    return `${await shot(page, name)} (real clock; azimuth ${r(f.azimuth, 2)} rad; ${seen || "no caption"})`;
  } finally {
    await ctx.close();
  }
}
/** Next, pressed without Playwright's actionability waits (they need animation frames). */
async function pressNext(page) {
  await page.evaluate(() => document.querySelector('[data-testid="tour-next"]').click());
}
/** Pause the page's clock now; `step(ms)` then moves it on and fires one frame. */
async function pauseClock(page) {
  const at = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(at + 1000);
}
async function step(page, ms) {
  await page.clock.fastForward(ms);
}
/**
 * Real time for the page to settle what the last frame changed (a fade is real-time CSS): at
 * least `ms`, and until every shown caption is fully drawn (up to 3 s more).
 */
async function settle(page, ms = 600) {
  await page.waitForTimeout(ms);
  await page
    .waitForFunction(
      () => [...document.querySelectorAll('[data-testid^="tour-caption-"][data-shown="true"]')].every((el) => Number(getComputedStyle(el).opacity) >= 0.99),
      null,
      { timeout: 3000, polling: 100 },
    )
    .catch(() => {});
}

function rectHitsCircle([x0, y0, x1, y1], cx, cy, rad) {
  const nx = Math.max(x0, Math.min(cx, x1));
  const ny = Math.max(y0, Math.min(cy, y1));
  return Math.hypot(nx - cx, ny - cy) < rad;
}
const visible = (frame) => frame.caps.filter((c) => c.opacity > 0.05 && c.drawn);
const shownIds = (frame) => frame.caps.filter((c) => c.shown).map((c) => c.id);

/**
 * Where each visible caption sits in this frame: on the desktop beside its thing (placement
 * `beside`, within NEAR_PX of it); on a phone on the bottom edge above Skip and Next. Never over
 * Earth's disc, never off screen. Returns the problems found.
 */
function placementProblems(frame, size, { allowBottomEdge = false, caps = visible(frame) } = {}) {
  const problems = [];
  for (const c of caps) {
    if (rectHitsCircle(c.rect, frame.earth.x, frame.earth.y, frame.discR)) problems.push(`${c.id} over Earth's disc`);
    if (c.rect[0] < 0 || c.rect[2] > frame.w || c.rect[1] < 0 || c.rect[3] > frame.h) problems.push(`${c.id} off screen`);
    const onBottomEdge = () => {
      if (!frame.skipRect || c.rect[3] > frame.skipRect[1]) problems.push(`${c.id} not above Skip`);
    };
    if (size === "phone") {
      if (c.placement !== "bottom-edge") problems.push(`${c.id} placement ${c.placement}`);
      onBottomEdge();
    } else if (allowBottomEdge && c.placement === "bottom-edge") {
      onBottomEdge();
    } else {
      if (c.placement !== "beside") problems.push(`${c.id} placement ${c.placement}`);
      if (c.thingDist === null || c.thingDist > NEAR_PX) problems.push(`${c.id} ${r(c.thingDist, 0)} px from its thing (${c.shown ? "shown" : "fading out"}, opacity ${r(c.opacity)}, u ${r(frame.u, 3)})`);
      // Beside its own NEO, not another: nearer its marker than any other NEO's.
      if (c.otherDist !== null && c.thingDist !== null && c.otherDist <= c.thingDist) problems.push(`${c.id} nearer another NEO (${r(c.otherDist, 0)} px) than its own (${r(c.thingDist, 0)} px)`);
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------
// main: the whole beat on the real clock, at both sizes on both fixture days
// ---------------------------------------------------------------------------
async function mainSection(size, fixture) {
  const sec = `main ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    const before = await state(page);
    check(sec, "beat 1 at the Earth stop before the step", before.beat === "intro" && Math.abs(before.u - before.earthU) < 0.01, `beat ${before.beat} u ${r(before.u, 3)}`);
    const pressAt = await now(page);
    await pressNext(page);
    const started = await waitState(page, (s) => s.beat === "pullback", 10_000);
    check(sec, "Next starts beat 2", started !== null);
    const t0 = await page.evaluate((p) => window.__tourLog.find((x) => x.t >= p && x.beat === "pullback")?.t ?? null, pressAt);
    await waitState(page, (s) => s.phase === "waiting" && s.beat === "pullback", 40_000);
    await page.waitForTimeout(1200);

    const all = await samples(page, t0);
    const beat2 = all.filter((x) => x.beat === "pullback");
    const end = await state(page);
    check(sec, "the beat ends still at all of Today's NEOs", Math.abs(end.u - end.todayU) < 1e-3 && end.phase === "waiting", `u ${r(end.u, 4)} today ${r(end.todayU, 4)}`);

    // The pull-back measured: from the step to the first frame with the camera at Today. Frames
    // here come up to ~3 s apart on the desktop (software rendering), so the arrival is known
    // only to within the gap before that frame: the check allows that gap.
    const arriveIndex = beat2.findIndex((x) => Math.abs(x.u - end.todayU) < 1e-4);
    const arrive = beat2[arriveIndex];
    const gapBefore = arriveIndex > 0 ? (arrive.t - beat2[arriveIndex - 1].t) / 1000 : 0;
    const dur = arrive ? (arrive.t - t0) / 1000 : null;
    check(sec, "the pull-back takes 12 s, to within the frame gap before its arrival", dur !== null && dur >= 12 - 0.15 && dur <= 12 + gapBefore + 0.15, `${r(dur, 2)} s; gap before arrival ${r(gapBefore, 2)} s; frames ${beat2.length}`);

    const twoAtOnce = beat2.filter((x) => visible(x).length > 1);
    check(sec, "never two captions on screen at once (opacity > 0.05)", twoAtOnce.length === 0, `${twoAtOnce.length} of ${beat2.length} frames${twoAtOnce.length ? `: ${twoAtOnce.map((x) => `u ${r(x.u, 3)} ${visible(x).map((c) => `${c.id}${c.shown ? "" : " (fading)"} ${r(c.opacity)}`).join(" + ")}`).join("; ")}` : ""}`);
    const order = [];
    for (const x of beat2) {
      const id = shownIds(x)[0] ?? null;
      if (id && order[order.length - 1] !== id) order.push(id);
    }
    check(sec, "captions in order Earth, the Moon's orbit, the closest NEO, each once", order.join(",") === "earth,moon,today", order.join(","));
    const lastSample = all[all.length - 1];
    const closestLine = fixture === "far" ? "Closest today: (fixture far 1), 105 lunar distances" : "Closest today: (fixture close 1), 0.3 lunar distances";
    const endText = lastSample.caps.filter((c) => c.shown).map((c) => c.text).join(" / ");
    check(sec, `the closest NEO's caption holds at the end, reading "${closestLine}" and its NASA tag`, endText === `${closestLine}NASA`, endText);
    const firstShown = beat2.find((x) => shownIds(x).length > 0);
    const firstShownIndex = beat2.indexOf(firstShown);
    check(sec, "the Earth caption is the first, on the beat's first three frames", firstShown && shownIds(firstShown)[0] === "earth" && firstShownIndex <= 2, firstShown ? `frame ${firstShownIndex} at ${r((firstShown.t - t0) / 1000)} s` : "none");

    const problems = new Map();
    for (const x of beat2) for (const p of placementProblems(x, size)) problems.set(p, (problems.get(p) ?? 0) + 1);
    const worst = beat2.flatMap((x) => visible(x).filter((c) => c.thingDist !== null).map((c) => c.thingDist));
    check(
      sec,
      size === "phone"
        ? "in every frame each caption is on the bottom edge above Skip and Next, on screen, never over Earth's disc"
        : `in every frame each caption is placed beside its thing (data-placement and within ${NEAR_PX} px of it, measured), on screen, never over Earth's disc`,
      problems.size === 0,
      problems.size ? [...problems].map(([k, v]) => `${k} ×${v}`).join("; ") : size === "phone" ? "0" : `farthest ${r(Math.max(...worst), 1)} px`,
    );

    // The distance line.
    const amounts = beat2.map((x) => x.amount);
    const numeric = amounts.filter((a) => a && /km/.test(a));
    if (size === "desktop") {
      check(sec, "the distance line shows in every frame of the beat, in km and lunar distances", numeric.length === beat2.length, `${numeric.length} of ${beat2.length}; first "${amounts[0]}", last "${amounts[amounts.length - 1]}"`);
      const kmOf = (a) => {
        const m = a.match(/^([\d,.]+)( million)? km/);
        return m ? Number(m[1].replace(/,/g, "")) * (m[2] ? 1e6 : 1) : NaN;
      };
      const kms = numeric.map(kmOf);
      const falls = kms.slice(1).filter((v, i) => v < kms[i] - 1e-6).length;
      check(sec, "the distance counts up, never falling from one frame to the next", falls === 0 && new Set(numeric).size >= 5, `${new Set(numeric).size} distinct, ${falls} falls`);
      const leftOfSkip = (s) => s.lineRect && s.skipRect && s.lineRect[2] <= s.skipRect[0] && Math.abs((s.lineRect[1] + s.lineRect[3]) / 2 - (s.skipRect[1] + s.skipRect[3]) / 2) < 6;
      const off = beat2.filter((s) => !leftOfSkip(s));
      const s = beat2[beat2.length - 1];
      check(sec, "in every frame the distance line sits on the bottom edge just left of Skip, on Skip's row", off.length === 0, `${off.length} of ${beat2.length} frames off; last: line ${s.lineRect?.map((v) => r(v, 0))} skip ${s.skipRect?.map((v) => r(v, 0))}`);
    } else {
      const withLine = beat2.filter((x) => x.lineRect);
      const saysCompressed = beat2.filter((x) => x.amount && /compressed/i.test(x.amount));
      check(sec, "the distance line never says \"compressed\" (the Scene's label says it)", saysCompressed.length === 0, `${saysCompressed.length} frames`);
      check(sec, "while it shows, it counts in km and is one row above Skip and Next", withLine.length > 0 && withLine.every((x) => /km/.test(x.amount) && x.lineRect[3] - x.lineRect[1] <= 20 && x.lineRect[3] <= x.skipRect[1] && x.lineRect[0] >= 0 && x.lineRect[2] <= x.w), `${withLine.length} frames with the line (heights ${[...new Set(withLine.map((x) => r(x.lineRect[3] - x.lineRect[1], 0)))].join(",")} px)`);
      // Compression measured from the picture: each NEO's drawn place against its true place.
      const compressed = beat2.filter((x) => x.compression > COMPRESSED_SHARE);
      const lineWhileCompressed = compressed.filter((x) => x.lineRect);
      check(sec, `no distance line in any frame where the picture is drawn compressed (a NEO drawn more than ${COMPRESSED_SHARE * 100}% from its true place)`, compressed.length > 0 && lineWhileCompressed.length === 0, `${compressed.length} compressed frames, ${lineWhileCompressed.length} with the line; the most a NEO was moved in a frame with the line: ${r(Math.max(0, ...withLine.map((x) => x.compression)) * 100, 2)}%`);
    }

    const live = (await page.evaluate(() => window.__live)).filter((x) => x.t >= t0);
    const said = live.map((x) => x.text).filter((text) => text.length > 0);
    const dupes = said.filter((text, i) => said.indexOf(text) !== i);
    check(sec, "the live region gets three non-empty texts, one per caption, none repeated", said.length === 3 && dupes.length === 0, said.map((s) => `"${s}"`).join(" | "));
    // And what they say, in order (each ends with its source tag, not compared here).
    const wantSaid = ["Earth, 12,742 km across", "The Moon's orbit: 384,400 km, 1 lunar distance", closestLine];
    check(sec, "the three texts are Earth's, the Moon's orbit's and the closest NEO's, in that order", said.length === 3 && wantSaid.every((w, i) => said[i].startsWith(w)), `want ${wantSaid.map((w) => `"${w}…"`).join(" | ")}`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// moments: the beat on a driven clock; shots at 1, 4, 8 and 12 s, at the Moon's caption, the end
// ---------------------------------------------------------------------------
async function momentsSection(size, fixture) {
  const sec = `moments ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture, clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    const t0 = await now(page);
    let at = 0;
    const taken = [];
    const problems = [];
    let moonShot = false;
    const take = async (name) => {
      await settle(page);
      const f = await readFrame(page);
      const seen = visible(f).map((c) => `${c.id}${c.opacity < 0.95 ? ` (opacity ${r(c.opacity)})` : ""}`).join("+") || "none";
      taken.push(`${await shot(page, name)} at ${r((f.t - t0) / 1000)} s: ${seen}`);
      problems.push(...placementProblems(f, size).map((p) => `${name}: ${p}`));
      if (visible(f).length > 1) problems.push(`${name}: two captions`);
      return f;
    };
    for (const target of [1, 4, 8, 12]) {
      // Move on in 250 ms frames; take the Moon's caption on the first frame it shows.
      while (at < target * 1000) {
        const next = Math.min(at + 250, target * 1000);
        await step(page, next - at);
        at = next;
        if (!moonShot) {
          const f = await readFrame(page);
          if (shownIds(f).includes("moon")) {
            moonShot = true;
            await take(`gt02-${size}-${fixture}-moon-caption`);
          }
        }
      }
      const f = await take(`gt02-${size}-${fixture}-t${target}`);
      if (target === 1) check(sec, "at 1 s the Earth caption is on screen", shownIds(f).join() === "earth" && visible(f).some((c) => c.id === "earth" && c.opacity >= 0.95), shownIds(f).join());
      if (target === 12) check(sec, "at 12 s the closest NEO's caption is on screen", shownIds(f).join() === "today" && visible(f).some((c) => c.id === "today" && c.opacity >= 0.95), shownIds(f).join());
    }
    for (let i = 0; i < 8; i += 1) await step(page, 250);
    const end = await take(`gt02-${size}-${fixture}-end`);
    const s = await state(page);
    check(sec, "the end: still at all of Today's NEOs, waiting", Math.abs(s.u - s.todayU) < 1e-3 && s.phase === "waiting", `u ${r(s.u, 4)}; ${shownIds(end).join()}`);
    check(sec, "the Moon's caption was shot on the first frame it showed", moonShot);
    info(sec, `shots: ${taken.join("; ")}`);
    check(sec, "in each shot one caption at most, placed as the size's rule says", problems.length === 0, problems.join("; ") || "0");
  } finally {
    await ctx.close();
  }
}

/** Frames of a camera move on the driven clock: `ms` per frame until `done(state)` or `max`. */
async function driveFrames(page, ms, max, done) {
  const frames = [];
  for (let i = 0; i < max; i += 1) {
    await step(page, ms);
    const f = await readFrame(page);
    frames.push(f);
    if (done && done(f)) break;
  }
  return frames;
}

/** The largest share of a move one frame covers (a cut covers all of it in one frame). */
function largestFrameShare(fromU, frames) {
  const total = Math.abs(frames[frames.length - 1].u - fromU);
  let prev = fromU;
  let largest = 0;
  for (const f of frames) {
    largest = Math.max(largest, Math.abs(f.u - prev));
    prev = f.u;
  }
  return { share: total > 0 ? largest / total : 0, total };
}

// ---------------------------------------------------------------------------
// step: a step mid-flight, with the Moon's caption up, moves on with no cut; the caption goes
// ---------------------------------------------------------------------------
async function stepSection(size, fixture) {
  const sec = `step ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture, clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    let f = null;
    for (let i = 0; i < 60; i += 1) {
      await step(page, 250);
      f = await readFrame(page);
      if (shownIds(f).includes("moon")) break;
    }
    await settle(page);
    f = await readFrame(page);
    const moon = f.caps.find((c) => c.id === "moon");
    check(sec, "the Moon's caption is on screen mid-flight when Next is pressed", f.beat === "pullback" && f.phase === "playing" && moon?.shown && moon.opacity >= 0.95, `beat ${f.beat} ${f.phase}, u ${r(f.u, 3)}, moon opacity ${r(moon?.opacity)}`);
    const fromU = f.u;
    await pressNext(page);
    // 4 s of 50 ms frames: beat 3's move to Today and past it.
    const frames = await driveFrames(page, 50, 80);
    const first = frames[0];
    check(sec, "on beat 3's first frame no caption is shown", first.beat === "light" && shownIds(first).length === 0 && visible(first).length === 0, `beat ${first.beat}; shown ${shownIds(first).join() || "none"}`);
    check(sec, "no caption on any later frame", frames.every((x) => shownIds(x).length === 0));
    const { share, total } = largestFrameShare(fromU, frames);
    const s = await state(page);
    check(sec, `no cut: in 50 ms frames, no frame covers more than ${MAX_FRAME_SHARE * 100}% of the move to Today`, frames.length >= 4 && share <= MAX_FRAME_SHARE && Math.abs(s.u - s.todayU) < 1e-3, `largest frame ${r(share * 100, 1)}% of ${r(total, 3)} in track position; ${frames.length} frames; ends u ${r(s.u, 4)}`);
    // In beat 3 on the driven clock a screenshot can hang (seen here): tried, with a short limit.
    const name = `gt02-${size}-${fixture}-after-step`;
    const took = await page
      .screenshot({ path: path.join(SHOTS, `${name}.png`), timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    info(sec, took ? `shot: ${name}.png` : "shot after the step: not taken (the screenshot hung on the driven clock in beat 3)");
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// back: a step back from beat 3 replays beat 2 from Earth
// ---------------------------------------------------------------------------
async function backSection(size, fixture) {
  const sec = `back ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture, clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    await driveFrames(page, 250, 80, (x) => x.beat === "pullback" && x.phase === "waiting");
    await pressNext(page);
    await driveFrames(page, 100, 100, (x) => x.beat === "light" && x.phase === "waiting");
    await page.keyboard.press("ArrowUp");
    // The replay: its 0.8 s leg back to Earth, then the 12 s pull-back, and 2 s past.
    const frames = await driveFrames(page, 100, 150);
    const s = await state(page);
    check(sec, "ArrowUp at beat 3 steps back to beat 2", frames[0]?.beat === "pullback", `first frame beat ${frames[0]?.beat}`);
    const firstAtEarth = frames.findIndex((x) => x.u <= s.earthU + 0.01);
    const way = frames.slice(0, firstAtEarth < 0 ? frames.length : firstAtEarth);
    check(sec, "no caption on the way back to Earth", firstAtEarth > 0 && way.every((x) => shownIds(x).length === 0), `${way.length} frames on the way, u ${way.map((x) => r(x.u, 3)).join(" ")}`);
    check(sec, "the camera went back to Earth", firstAtEarth >= 0, `min u ${r(Math.min(...frames.map((x) => x.u)), 4)} earth ${r(s.earthU, 4)}`);
    const order = [];
    for (const x of frames) {
      const id = shownIds(x)[0];
      if (id && order[order.length - 1] !== id) order.push(id);
    }
    check(sec, "the replay shows Earth, the Moon's orbit, then the closest NEO, and ends at Today", order.join(",") === "earth,moon,today" && Math.abs(s.u - s.todayU) < 1e-3, `${order.join(",")}; u ${r(s.u, 4)}`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// drag: a drag turns the Scene, and it stays turned. Whenever the drag was (during this beat,
// before it, or before a replay), each caption is beside the thing it names (its data-placement
// "beside", within NEAR_PX of the thing as drawn, and the closest NEO's nearer its own marker than
// any other) or on the bottom edge above Skip and Next (its data-placement "bottom-edge").
// ---------------------------------------------------------------------------

/** Drag across the Scene (right of Earth, clear of every panel in beats 1 and 2), turning it, on the driven clock. */
async function dragScene(page) {
  await page.mouse.move(850, 600);
  await page.mouse.down();
  for (let i = 1; i <= 10; i += 1) {
    await page.mouse.move(850 + i * 30, 600);
    await step(page, 16);
  }
  await page.mouse.up();
}

/**
 * Every shown caption in these frames against the rule (read by data-shown: on the driven clock a
 * frame is read before its real-time fade has run). Returns the checks' details.
 */
function ruleOverFrames(sec, frames, what) {
  const problems = new Map();
  const kinds = { beside: 0, "bottom-edge": 0 };
  let farthest = 0;
  let todayFrames = 0;
  for (const x of frames) {
    const caps = x.caps.filter((c) => c.shown && c.drawn);
    for (const c of caps) {
      if (c.placement in kinds) kinds[c.placement] += 1;
      if (c.placement === "beside" && c.thingDist !== null) farthest = Math.max(farthest, c.thingDist);
      if (c.id === "today") todayFrames += 1;
    }
    for (const p of placementProblems(x, "desktop", { allowBottomEdge: true, caps })) problems.set(p, (problems.get(p) ?? 0) + 1);
  }
  check(
    sec,
    `${what}: in every frame each caption is beside the thing it names (data-placement "beside", within ${NEAR_PX} px of it as drawn, nearer its own NEO than any other) or on the bottom edge above Skip (data-placement "bottom-edge"), never over Earth's disc`,
    problems.size === 0 && todayFrames > 0,
    problems.size ? [...problems].map(([k, v]) => `${k} ×${v}`).join("; ") : `${frames.length} frames, ${todayFrames} with the closest NEO's caption; beside ${kinds.beside}, bottom edge ${kinds["bottom-edge"]}; farthest beside ${r(farthest, 1)} px`,
  );
}

function turned(sec, frame) {
  check(sec, "the Scene stays turned (camera azimuth away from the track's)", Math.abs(frame.azimuth) > 0.2, `azimuth ${r(frame.azimuth, 3)} rad`);
}

async function dragSection(fixture) {
  const sec = `drag desktop ${fixture}`;
  const { ctx, page } = await openPage({ size: "desktop", fixture, clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    const before = await driveFrames(page, 250, 12);
    await dragScene(page);
    const frames = await driveFrames(page, 250, 80, (x) => x.beat === "pullback" && x.phase === "waiting");
    ruleOverFrames(sec, [...before, ...frames], "a drag at 3 s");
    await settle(page);
    const end = await readFrame(page);
    turned(sec, end);
    const today = end.caps.find((c) => c.id === "today");
    check(sec, "at the end the closest NEO's caption is shown", today?.shown === true, `placement ${today?.placement}, rect ${today?.rect.map((v) => r(v, 0))}`);
    const moonCaps = frames.map((x) => x.caps.find((c) => c.id === "moon" && c.shown)).filter(Boolean);
    check(sec, "the Moon's caption after the drag keeps one kind of place", new Set(moonCaps.map((c) => c.placement)).size === 1, [...new Set(moonCaps.map((c) => c.placement))].join(","));
    info(sec, `shot: ${await realEndShot("desktop", fixture, `gt02-desktop-${fixture}-after-drag-end`, { dragDuring: true })}; beat ${end.beat} ${end.phase}, u ${r(end.u, 4)}; closest NEO's caption ${today?.placement}`);
  } finally {
    await ctx.close();
  }
}

async function dragBeforeSection(fixture) {
  const sec = `drag-before desktop ${fixture}`;
  const { ctx, page } = await openPage({ size: "desktop", fixture, clock: true });
  try {
    await pauseClock(page);
    // A drag during beat 1, then Next.
    const settled = await driveFrames(page, 100, 100, (x) => x.beat === "intro" && x.phase === "waiting");
    await dragScene(page);
    await driveFrames(page, 100, 10);
    const b = await readFrame(page);
    check(sec, "the drag was in beat 1, and turned the Scene", b.beat === "intro" && Math.abs(b.azimuth) > 0.2, `beat ${b.beat} ${b.phase} (waiting after ${settled.length} frames), azimuth ${r(b.azimuth, 3)} rad`);
    await pressNext(page);
    const frames = await driveFrames(page, 250, 80, (x) => x.beat === "pullback" && x.phase === "waiting");
    ruleOverFrames(sec, frames, "beat 2 after a drag in beat 1");
    await settle(page);
    const end = await readFrame(page);
    turned(sec, end);
    const today = end.caps.find((c) => c.id === "today");
    check(sec, "at the end the closest NEO's caption is shown", today?.shown === true, `placement ${today?.placement}, ${r(today?.thingDist, 1)} px from its marker`);
    info(sec, `shot: ${await realEndShot("desktop", fixture, `gt02-desktop-${fixture}-drag-before-end`, { dragBefore: true })}; closest NEO's caption ${today?.placement}`);
  } finally {
    await ctx.close();
  }
}

async function replaySection(fixture) {
  const sec = `replay desktop ${fixture}`;
  const { ctx, page } = await openPage({ size: "desktop", fixture, clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    await driveFrames(page, 250, 12);
    await dragScene(page);
    await driveFrames(page, 250, 80, (x) => x.beat === "pullback" && x.phase === "waiting");
    await pressNext(page);
    await driveFrames(page, 100, 100, (x) => x.beat === "light" && x.phase === "waiting");
    await page.keyboard.press("ArrowUp");
    const frames = await driveFrames(page, 100, 150);
    check(sec, "ArrowUp at beat 3 replays beat 2", frames[0]?.beat === "pullback", `first frame beat ${frames[0]?.beat}`);
    ruleOverFrames(sec, frames, "the replay after a drag");
    await settle(page);
    const end = await readFrame(page);
    turned(sec, end);
    const today = end.caps.find((c) => c.id === "today");
    check(sec, "at the end of the replay the closest NEO's caption is shown", today?.shown === true, `placement ${today?.placement}, ${r(today?.thingDist, 1)} px from its marker`);
    info(sec, `no shot (the replay is not repeated on the real clock); closest NEO's caption ${today?.placement}`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// sizes: the in-between window sizes, where the Moon's caption had jumped to the bottom edge and back
// ---------------------------------------------------------------------------
async function sizeSection(size, fixture, label = "size") {
  const sec = `${label} ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture, clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    const frames = await driveFrames(page, 250, 80, (x) => x.beat === "pullback" && x.phase === "waiting");
    const compressedFrames = frames.filter((x) => x.compression > COMPRESSED_SHARE).length;
    info(sec, `Distances setting ${frames[0]?.distanceMode}; ${compressedFrames} of ${frames.length} frames drawn compressed (a NEO more than ${COMPRESSED_SHARE * 100}% from its true place)`);
    ruleOverFrames(sec, frames, "the whole beat, unturned");
    const seqs = {};
    for (const id of ["moon", "today"]) {
      const seq = [];
      for (const x of frames) {
        const c = x.caps.find((k) => k.id === id && k.shown);
        if (c && seq[seq.length - 1] !== c.placement) seq.push(c.placement);
      }
      seqs[id] = seq;
      check(sec, `the ${id === "moon" ? "Moon's" : "closest NEO's"} caption keeps one kind of place while it shows (250 ms frames)`, seq.length === 1, seq.join(" → ") || "never shown");
    }
    const today = frames.flatMap((x) => x.caps.filter((c) => c.id === "today" && c.shown && c.drawn));
    info(sec, `the closest NEO's caption: ${seqs.today.join(" → ")}; to its drawn marker ${r(Math.min(...today.map((c) => c.thingDist ?? Infinity)), 1)} to ${r(Math.max(...today.map((c) => c.thingDist ?? -Infinity)), 1)} px`);
    if (label === "compressed") {
      // Where the picture is drawn compressed, no caption says "beside" (its thing is not where the
      // track puts it). The control (1280 by 800, not compressed): the Moon's and the closest
      // NEO's captions are beside their things for their whole showing.
      const besideWhileCompressed = frames.filter((x) => x.compression > COMPRESSED_SHARE).flatMap((x) => x.caps.filter((c) => c.shown && c.drawn && c.placement === "beside").map((c) => `${c.id} at u ${r(x.u, 3)}`));
      if (compressedFrames > 0) {
        check(sec, "in every frame drawn compressed, no shown caption says beside: each is on the bottom edge", besideWhileCompressed.length === 0, besideWhileCompressed.slice(0, 4).join("; ") || `0 of ${compressedFrames} frames`);
      } else {
        check(sec, "the control, not compressed: the Moon's and the closest NEO's captions are beside their things all through", seqs.moon.join() === "beside" && seqs.today.join() === "beside", `moon ${seqs.moon.join(" → ")}, today ${seqs.today.join(" → ")}`);
      }
    }
    if (label === "size") {
      // Where one place round the ring is clear all through, it is beside the ring; it covers no name pill.
      const wantMoon = size === "800x600" && fixture === "close" ? "bottom-edge" : "beside";
      check(sec, `the Moon's caption is ${wantMoon === "beside" ? "beside the ring" : "on the bottom edge (no one place round the ring is clear all through)"} for its whole showing`, seqs.moon.join() === wantMoon, seqs.moon.join(" → "));
      const overPill = [];
      for (const x of frames) {
        const moon = x.caps.find((c) => c.id === "moon" && c.shown && c.drawn);
        if (!moon) continue;
        for (const p of x.pills) if (rectsOverlap(moon.rect, p.rect)) overPill.push(`${p.id} at u ${r(x.u, 3)}`);
      }
      check(sec, "the Moon's caption covers no NEO's name pill on screen", overPill.length === 0, overPill.slice(0, 4).join("; ") || "0");
    }
    await settle(page);
    info(sec, `shot: ${await realEndShot(size, fixture, label === "size" ? `gt02-${size}-${fixture}-end` : `gt02-${label}-${size}-${fixture}-end`)}`);
  } finally {
    await ctx.close();
  }
}

function rectsOverlap(a, b) {
  return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
}

// ---------------------------------------------------------------------------
// moon-steps: where the Moon's caption is, every 50 ms of its showing (not only its kind of place)
// ---------------------------------------------------------------------------
async function moonStepsSection(size, fixture) {
  const sec = `moon-steps ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture, clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    let seen = false;
    const frames = await driveFrames(page, 50, 300, (x) => {
      const m = x.caps.some((c) => c.id === "moon" && c.shown);
      if (m) seen = true;
      return seen && !m;
    });
    const moon = frames.map((x) => ({ u: x.u, c: x.caps.find((k) => k.id === "moon" && k.shown && k.drawn) })).filter((x) => x.c);
    const kinds = [...new Set(moon.map((x) => x.c.placement))];
    let largest = 0;
    let at = "";
    for (let i = 1; i < moon.length; i += 1) {
      const a = moon[i - 1].c.rect;
      const b = moon[i].c.rect;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d > largest) {
        largest = d;
        at = `at u ${r(moon[i].u, 3)}`;
      }
    }
    check(sec, "the Moon's caption, every 50 ms of its showing: one kind of place, and never more than 20 px from one frame to the next", moon.length > 0 && kinds.length === 1 && largest <= 20, `${moon.length} frames, ${kinds.join(" → ") || "never shown"}; largest step ${r(largest, 1)} px ${at}`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// earth-frames: the Earth caption on every 16 ms frame at 800 by 600
// ---------------------------------------------------------------------------
async function earthFramesSection(fixture) {
  const sec = `earth-frames 800x600 ${fixture}`;
  const { ctx, page } = await openPage({ size: "800x600", fixture, clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    const frames = await driveFrames(page, 16, 500, (x) => x.caps.some((c) => c.id === "moon" && c.shown));
    const seq = [];
    for (const x of frames) {
      const c = x.caps.find((k) => k.id === "earth" && k.shown);
      if (!c) continue;
      const kind = c.drawn ? c.placement : "hidden";
      if (seq[seq.length - 1] !== kind) seq.push(kind);
    }
    const shown = seq[0] === "hidden" ? seq.slice(1) : seq;
    check(sec, "the Earth caption on every 16 ms frame: once shown it moves at most once, never hidden again", shown.length >= 1 && shown.length <= 2 && !shown.includes("hidden"), `${seq.join(" → ")} over ${frames.length} frames`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// earth-real: on small windows, on the real clock: when the Earth caption appears, its fade, and
// when the live region reads it
// ---------------------------------------------------------------------------
async function earthRealSection(size, fixture) {
  const sec = `earth-real ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    const pressAt = await now(page);
    await pressNext(page);
    await waitState(page, (s) => s.beat === "pullback", 10_000);
    const t0 = await page.evaluate((p) => window.__tourLog.find((x) => x.t >= p && x.beat === "pullback")?.t ?? null, pressAt);
    await page.waitForTimeout(7000);
    const all = (await samples(page, t0)).filter((x) => x.beat === "pullback");
    const earth = all.map((x) => ({ t: x.t, c: x.caps.find((k) => k.id === "earth") })).filter((x) => x.c);
    const firstVisible = earth.findIndex((x) => x.c.drawn && x.c.opacity > 0.05);
    const tFirst = firstVisible >= 0 ? earth[firstVisible].t : null;
    const gap = firstVisible > 0 ? earth[firstVisible].t - earth[firstVisible - 1].t : firstVisible === 0 ? earth[0].t - t0 : 0;
    // Shown (and read) while not drawn is what made it pop in, read seconds early.
    const shownUndrawn = earth.filter((x) => x.c.shown && !x.c.drawn).length;
    check(sec, "the Earth caption is never shown (or read) while it has no place on screen", shownUndrawn === 0, `${shownUndrawn} of ${earth.length} frames`);
    check(sec, "it first shows within 4 s of the beat's start (the disc and its label leave no clear place before)", tFirst !== null && tFirst - t0 <= 4000 + gap, tFirst === null ? "never" : `${r((tFirst - t0) / 1000, 2)} s (frame gap ${r(gap / 1000, 2)} s)`);
    // Its fade: opacity rises over more than one frame (at least one frame part way).
    const rising = [];
    for (let i = Math.max(firstVisible, 0); i < earth.length && firstVisible >= 0; i += 1) {
      if (!earth[i].c.drawn) break;
      rising.push(r(earth[i].c.opacity, 2));
      if (earth[i].c.opacity >= 0.95) break;
    }
    const prevOpacity = firstVisible > 0 ? earth[firstVisible - 1].c.opacity : 0;
    check(sec, "it fades in: opacity rises over more than one frame, from 0", firstVisible >= 0 && prevOpacity <= 0.05 && rising.length >= 2 && rising[0] < 0.95, `opacities ${rising.join(", ")}; frames ${r(gap / 1000, 2)} s apart`);
    const live = (await page.evaluate(() => window.__live)).filter((x) => x.t >= t0 && x.text.startsWith("Earth"));
    const tLive = live[0]?.t ?? null;
    check(sec, "the live region reads it as it appears: within 250 ms of its first visible frame (and that frame's gap)", tLive !== null && tFirst !== null && Math.abs(tFirst - tLive) <= 250 + gap, tLive === null ? "never read" : `read ${r((tLive - t0) / 1000, 2)} s, first visible ${tFirst === null ? "never" : r((tFirst - t0) / 1000, 2)} s`);
    const lastVisible = earth.findLastIndex((x) => x.c.drawn && x.c.opacity > 0.05);
    info(sec, `on screen ${tFirst === null ? 0 : r((earth[lastVisible].t - tFirst) / 1000, 2)} s`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// long-frame: one long frame (a stall, a background tab) while the closest NEO's caption shows
// ---------------------------------------------------------------------------
async function longFrameSection(size) {
  const sec = `long-frame ${size} far`;
  const { ctx, page } = await openPage({ size, fixture: "far", clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    await driveFrames(page, 250, 60, (x) => x.caps.some((c) => c.id === "today" && c.shown));
    // One frame 2.5 s long, then two ordinary ones, with no input.
    await step(page, 2500);
    await driveFrames(page, 250, 2);
    await settle(page);
    const f = await readFrame(page);
    const today = f.caps.find((c) => c.id === "today" && c.shown);
    const pill = f.pills.find((p) => p.id === "fx-far-1");
    check(sec, "after a long frame the closest NEO's caption is not over its own marker, and placed as the rule says", today && today.thingDist > 0 && placementProblems(f, "desktop", { allowBottomEdge: true, caps: [today] }).length === 0, `placement ${today?.placement}, ${r(today?.thingDist, 1)} px from its marker; ${placementProblems(f, "desktop", { allowBottomEdge: true, caps: today ? [today] : [] }).join("; ")}`);
    check(sec, "and (fixture far 1)'s name pill is on screen", Boolean(pill), f.pills.map((p) => p.id).join(","));
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// earth: the Earth caption every 50 ms on small windows: once shown, it moves at most once and is
// never hidden again
// ---------------------------------------------------------------------------
async function earthSection(size, fixture) {
  const sec = `earth ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture, clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    const frames = await driveFrames(page, 50, 200, (x) => x.caps.some((c) => c.id === "moon" && c.shown));
    const seq = [];
    for (const x of frames) {
      const c = x.caps.find((k) => k.id === "earth" && k.shown);
      if (!c) continue;
      const kind = c.drawn ? c.placement : "hidden";
      if (seq[seq.length - 1] !== kind) seq.push(kind);
    }
    const shown = seq[0] === "hidden" ? seq.slice(1) : seq;
    check(sec, "the Earth caption, sampled every 50 ms: once shown it moves at most once and is never hidden again", shown.length >= 1 && shown.length <= 2 && !shown.includes("hidden"), `${seq.join(" → ")} over ${frames.length} frames`);
    const problems = new Set();
    for (const x of frames) for (const p of placementProblems(x, "desktop", { allowBottomEdge: true, caps: x.caps.filter((c) => c.id === "earth" && c.shown && c.drawn) })) problems.add(p);
    check(sec, "and in every frame it is beside the disc (within 40 px) or on the bottom edge, never over the disc", problems.size === 0, [...problems].slice(0, 4).join("; ") || "0");
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// reduced: a step cuts to the final still frame with the three still lines
// ---------------------------------------------------------------------------
async function reducedSection(size) {
  const sec = `reduced ${size} far`;
  const { ctx, page } = await openPage({ size, fixture: "far", reduced: true });
  try {
    const pressAt = await now(page);
    await pressNext(page);
    await waitState(page, (s) => s.beat === "pullback");
    await page.waitForTimeout(1500);
    const name = await shot(page, `gt02-${size}-far-reduced-beat2`);
    info(sec, `shot: ${name}`);
    const all = await samples(page, pressAt);
    const beat2 = all.filter((x) => x.beat === "pullback");
    const s = await state(page);
    check(sec, "the step cuts to all of Today's NEOs", Math.abs(s.u - s.todayU) < 1e-3 && s.phase === "waiting");
    const last = beat2[beat2.length - 1];
    const shown = shownIds(last);
    check(sec, "Earth, Moon and the closest NEO's captions shown as still lines", shown.join(",") === "earth,moon,today", shown.join(","));
    const anyFade = beat2.some((x) => x.caps.some((c) => c.shown && c.opacity < 0.99));
    check(sec, "nothing fades in", !anyFade);
    const amounts = new Set(beat2.map((x) => x.amount));
    if (size === "desktop") {
      check(sec, "the distance line at that view, the same in every frame", amounts.size === 1 && /km/.test([...amounts][0] ?? ""), [...amounts].join(" | "));
    } else {
      check(sec, "no distance line: the picture is drawn compressed there (the Scene's label says so)", amounts.size === 1 && [...amounts][0] === null, [...amounts].join(" | "));
    }
    const live = (await page.evaluate(() => window.__live)).filter((x) => x.t >= pressAt).map((x) => x.text).filter(Boolean);
    check(sec, "the still lines are read once, together", live.length === 1, live.map((t) => `"${t}"`).join(" | "));
    const overlapsSkip = last.caps.some((c) => c.shown && last.skipRect && c.rect[3] > last.skipRect[1]);
    check(sec, "the still lines sit above Skip and Next", !overlapsSkip);
  } finally {
    await ctx.close();
  }
}

const started = Date.now();
const want = (name) => !ONLY || ONLY.has(name);
/** A section that throws is recorded as failed, and the run goes on. */
async function run(name, fn) {
  try {
    await fn();
  } catch (e) {
    check(name.replace("Section", ""), "the section ran", false, String(e).split("\n")[0].slice(0, 300));
  }
}
try {
  for (const size of ["desktop", "phone"]) {
    for (const fixture of ["far", "close"]) {
      if (want("main")) await run(`mainSection ${[size, fixture].join(" ")}`, () => mainSection(size, fixture));
      if (want("moments")) await run(`momentsSection ${[size, fixture].join(" ")}`, () => momentsSection(size, fixture));
      if (want("step")) await run(`stepSection ${[size, fixture].join(" ")}`, () => stepSection(size, fixture));
      if (want("back")) await run(`backSection ${[size, fixture].join(" ")}`, () => backSection(size, fixture));
    }
  }
  for (const fixture of ["far", "close"]) {
    if (want("drag")) await run(`dragSection ${[fixture].join(" ")}`, () => dragSection(fixture));
    if (want("drag-before")) await run(`dragBeforeSection ${[fixture].join(" ")}`, () => dragBeforeSection(fixture));
    if (want("replay")) await run(`replaySection ${[fixture].join(" ")}`, () => replaySection(fixture));
    for (const size of ["1024x768", "800x600"]) if (want("size")) await run(`sizeSection ${[size, fixture].join(" ")}`, () => sizeSection(size, fixture));
    for (const size of ["700x500", "820x1180-touch", "1180x820-touch", "1024x768-touch", "desktop"]) {
      if (want("compressed")) await run(`compressedSection ${[size, fixture].join(" ")}`, () => sizeSection(size, fixture, "compressed"));
    }
  }
  for (const size of ["1024x768", "800x600"]) if (want("long-frame")) await run(`longFrameSection ${size} far`, () => longFrameSection(size));
  for (const fixture of ["far", "close"]) {
    for (const size of ["800x600", "1024x768"]) if (want("moon-steps")) await run(`moonStepsSection ${size} ${fixture}`, () => moonStepsSection(size, fixture));
    if (want("earth-frames")) await run(`earthFramesSection ${fixture}`, () => earthFramesSection(fixture));
    for (const size of ["700x500", "667x375", "640x360"]) if (want("earth-real")) await run(`earthRealSection ${size} ${fixture}`, () => earthRealSection(size, fixture));
  }
  for (const size of ["700x500", "667x375", "640x360"]) {
    for (const fixture of ["far", "close"]) if (want("earth")) await run(`earthSection ${size} ${fixture}`, () => earthSection(size, fixture));
  }
  if (want("reduced")) {
    await run(`reducedSection ${["desktop"].join(" ")}`, () => reducedSection("desktop"));
    await run(`reducedSection ${["phone"].join(" ")}`, () => reducedSection("phone"));
  }
} catch (e) {
  check("script", "ran to the end", false, String(e).slice(0, 400));
} finally {
  await browser.close();
}
check("page", "no page errors", pageErrors.length === 0, pageErrors.join(" | "));
check("page", "no console warning or error naming getServerSnapshot, on any page load (dev server)", snapshotWarnings.length === 0, snapshotWarnings.slice(0, 3).join(" | "));
out(`TOTAL ${passCount} passed, ${failCount} failed, ${r((Date.now() - started) / 1000, 0)} s`);
fs.writeFileSync(OUTPUT, lines.join("\n") + "\n");
