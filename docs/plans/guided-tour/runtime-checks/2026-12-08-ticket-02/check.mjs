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

const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 },
};

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const pageErrors = [];

async function openPage({ size, fixture, reduced = false, clock = false }) {
  const ctx = await browser.newContext({ ...SIZES[size], reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(`${size}/${fixture}: ${String(e).slice(0, 200)}`));
  if (clock) await page.clock.install();
  await page.goto(`${BASE}/?fixture=${fixture}`, { waitUntil: "domcontentloaded" });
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
      const R = s.track.moonOrbitRadius;
      for (let i = 0; i < 180; i += 1) {
        const a = (i / 180) * Math.PI * 2;
        const p = proj(R * Math.cos(a), 0, R * Math.sin(a));
        if (p.front) ring.push(p);
      }
      let closestStop = null;
      for (const stop of s.track.neoStops) if (!closestStop || stop.neoDistance < closestStop.neoDistance) closestStop = stop;
      const neo = closestStop ? proj(closestStop.neoCenter.x, closestStop.neoCenter.y, closestStop.neoCenter.z) : null;
      const caps = [];
      for (const el of document.querySelectorAll('[data-testid^="tour-caption-"]')) {
        const cs = getComputedStyle(el);
        const rc = el.getBoundingClientRect();
        const rect = [rc.left, rc.top, rc.right, rc.bottom];
        const id = el.dataset.testid.replace("tour-caption-", "");
        let thingDist = null;
        if (id === "earth") thingDist = Math.max(0, rectToPoint(rect, earth) - discR);
        else if (id === "moon") thingDist = ring.length ? Math.min(...ring.map((p) => rectToPoint(rect, p))) : null;
        else if (id === "today" && neo) thingDist = rectToPoint(rect, neo);
        caps.push({
          id,
          shown: el.dataset.shown === "true",
          opacity: Number(cs.opacity),
          drawn: cs.visibility !== "hidden",
          placement: el.dataset.placement,
          rect,
          text: el.textContent,
          thingDist,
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
/** Next, pressed without Playwright's actionability waits (they need animation frames). */
async function pressNext(page) {
  await page.evaluate(() => document.querySelector('[data-testid="tour-next"]').click());
}
/** Pause the page's clock now; `step(ms)` then moves it on and fires one frame. */
async function pauseClock(page) {
  const at = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(at + 20);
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
function placementProblems(frame, size) {
  const problems = [];
  for (const c of visible(frame)) {
    if (rectHitsCircle(c.rect, frame.earth.x, frame.earth.y, frame.discR)) problems.push(`${c.id} over Earth's disc`);
    if (c.rect[0] < 0 || c.rect[2] > frame.w || c.rect[1] < 0 || c.rect[3] > frame.h) problems.push(`${c.id} off screen`);
    if (size === "phone") {
      if (c.placement !== "bottom-edge") problems.push(`${c.id} placement ${c.placement}`);
      if (!frame.skipRect || c.rect[3] > frame.skipRect[1]) problems.push(`${c.id} not above Skip`);
    } else {
      if (c.placement !== "beside") problems.push(`${c.id} placement ${c.placement}`);
      if (c.thingDist === null || c.thingDist > NEAR_PX) problems.push(`${c.id} ${r(c.thingDist, 0)} px from its thing (${c.shown ? "shown" : "fading out"}, opacity ${r(c.opacity)}, u ${r(frame.u, 3)})`);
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
      const s = beat2[beat2.length - 1];
      check(sec, "the distance line sits on the bottom edge just left of Skip", s.lineRect && s.skipRect && s.lineRect[2] <= s.skipRect[0] && Math.abs((s.lineRect[1] + s.lineRect[3]) / 2 - (s.skipRect[1] + s.skipRect[3]) / 2) < 6, `line ${s.lineRect?.map((v) => r(v, 0))} skip ${s.skipRect?.map((v) => r(v, 0))}`);
    } else {
      const withLine = beat2.filter((x) => x.lineRect);
      const saysCompressed = beat2.filter((x) => x.amount && /compressed/i.test(x.amount));
      check(sec, "the distance line never says \"compressed\" (the Scene's label says it)", saysCompressed.length === 0, `${saysCompressed.length} frames`);
      check(sec, "while it shows, it counts in km and is one row above Skip and Next", withLine.length > 0 && withLine.every((x) => /km/.test(x.amount) && x.lineRect[3] - x.lineRect[1] <= 20 && x.lineRect[3] <= x.skipRect[1] && x.lineRect[0] >= 0 && x.lineRect[2] <= x.w), `${withLine.length} frames with the line (heights ${[...new Set(withLine.map((x) => r(x.lineRect[3] - x.lineRect[1], 0)))].join(",")} px), then none while compressed: ${beat2.length - withLine.length} frames`);
    }

    const live = (await page.evaluate(() => window.__live)).filter((x) => x.t >= t0);
    const said = live.map((x) => x.text).filter((text) => text.length > 0);
    const dupes = said.filter((text, i) => said.indexOf(text) !== i);
    check(sec, "the live region says each caption once", said.length === 3 && dupes.length === 0, said.map((s) => `"${s}"`).join(" | "));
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
// drag: a drag during the beat sends the closest NEO's caption to the bottom edge
// ---------------------------------------------------------------------------
async function dragSection(fixture) {
  const sec = `drag desktop ${fixture}`;
  const { ctx, page } = await openPage({ size: "desktop", fixture, clock: true });
  try {
    await pauseClock(page);
    await pressNext(page);
    await driveFrames(page, 250, 12);
    // Drag across the Scene (left of Earth, clear of every panel), turning it.
    await page.mouse.move(250, 600);
    await page.mouse.down();
    for (let i = 1; i <= 10; i += 1) {
      await page.mouse.move(250 + i * 30, 600);
      await step(page, 16);
    }
    await page.mouse.up();
    const frames = await driveFrames(page, 250, 80, (x) => x.beat === "pullback" && x.phase === "waiting");
    await settle(page);
    const end = await readFrame(page);
    const today = end.caps.find((c) => c.id === "today");
    check(sec, "after the drag the closest NEO's caption shows on the bottom edge, above Skip and Next", today?.shown && today.placement === "bottom-edge" && end.skipRect && today.rect[3] <= end.skipRect[1] && !rectHitsCircle(today.rect, end.earth.x, end.earth.y, end.discR), `shown ${today?.shown}, placement ${today?.placement}, rect ${today?.rect.map((v) => r(v, 0))}`);
    // Read by data-shown: on the driven clock a frame is read before its real-time fade has run.
    const moonCaps = frames.map((x) => x.caps.find((c) => c.id === "moon" && c.shown)).filter(Boolean);
    const moonOff = moonCaps.filter((c) => c.placement !== "beside" || c.thingDist === null || c.thingDist > NEAR_PX);
    check(sec, `the Moon's caption after the drag is still beside the ring (within ${NEAR_PX} px, measured)`, moonCaps.length > 0 && moonOff.length === 0, `${moonCaps.length} frames; farthest ${r(Math.max(...moonCaps.map((c) => c.thingDist ?? Infinity)), 1)} px; ${moonOff.length} off`);
    info(sec, `shot: ${await shot(page, `gt02-desktop-${fixture}-after-drag-end`)}; beat ${end.beat} ${end.phase}, u ${r(end.u, 4)}`);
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
try {
  for (const size of ["desktop", "phone"]) {
    for (const fixture of ["far", "close"]) {
      if (want("main")) await mainSection(size, fixture);
      if (want("moments")) await momentsSection(size, fixture);
      if (want("step")) await stepSection(size, fixture);
      if (want("back")) await backSection(size, fixture);
    }
  }
  if (want("drag")) {
    await dragSection("far");
    await dragSection("close");
  }
  if (want("reduced")) {
    await reducedSection("desktop");
    await reducedSection("phone");
  }
} catch (e) {
  check("script", "ran to the end", false, String(e).slice(0, 400));
} finally {
  await browser.close();
}
check("page", "no page errors", pageErrors.length === 0, pageErrors.join(" | "));
out(`TOTAL ${passCount} passed, ${failCount} failed, ${r((Date.now() - started) / 1000, 0)} s`);
fs.writeFileSync(OUTPUT, lines.join("\n") + "\n");
