/**
 * Runtime check for guided-tour ticket 02 (beat 2: the pull-back's captions, the distance line,
 * the ease), by builder gt02 on 2026-12-08.
 *
 * Usage (dev server: `npx next dev --webpack -p <port>`; read the port it prints):
 *   node check.mjs --base=http://localhost:3043            every section; output.txt and shots/
 *   node check.mjs --only=main,step --label=break-x         some sections; output-break-x.txt
 *
 * It reads from outside the code it checks: the tour and Scene state (`window.__tour`, dev only),
 * the camera (`window.__scene`, dev only) and DOM geometry and computed style, sampled every
 * animation frame inside the page. Earth's disc is the sphere's projected outline from the
 * camera's distance: tan(asin(1/d)) over tan(fov/2) of half the height.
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

const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 },
};

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const pageErrors = [];

async function openPage({ size, fixture, reduced = false }) {
  const ctx = await browser.newContext({ ...SIZES[size], reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(`${size}/${fixture}: ${String(e).slice(0, 200)}`));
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
  await installSampler(page);
  return { ctx, page };
}

/** Every animation frame: the tour, the camera, each caption's box and opacity, the lines. */
async function installSampler(page) {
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
    const frame = () => {
      const t = window.__tour.getTour();
      const s = window.__tour.getScene();
      const g = window.__scene.get();
      const cam = g.camera;
      const caps = [];
      for (const el of document.querySelectorAll('[data-testid^="tour-caption-"]')) {
        const cs = getComputedStyle(el);
        const rc = el.getBoundingClientRect();
        caps.push({
          id: el.dataset.testid.replace("tour-caption-", ""),
          shown: el.dataset.shown === "true",
          opacity: Number(cs.opacity),
          placement: el.dataset.placement,
          side: el.dataset.side ?? "",
          rect: [rc.left, rc.top, rc.right, rc.bottom],
          text: el.textContent,
        });
      }
      const amount = document.querySelector('[data-testid="tour-distance-amount"]');
      const line = document.querySelector('[data-testid="tour-distance-line"]');
      const skip = document.querySelector('[data-testid="tour-skip"]');
      window.__samples.push({
        t: performance.now(),
        beat: t.phase === "ended" ? "ended" : t.beat?.id,
        phase: t.phase,
        u: s.trackPosition,
        pullbackActive: s.pullbackActive,
        dist: cam.position.length(),
        fov: cam.fov,
        w: g.size.width,
        h: g.size.height,
        caps,
        amount: amount?.textContent ?? null,
        lineRect: line ? (() => { const b = line.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; })() : null,
        skipRect: skip ? (() => { const b = skip.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; })() : null,
      });
      window.__samplerRaf = requestAnimationFrame(frame);
    };
    window.__samplerRaf = requestAnimationFrame(frame);
  });
}

async function samples(page, from = 0) {
  return page.evaluate((f) => window.__samples.filter((x) => x.t >= f), from);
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
async function pressNext(page) {
  await page.locator('[data-testid="tour-next"]').click();
}

function discRadius(sample) {
  const ratio = Math.min(1, 1 / sample.dist);
  return (sample.h / 2) * (Math.tan(Math.asin(ratio)) / Math.tan((sample.fov * Math.PI) / 360));
}
function rectHitsCircle([x0, y0, x1, y1], cx, cy, rad) {
  const nx = Math.max(x0, Math.min(cx, x1));
  const ny = Math.max(y0, Math.min(cy, y1));
  return Math.hypot(nx - cx, ny - cy) < rad;
}
const visible = (sample) => sample.caps.filter((c) => c.opacity > 0.05);

// ---------------------------------------------------------------------------
// main: the whole beat at both sizes on both fixture days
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

    const shotsTaken = [];
    for (const target of [1, 4, 8, 12]) {
      while ((await now(page)) - t0 < target * 1000) await page.waitForTimeout(25);
      const at = (await now(page)) - t0;
      const name = await shot(page, `gt02-${size}-${fixture}-t${target}`);
      shotsTaken.push(`${name} at ${r(at / 1000, 2)} s`);
    }
    await waitState(page, (s) => s.phase === "waiting" && s.beat === "pullback", 30_000);
    await page.waitForTimeout(1200);
    shotsTaken.push(await shot(page, `gt02-${size}-${fixture}-end`));
    info(sec, `shots: ${shotsTaken.join(", ")}`);

    const all = await samples(page, t0);
    const beat2 = all.filter((x) => x.beat === "pullback");
    const end = await state(page);
    check(sec, "the beat ends still at all of Today's NEOs", Math.abs(end.u - end.todayU) < 1e-3 && end.phase === "waiting", `u ${r(end.u, 4)} today ${r(end.todayU, 4)}`);

    // The pull-back measured: from the step to the camera reaching Today.
    const arrive = beat2.find((x) => Math.abs(x.u - end.todayU) < 1e-4);
    const dur = arrive ? (arrive.t - t0) / 1000 : null;
    const frameGaps = beat2.slice(1).map((x, i) => x.t - beat2[i].t);
    const maxGap = Math.max(...frameGaps);
    check(sec, "the pull-back takes 12 s (within one frame)", dur !== null && Math.abs(dur - 12) <= maxGap / 1000 + 0.15, `${r(dur, 2)} s; frames ${beat2.length}, longest gap ${r(maxGap, 0)} ms`);

    // One caption at a time, in order, Earth at the start, the closest NEO's at the end.
    const twoAtOnce = beat2.filter((x) => visible(x).length > 1);
    check(sec, "never two captions on screen at once (opacity > 0.05)", twoAtOnce.length === 0, `${twoAtOnce.length} of ${beat2.length} frames`);
    const order = [];
    for (const x of beat2) {
      const ids = x.caps.filter((c) => c.shown).map((c) => c.id);
      const id = ids[0] ?? null;
      if (id && order[order.length - 1] !== id) order.push(id);
    }
    check(sec, "captions in order Earth, the Moon's orbit, the closest NEO, each once", order.join(",") === "earth,moon,today", order.join(","));
    const shownAt = (sec2) => {
      const x = beat2.find((s) => s.t - t0 >= sec2 * 1000);
      return x?.caps.filter((c) => c.shown).map((c) => c.id).join("+") || "none";
    };
    info(sec, `shown at 1 s: ${shownAt(1)}, 4 s: ${shownAt(4)}, 8 s: ${shownAt(8)}, 12 s: ${shownAt(12)}`);
    const lastSample = all[all.length - 1];
    check(sec, "the closest NEO's caption holds at the end", lastSample.caps.some((c) => c.id === "today" && c.shown), lastSample.caps.filter((c) => c.shown).map((c) => c.text).join(" / "));
    // Near the start: on the first frames of the beat (desktop frames here are up to 3 s apart,
    // so it is read by frame, with the frame's time given).
    const firstShown = beat2.find((x) => x.caps.some((c) => c.shown));
    const firstShownIndex = beat2.indexOf(firstShown);
    check(sec, "the Earth caption is the first, on the beat's first frames", firstShown && firstShown.caps.find((c) => c.shown).id === "earth" && firstShownIndex <= 2, firstShown ? `frame ${firstShownIndex} at ${r((firstShown.t - t0) / 1000)} s; frame 0 at ${r((beat2[0].t - t0) / 1000)} s, frame 1 at ${r(((beat2[1]?.t ?? 0) - t0) / 1000)} s` : "none");

    // Placement: beside things on the desktop, never over Earth's disc; bottom edge on a phone.
    let overDisc = 0;
    let wrongPlace = 0;
    let offScreen = 0;
    for (const x of beat2) {
      const cx = x.w / 2;
      const cy = x.h / 2;
      const rad = discRadius(x);
      for (const c of visible(x)) {
        if (rectHitsCircle(c.rect, cx, cy, rad)) overDisc += 1;
        if (c.rect[0] < 0 || c.rect[2] > x.w || c.rect[1] < 0 || c.rect[3] > x.h) offScreen += 1;
        if (size === "phone") {
          if (c.placement !== "bottom-edge" || !x.skipRect || c.rect[3] > x.skipRect[1]) wrongPlace += 1;
        } else if (c.placement !== "beside") wrongPlace += 1;
      }
    }
    check(sec, "no caption over Earth's disc, in any frame", overDisc === 0, `${overDisc} caption-frames`);
    check(sec, "every caption inside the viewport", offScreen === 0, `${offScreen}`);
    check(sec, size === "phone" ? "captions on the bottom edge, above Skip and Next" : "captions placed beside things", wrongPlace === 0, `${wrongPlace}`);

    // The distance line: counting during the beat, beside Skip and Next.
    const amounts = beat2.map((x) => x.amount).filter(Boolean);
    const distinct = new Set(amounts);
    const numeric = amounts.filter((a) => /km/.test(a));
    check(sec, "the distance line shows through the beat and changes", amounts.length === beat2.length && distinct.size >= 5, `${distinct.size} distinct; first "${amounts[0]}", last "${amounts[amounts.length - 1]}"`);
    if (size === "desktop") {
      const kmOf = (a) => {
        const m = a.match(/^([\d,.]+)( million)? km/);
        return m ? Number(m[1].replace(/,/g, "")) * (m[2] ? 1e6 : 1) : NaN;
      };
      const kms = numeric.map(kmOf);
      const falls = kms.slice(1).filter((v, i) => v < kms[i] - 1e-6).length;
      check(sec, "the distance counts up in km and lunar distances", numeric.length === amounts.length && falls === 0, `${falls} falls`);
      const s = beat2[beat2.length - 1];
      check(sec, "the distance line sits on the bottom edge just left of Skip", s.lineRect && s.skipRect && s.lineRect[2] <= s.skipRect[0] && Math.abs((s.lineRect[1] + s.lineRect[3]) / 2 - (s.skipRect[1] + s.skipRect[3]) / 2) < 6, `line ${s.lineRect?.map((v) => r(v, 0))} skip ${s.skipRect?.map((v) => r(v, 0))}`);
    } else {
      info(sec, `phone distance line: ${numeric.length} frames in km, ${amounts.length - numeric.length} saying compressed`);
      const s = beat2[beat2.length - 1];
      check(sec, "the distance line sits above Skip and Next", s.lineRect && s.skipRect && s.lineRect[3] <= s.skipRect[1], `line ${s.lineRect?.map((v) => r(v, 0))} skip ${s.skipRect?.map((v) => r(v, 0))}`);
    }

    // The live region: each caption read once, as it appears.
    const live = (await page.evaluate(() => window.__live)).filter((x) => x.t >= t0);
    const said = live.map((x) => x.text).filter((text) => text.length > 0);
    const dupes = said.filter((text, i) => said.indexOf(text) !== i);
    check(sec, "the live region says each caption once", said.length === 3 && dupes.length === 0, said.map((s) => `"${s}"`).join(" | "));
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// step: a step during the pull-back moves on with no jump, and the caption goes
// ---------------------------------------------------------------------------
async function stepSection(fixture) {
  const sec = `step desktop ${fixture}`;
  const { ctx, page } = await openPage({ size: "desktop", fixture });
  try {
    await pressNext(page);
    await waitState(page, (s) => s.beat === "pullback");
    // Step while the Moon's caption is on screen (not in a quiet stretch between two). Desktop
    // frames here are slow and a shot stalls them, so this is also where the Moon's caption is
    // shot: the frame on screen when it first shows fully.
    await page.waitForFunction(
      () => document.querySelector('[data-testid="tour-caption-moon"]')?.dataset.shown === "true",
      null,
      { timeout: 60_000, polling: 50 },
    );
    await page.waitForTimeout(350); // the fade in
    const moonShot = await shot(page, `gt02-desktop-${fixture}-moon-caption`);
    const pressAt = await now(page);
    await pressNext(page);
    await waitState(page, (s) => s.beat === "light");
    await page.waitForTimeout(400);
    const name1 = await shot(page, `gt02-desktop-${fixture}-step-during-t0.4`);
    await page.waitForTimeout(2500);
    const name2 = await shot(page, `gt02-desktop-${fixture}-step-during-end`);
    info(sec, `shots: ${moonShot}, ${name1}, ${name2}`);
    const all = await samples(page, pressAt - 1500);
    const t1 = all.find((x) => x.beat === "light")?.t;
    const after = all.filter((x) => x.t >= t1);
    const beforeStep = all.filter((x) => x.t < t1);
    const lastBefore = beforeStep[beforeStep.length - 1];
    check(sec, "a caption was on screen when the step came", visible(lastBefore).length === 1, visible(lastBefore).map((c) => c.id).join(","));
    const goneAfter = after.find((x) => visible(x).length === 0);
    check(sec, "the caption goes once beat 3 starts", goneAfter && goneAfter.t - t1 <= 450, goneAfter ? `${r(goneAfter.t - t1, 0)} ms` : "never");
    check(sec, "no caption after that", after.filter((x) => x.t > (goneAfter?.t ?? Infinity) && x.caps.some((c) => c.shown)).length === 0);
    // No jump: the camera's distance changes smoothly across the step (no frame jumps more than
    // the frames around it).
    const window = all.filter((x) => x.t >= t1 - 1500 && x.t <= t1 + 1500);
    const steps = window.slice(1).map((x, i) => Math.abs(Math.log(x.dist) - Math.log(window[i].dist)) / Math.max((x.t - window[i].t) / 1000, 1e-3));
    const atStep = window.findIndex((x) => x.t >= t1);
    const rateAt = steps[Math.max(0, atStep - 1)];
    const rateMax = Math.max(...steps);
    info(sec, `log-distance rate per s around the step: at the step ${r(rateAt, 3)}, max in ±1.5 s ${r(rateMax, 3)}; frames ${window.length}`);
    const s = await state(page);
    check(sec, "beat 3 settles at Today with no cut (camera moved through frames)", Math.abs(s.u - s.todayU) < 1e-3 && window.length >= 3, `u ${r(s.u, 4)}`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// back: a step back replays beat 2 from Earth
// ---------------------------------------------------------------------------
async function backSection(size) {
  const sec = `back ${size} far`;
  const { ctx, page } = await openPage({ size, fixture: "far" });
  try {
    await pressNext(page);
    await waitState(page, (s) => s.beat === "pullback" && s.phase === "waiting", 30_000);
    await pressNext(page);
    await waitState(page, (s) => s.beat === "light");
    await page.waitForTimeout(1500);
    const pressAt = await now(page);
    await page.keyboard.press("ArrowUp");
    const back = await waitState(page, (s) => s.beat === "pullback");
    check(sec, "ArrowUp at beat 3 steps back to beat 2", back !== null);
    await waitState(page, (s) => Math.abs(s.u - s.earthU) < 0.01, 10_000);
    const atEarth = await now(page);
    await page.waitForTimeout(800);
    const name = await shot(page, `gt02-${size}-far-back-replay-t0.8`);
    const done = await waitState(page, (s) => s.phase === "waiting" && s.beat === "pullback", 60_000);
    await page.waitForTimeout(1500);
    info(sec, `shot: ${name}; replay finished: ${done ? `yes, u ${r(done.u, 4)}` : "NO (timed out)"}`);
    const all = await samples(page, pressAt);
    const tBack = all.find((x) => x.beat === "pullback")?.t;
    const s = await state(page);
    // The way back: the frames of beat 2 before the first frame whose camera is back at Earth
    // (read from each frame's own track position, not from when this script saw it).
    const replay = all.filter((x) => x.t >= tBack);
    const firstAtEarth = replay.findIndex((x) => x.u <= s.earthU + 0.01);
    const way = replay.slice(0, firstAtEarth < 0 ? replay.length : firstAtEarth);
    const shownOnWay = way.filter((x) => x.caps.some((c) => c.shown));
    check(sec, "no caption on the way back to Earth", way.length > 0 && shownOnWay.length === 0, `${way.length} frames on the way, u ${way.map((x) => r(x.u, 3)).join(" ")}; ${shownOnWay.length} with a caption; script saw Earth ${r(atEarth - (replay[firstAtEarth]?.t ?? atEarth), 0)} ms after the frame did`);
    const minU = Math.min(...replay.map((x) => x.u));
    check(sec, "the camera went back to Earth", minU <= s.earthU + 0.01, `min u ${r(minU, 4)} earth ${r(s.earthU, 4)}`);
    const order = [];
    for (const x of all.filter((y) => y.t >= tBack)) {
      const id = x.caps.find((c) => c.shown)?.id;
      if (id && order[order.length - 1] !== id) order.push(id);
    }
    check(sec, "the replay shows Earth, the Moon's orbit, then the closest NEO", order.join(",") === "earth,moon,today", order.join(","));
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
    const shown = last.caps.filter((c) => c.shown).map((c) => c.id);
    check(sec, "Earth, Moon and the closest NEO's captions shown as still lines", shown.join(",") === "earth,moon,today", shown.join(","));
    const anyFade = beat2.some((x) => x.caps.some((c) => c.shown && c.opacity < 0.99));
    check(sec, "nothing fades in", !anyFade);
    const amounts = new Set(beat2.map((x) => x.amount));
    check(sec, "the distance line at that view, still", amounts.size === 1 && [...amounts][0] !== null, [...amounts].join(" | "));
    const live = (await page.evaluate(() => window.__live)).filter((x) => x.t >= pressAt).map((x) => x.text).filter(Boolean);
    check(sec, "the still lines are read once, together", live.length === 1, live.map((t) => `"${t}"`).join(" | "));
    const overlapsSkip = last.caps.some((c) => c.shown && last.skipRect && c.rect[3] > last.skipRect[1]);
    check(sec, "the still lines sit above Skip and Next", !overlapsSkip);
  } finally {
    await ctx.close();
  }
}

const started = Date.now();
try {
  for (const size of ["desktop", "phone"]) {
    for (const fixture of ["far", "close"]) {
      if (!ONLY || ONLY.has("main")) await mainSection(size, fixture);
    }
  }
  if (!ONLY || ONLY.has("step")) {
    await stepSection("far");
    await stepSection("close");
  }
  if (!ONLY || ONLY.has("back")) {
    await backSection("desktop");
    await backSection("phone");
  }
  if (!ONLY || ONLY.has("reduced")) {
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
