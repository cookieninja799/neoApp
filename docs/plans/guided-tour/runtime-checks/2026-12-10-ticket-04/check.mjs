/**
 * Runtime check for guided-tour ticket 04 (beat 3: light crosses the rings while the camera holds
 * still), 2026-12-10.
 *
 * Usage (dev server: `npx next dev --webpack -p 3000`):
 *   node check.mjs --label run1                    every section; output-run1.txt and shots/run1/
 *   node check.mjs --label x --only=beat3,free     some sections (beat3, camera is part of beat3,
 *                                                  fps, free, reduced, live)
 *   --base=http://localhost:3000 (default)
 *
 * Everything is read from outside the code: `window.__tour` (getTour, getScene, subscribe), the
 * scene (`window.__scene.get()`, dev only: camera, the mesh "ruler-pulse"), and the DOM. The ruler's
 * own state is not on window, so the light's start is taken from the clock line changing.
 * The real clock is used throughout; headless Chromium here renders with software WebGL
 * (SwiftShader), so frame rates are not a device's.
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
  process.argv.slice(2).map((a, i, all) => {
    if (!a.startsWith("--")) return [`_${i}`, a];
    const [k, ...v] = a.replace(/^--/, "").split("=");
    if (v.length === 0 && all[i + 1] && !all[i + 1].startsWith("--")) return [k, all[i + 1]];
    return [k, v.join("=") || "1"];
  }),
);
const BASE = args.base ?? "http://localhost:3000";
const LABEL = args.label ?? "run";
const ONLY = args.only ? new Set(args.only.split(",")) : null;
const SHOTS = path.join(HERE, "shots", LABEL);
const OUTPUT = path.join(HERE, `output-${LABEL}.txt`);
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
const FIXTURES = args.fixtures ? args.fixtures.split(",") : ["far", "close"];
const SIZE_LIST = args.sizes ? args.sizes.split(",") : ["desktop", "phone"];
// run3b: why is a ring label hidden? Class list, transform, width, plus scene facts and camera.
async function ringDiag(page, sec, when) {
  const d = await page.evaluate(() => {
    const labels = [...document.querySelectorAll('[data-testid^="ruler-ring-label-"]')].map((el) => ({
      id: el.getAttribute("data-testid"),
      classes: [...el.classList].join(" "),
      transform: el.style.transform,
      offsetWidth: el.offsetWidth,
      text: el.textContent,
    }));
    const s = window.__tour?.getScene?.() ?? {};
    const g = window.__scene?.get?.();
    return {
      labels,
      distanceMode: s.distanceMode,
      trackPosition: s.trackPosition,
      canvas: g ? { w: g.size.width, h: g.size.height } : null,
      cam: g ? [g.camera.position.x, g.camera.position.y, g.camera.position.z].map((v) => Math.round(v * 100) / 100) : null,
      fov: g?.camera?.fov,
      beat: window.__tour?.getTour?.().beat?.id,
    };
  });
  for (const l of d.labels) {
    const state = /\bhidden\b/.test(l.classes) ? "(a) hidden" : /\bopacity-0\b/.test(l.classes) ? "(b) opacity-0" : "(c) visible";
    info(sec, `RINGDIAG ${when} ${l.id}: ${state}; class "${l.classes}"; transform "${l.transform}"; offsetWidth ${l.offsetWidth}`);
  }
  info(sec, `RINGDIAG ${when} scene: distanceMode ${d.distanceMode}, trackPosition ${d.trackPosition}, beat ${d.beat}, canvas ${JSON.stringify(d.canvas)}, camera ${JSON.stringify(d.cam)}, fov ${d.fov}`);
}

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
  // Beat 1 steps on by itself after 5 s unless the visitor does something: disarm it as 02's check does.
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
      { timeout: 120_000, polling: 20 },
    )
    .then((h) => h.jsonValue());
  if (opened.late) {
    await ctx.close();
    throw new Error(`page opened past beat 1 (in ${opened.beat})`);
  }
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.waitForFunction(() => Boolean(window.__tour && window.__scene && window.__tour.getScene().track), null, { timeout: 120_000 });
  await page.waitForFunction((id) => Boolean(document.querySelector(`[data-testid="neo-label-${id}"]`)), `fx-${fixture}-1`, { timeout: 90_000 });
  await page.waitForTimeout(500);
  await installReader(page);
  return { ctx, page };
}

/** In-page reader: `__read()` (DOM, scene, camera) and a per-frame sampler of the clock and frames. */
async function installReader(page) {
  await page.evaluate(() => {
    window.__frames = [];
    window.__clockLog = [];
    window.__tourLog = [];
    window.__live = [];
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
    const box = (el) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return [b.left, b.top, b.right, b.bottom];
    };
    const drawn = (el) => {
      const cs = getComputedStyle(el);
      const b = el.getBoundingClientRect();
      return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0.05 && b.width > 0 && b.height > 0;
    };
    const lineCount = (el) => {
      if (!el) return null;
      const lh = parseFloat(getComputedStyle(el).lineHeight);
      return Math.round(el.getBoundingClientRect().height / (Number.isFinite(lh) ? lh : 16));
    };
    window.__read = () => {
      const t = window.__tour.getTour();
      const s = window.__tour.getScene();
      const g = window.__scene.get();
      const cam = g.camera;
      const pulse = g.scene.getObjectByName("ruler-pulse");
      let pulseInfo = { exists: false };
      if (pulse) {
        let vis = true;
        for (let o = pulse; o; o = o.parent) if (!o.visible) vis = false;
        const uni = {};
        for (const [k, v] of Object.entries(pulse.material?.uniforms ?? {})) if (typeof v.value === "number") uni[k] = Number(v.value.toFixed(4));
        const wp = pulse.getWorldPosition(cam.position.clone());
        const v = wp.clone().project(cam);
        pulseInfo = { exists: true, visible: vis, scaleX: Number(pulse.scale.x.toFixed(4)), uniforms: uni, screen: [((v.x + 1) / 2) * g.size.width, ((1 - v.y) / 2) * g.size.height] };
      }
      const earth = cam.position.clone().set(0, 0, 0).project(cam);
      const clock = document.querySelector('[data-testid="tour-light-clock"]');
      const clockAmount = document.querySelector('[data-testid="tour-light-clock-amount"]');
      const arrivals = [];
      for (const el of document.querySelectorAll('[data-testid^="ruler-arrival-"]')) {
        const id = el.dataset.testid;
        if (id.startsWith("ruler-arrival-words-")) continue;
        const words = el.querySelector(`[data-testid="ruler-arrival-words-${id.replace("ruler-arrival-", "")}"]`) ?? el;
        const cs = getComputedStyle(el);
        arrivals.push({
          id: id.replace("ruler-arrival-", ""),
          hiddenClass: el.classList.contains("hidden"),
          display: cs.display,
          drawn: drawn(el),
          lit: el.dataset.lit ?? words.dataset.lit ?? null,
          text: words.textContent,
          rect: box(el),
        });
      }
      const rings = [...document.querySelectorAll('[data-testid^="ruler-ring-label-"]')].map((el) => ({
        id: el.dataset.testid.replace("ruler-ring-label-", ""),
        text: el.textContent,
        hiddenClass: el.classList.contains("hidden"),
        drawn: drawn(el),
        rect: box(el),
      }));
      const cap = document.querySelector('[data-testid="tour-caption-light"]');
      const pills = [...document.querySelectorAll('[data-testid^="neo-label-"]')].filter(drawn).map((el) => ({ id: el.dataset.testid.replace("neo-label-", ""), rect: box(el) }));
      const compressed = document.querySelector('[data-testid="tour-compressed-label"]');
      return {
        t: performance.now(),
        beat: t.phase === "ended" ? "ended" : t.beat?.id,
        phase: t.phase,
        u: s.trackPosition,
        distanceMode: s.distanceMode,
        cam: [cam.position.x, cam.position.y, cam.position.z, cam.quaternion.x, cam.quaternion.y, cam.quaternion.z, cam.quaternion.w],
        w: g.size.width,
        h: g.size.height,
        earth: [((earth.x + 1) / 2) * g.size.width, ((1 - earth.y) / 2) * g.size.height],
        pulse: pulseInfo,
        clock: clock ? { text: clock.textContent, amount: clockAmount?.textContent ?? null, drawn: drawn(clock), rect: box(clock), lines: lineCount(clock) } : null,
        arrivals,
        rings,
        caption: cap
          ? { text: cap.textContent, placement: cap.dataset.placement ?? null, shown: cap.dataset.shown ?? null, drawn: drawn(cap), opacity: Number(getComputedStyle(cap).opacity), rect: box(cap), lines: lineCount(cap) }
          : null,
        liveText: live?.textContent ?? null,
        compressedLabel: compressed ? { drawn: drawn(compressed), text: compressed.textContent } : null,
        pills,
        skipRect: box(document.querySelector('[data-testid="tour-skip"]')),
        nextRect: box(document.querySelector('[data-testid="tour-next"]')),
      };
    };
    // Sampler: every animation frame's time; the clock text when it changes.
    let last = null;
    const frame = () => {
      const now = performance.now();
      window.__frames.push(now);
      const el = document.querySelector('[data-testid="tour-light-clock"]');
      const text = el ? el.textContent : null;
      if (text !== last) {
        last = text;
        window.__clockLog.push({ t: now, text, beat: window.__tour.getTour().beat?.id });
      }
      window.__raf = requestAnimationFrame(frame);
    };
    window.__raf = requestAnimationFrame(frame);
  });
}

const read = (page) => page.evaluate(() => window.__read());
const nowOf = (page) => page.evaluate(() => performance.now());
async function pressNext(page) {
  await page.evaluate(() => document.querySelector('[data-testid="tour-next"]').click());
}
async function tourState(page) {
  return page.evaluate(() => {
    const t = window.__tour.getTour();
    return { beat: t.phase === "ended" ? "ended" : t.beat?.id, phase: t.phase, u: window.__tour.getScene().trackPosition };
  });
}
async function waitState(page, pred, timeoutMs = 60_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const s = await tourState(page);
    if (pred(s)) return s;
    await page.waitForTimeout(50);
  }
  return null;
}
async function shot(page, name) {
  try {
    await page.screenshot({ path: path.join(SHOTS, `${name}.png`), timeout: 30_000 });
    return `${name}.png`;
  } catch {
    return `${name}.png (NOT TAKEN: screenshot timed out)`;
  }
}
async function waitUntil(page, absT) {
  await page.waitForFunction((t) => performance.now() >= t, absT, { polling: 30, timeout: 120_000 });
}
const rectsOverlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** From opening to the light running: step to beat 2, wait out the pull-back, step into beat 3. */
async function intoBeat3(page) {
  await pressNext(page);
  await waitState(page, (s) => s.beat === "pullback" && s.phase === "waiting", 90_000);
  await page.waitForTimeout(500);
  const stepAt = await nowOf(page);
  await pressNext(page);
  await waitState(page, (s) => s.beat === "light", 10_000);
  return stepAt;
}
/** When the clock first moves (the light leaves): the first clock text after the step that differs from the first one seen. */
async function waitLightStart(page, stepAt, timeoutMs = 90_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const log = await page.evaluate((s) => window.__clockLog.filter((x) => x.t >= s && x.beat === "light" && x.text !== null), stepAt);
    if (log.length >= 2) return { firstSeen: log[0], moved: log[1] };
    await page.waitForTimeout(40);
  }
  return null;
}

function describe(f) {
  const arr = f.arrivals.map((a) => `${a.id}:${a.drawn ? "SHOWN" : "hidden"}${a.drawn ? ` "${a.text}"${a.lit === "true" ? " (lit)" : ""}` : ""}`).join("; ");
  const ring = f.rings.map((x) => `${x.id}:${x.drawn ? `"${x.text}"` : "hidden"}`).join("; ");
  const cap = f.caption ? `${f.caption.drawn ? "shown" : "hidden"} placement=${f.caption.placement} lines=${f.caption.lines} "${f.caption.text}"` : "none";
  return [
    `clock ${f.clock ? `"${f.clock.text}" (amount "${f.clock.amount}", ${f.clock.drawn ? "drawn" : "not drawn"}, lines ${f.clock.lines})` : "none"}`,
    `arrivals [${arr}]`,
    `ring labels [${ring}]`,
    `jet caption ${cap}`,
    `compressed label ${f.compressedLabel ? (f.compressedLabel.drawn ? `shown "${f.compressedLabel.text}"` : "hidden") : "absent"}`,
    `pulse ${f.pulse.exists ? `${f.pulse.visible ? "visible" : "NOT visible"} scale ${f.pulse.scaleX} uniforms ${JSON.stringify(f.pulse.uniforms)} screen ${f.pulse.screen.map((v) => r(v, 0))}` : "no mesh"}`,
  ].join("; ");
}
function collisions(f) {
  const boxes = [];
  for (const a of f.arrivals) if (a.drawn) boxes.push([`arrival ${a.id}`, a.rect]);
  for (const a of f.rings) if (a.drawn) boxes.push([`ring ${a.id}`, a.rect]);
  if (f.caption?.drawn) boxes.push(["jet caption", f.caption.rect]);
  if (f.clock?.drawn) boxes.push(["clock", f.clock.rect]);
  for (const p of f.pills) boxes.push([`pill ${p.id}`, p.rect]);
  const hits = [];
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      if (rectsOverlap(boxes[i][1], boxes[j][1])) hits.push(`${boxes[i][0]} x ${boxes[j][0]}`);
    }
  }
  return hits;
}

/** Overlaps by kind (run2): ring x ring, arrival x arrival, arrival x ring, jet caption x pill/arrival, pill x arrival of another NEO. */
function overlapKinds(f) {
  const arr = f.arrivals.filter((a) => a.drawn).map((a) => [`arrival-${a.id}`, a.rect, a.id]);
  const rings = f.rings.filter((a) => a.drawn).map((a) => [`ring-label-${a.id}`, a.rect]);
  const pills = f.pills.map((p) => [`neo-label-${p.id}`, p.rect, p.id]);
  const cap = f.caption?.drawn ? [["jet-caption", f.caption.rect]] : [];
  const pairs = (xs, ys, same) => {
    const hits = [];
    for (let i = 0; i < xs.length; i += 1) {
      for (let j = same ? i + 1 : 0; j < ys.length; j += 1) if (rectsOverlap(xs[i][1], ys[j][1])) hits.push(`${xs[i][0]} x ${ys[j][0]}`);
    }
    return hits;
  };
  return {
    ringRing: pairs(rings, rings, true),
    arrivalArrival: pairs(arr, arr, true),
    arrivalRing: pairs(arr, rings, false),
    capPillOrArrival: [...pairs(cap, pills, false), ...pairs(cap, arr, false)],
    pillOtherArrival: pairs(pills, arr, false).filter((h) => h.split(" x ")[0].replace("neo-label-", "") !== h.split(" x ")[1].replace("arrival-", "")),
  };
}
function gatherOverlaps(frames) {
  const acc = { ringRing: new Set(), arrivalArrival: new Set(), arrivalRing: new Set(), capPillOrArrival: new Set(), pillOtherArrival: new Set() };
  for (const f of frames) for (const [k, v] of Object.entries(overlapKinds(f))) for (const h of v) acc[k].add(h);
  return Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, [...v]]));
}
const secondsOf = (t) => {
  const m = t.match(/in (?:(\d+) min )?(?:(\d+(?:\.\d+)?) s)?/);
  return m ? Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0) : null;
};

// ---------------------------------------------------------------------------
// beat3 (scenarios 1, 2, 3, 6): moments of the run, the camera, phone layout, the live region
// ---------------------------------------------------------------------------
async function beat3Section(size, fixture) {
  const sec = `beat3 ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    const before = await read(page);
    const stepAt = await intoBeat3(page);
    const start = await waitLightStart(page, stepAt);
    if (!check(sec, "the clock moves after the step into beat 3", start !== null)) return;
    const tStart = start.moved.t;
    info(sec, `step into beat 3 at 0 ms; clock first drawn after ${r(start.firstSeen.t - stepAt, 0)} ms ("${start.firstSeen.text}"); first moved after ${r(tStart - stepAt, 0)} ms ("${start.moved.text}")`);
    const camReads = [];
    const moments = [];
    for (const target of [0.5, 1.3, 5, 12]) {
      await waitUntil(page, tStart + target * 1000);
      const f = await read(page);
      const name = `beat3-${size}-${fixture}-t${String(target).replace(".", "_")}`;
      const shotName = await shot(page, name);
      moments.push({ target, f });
      camReads.push(f);
      if (target === 0.5) await ringDiag(page, sec, "t0.5");
      info(sec, `t=${target} s (read at ${r((f.t - tStart) / 1000, 2)} s): ${describe(f)}; collisions [${collisions(f).join(", ") || "none"}]; shot ${shotName}`);
    }
    // End state: every arrival lit.
    let end = null;
    const endDeadline = Date.now() + 150_000;
    while (Date.now() < endDeadline) {
      const f = await read(page);
      if (f.arrivals.length > 0 && f.arrivals.every((a) => a.lit === "true" && /has reached it/.test(a.text))) {
        end = f;
        break;
      }
      await page.waitForTimeout(500);
    }
    if (end) {
      await page.waitForTimeout(500);
      const f2 = await read(page);
      camReads.push(f2);
      info(sec, `end (every NEO reached, ${r((f2.t - tStart) / 1000, 1)} s after the start): ${describe(f2)}; collisions [${collisions(f2).join(", ") || "none"}]; shot ${await shot(page, `beat3-${size}-${fixture}-end`)}`);
    }
    check(sec, "the run reaches the end: every arrival lit and reading \"light has reached it\"", end !== null, end ? `${end.arrivals.length} arrivals` : "not seen within 150 s");

    // The clock's text, over the run.
    const clockLog = (await page.evaluate((s) => window.__clockLog.filter((x) => x.t >= s && x.beat === "light"), stepAt)).map((x) => x.text);
    const mult = (t) => {
      const m = t?.match(/· (.*)$/);
      return m ? m[1] : null;
    };
    const multiples = [...new Set(clockLog.map(mult))];
    info(sec, `clock rates seen over the run: ${multiples.join(" | ")}; ${clockLog.length} text changes`);
    const m0 = moments[0].f.clock?.text ?? "";
    const m1 = moments[1].f.clock?.text ?? "";
    // The far day's rate changes once the front passes the Moon's orbit (1.28 s of light time), so
    // only the 0.5 s reading must be 1x there; the close-pass day is 1x at both.
    check(sec, fixture === "far" ? "the clock reads 1x light speed at 0.5 s" : "the clock reads 1x light speed at 0.5 s and 1.3 s", fixture === "far" ? /1x light speed/.test(m0) : /1x light speed/.test(m0) && /1x light speed/.test(m1), `"${m0}" | "${m1}" (second read at ${r((moments[1].f.t - tStart) / 1000, 1)} s)`);
    if (fixture === "close") check(sec, "close-pass day: 1x throughout", multiples.every((x) => x === null || /^1x light speed$/.test(x)), multiples.join(" | "));
    else check(sec, "far day: 1x at first, then a day-pace multiple named later", multiples.length >= 2 && /^1x/.test(multiples[0] ?? ""), multiples.join(" | "));

    // Scenario 2: camera.
    const poses = camReads.map((f) => ({ u: f.u, mode: f.distanceMode, cam: f.cam }));
    const same = poses.every((p) => p.u === poses[0].u && p.mode === poses[0].mode && p.cam.every((v, i) => Math.abs(v - poses[0].cam[i]) < 1e-9));
    check(sec, `the camera holds still: trackPosition, distanceMode and camera pose equal at ${poses.length} moments (0.5 s ... end)`, same, `u ${poses.map((p) => r(p.u, 5)).join(",")}; mode ${[...new Set(poses.map((p) => p.mode))].join(",")}; cam ${poses[0].cam.slice(0, 3).map((v) => r(v, 4))} vs ${poses[poses.length - 1].cam.slice(0, 3).map((v) => r(v, 4))}`);

    // Compressed label expectation.
    const wantCompressed = size === "phone" || fixture === "far";
    const shownCompressed = moments.every((m) => m.f.compressedLabel?.drawn === true);
    const hiddenCompressed = moments.every((m) => !m.f.compressedLabel?.drawn);
    check(sec, `"Distances compressed" label ${wantCompressed ? "shown" : "not shown"}`, wantCompressed ? shownCompressed : hiddenCompressed, moments.map((m) => (m.f.compressedLabel?.drawn ? "Y" : "n")).join(""));

    // run2: true proportion on the close day at 1280x800 (distanceMode 0), compressed (1) elsewhere.
    const wantMode = wantCompressed ? 1 : 0;
    check(sec, `distanceMode ${wantMode} through beat 3`, camReads.every((f) => f.distanceMode === wantMode), `modes ${[...new Set(camReads.map((f) => f.distanceMode))].join(",")}`);

    // Jet caption text. run2: the phone's is one short line "By jet to the closest: about …"; the
    // desktop's may be either wording (the run1 one or the short one), reported either way.
    const capText = moments[1].f.caption?.text ?? "";
    if (size === "phone") {
      const want = fixture === "far" ? /By jet to the closest: about 5\.1 years/ : /By jet to the closest: about 5 days/;
      check(sec, `phone jet caption reads "By jet to the closest: about ${fixture === "far" ? "5.1 years" : "5 days"}" with a NASA tag`, want.test(capText) && /NASA/.test(capText), capText);
      check(sec, "phone jet caption is 1 line", moments.every((m) => m.f.caption?.lines === 1), `lines ${moments.map((m) => m.f.caption?.lines).join(",")}`);
    } else {
      check(sec, "the jet caption reads a light time and a jet time (\"Light takes … passenger jet would take about …\" or \"By jet to the closest: about …\")", /Light takes .* to reach .*passenger jet would take about/.test(capText) || /By jet to the closest: about/.test(capText), capText);
      info(sec, `desktop jet caption lines at each moment: ${moments.map((m) => m.f.caption?.lines).join(",")}; placement ${[...new Set(moments.map((m) => m.f.caption?.placement))].join(",")}`);
      if (fixture === "close") check(sec, "desktop, true proportion: the jet caption is placed beside the closest NEO (data-placement=beside)", moments.every((m) => m.f.caption?.placement === "beside"), moments.map((m) => m.f.caption?.placement).join(","));
    }

    // run2: beat 3 shows each NEO's arrival line stacked under its name pill, counting down, then "light has reached it".
    {
      const ids = moments[0].f.arrivals.map((a) => a.id);
      const allShown = camReads.every((f) => f.arrivals.length > 0 && f.arrivals.every((a) => a.drawn && a.display !== "none" && !a.hiddenClass));
      check(sec, "every NEO's arrival line is shown (not hidden) at 0.5, 1.3, 5, 12 s and the end", allShown, camReads.map((f) => `${f.arrivals.filter((a) => a.drawn).length}/${f.arrivals.length}`).join(" "));
      const texts = (f, id) => f.arrivals.find((a) => a.id === id)?.text ?? "";
      const ok = camReads.every((f) => f.arrivals.every((a) => !a.drawn || /light reaches it in|light has reached it/.test(a.text)));
      check(sec, "arrival lines read \"light reaches it in …\" then \"light has reached it\"", ok, ids.map((id) => `${id}: ${camReads.map((f) => `"${texts(f, id)}"`).join(" > ")}`).join("; "));
      const counting = ids.filter((id) => /reaches it in/.test(texts(moments[0].f, id)));
      const falling = counting.filter((id) => {
        const s0 = secondsOf(texts(moments[0].f, id));
        const s1 = /reaches it in/.test(texts(moments[1].f, id)) ? secondsOf(texts(moments[1].f, id)) : -1;
        return s0 !== null && s1 !== null && s1 < s0;
      });
      check(sec, "each NEO still counting at 0.5 s reads a smaller time by 1.3 s (or has been reached)", counting.length > 0 && falling.length === counting.length, `counting at 0.5 s: ${counting.join(",") || "none"}; smaller/reached by 1.3 s: ${falling.join(",") || "none"}`);
      // Stacked under its own pill: arrival top is at or below the pill's top, and horizontally overlaps it.
      const stackBad = [];
      for (const f of camReads.slice(0, 4)) {
        for (const a of f.arrivals) {
          const p = f.pills.find((x) => x.id === a.id);
          if (a.drawn && p && !(a.rect[1] >= p.rect[1] - 1 && a.rect[0] < p.rect[2] && p.rect[0] < a.rect[2])) stackBad.push(`${a.id}`);
        }
      }
      info(sec, `arrival lines not under their own name pill (pill drawn): [${[...new Set(stackBad)].join(", ") || "none"}]`);
    }
    {
      const ov = gatherOverlaps(camReads);
      info(sec, `overlaps over all 5 readings: ${JSON.stringify(ov)}`);
      check(sec, "ring labels do not overlap each other (visible ones)", ov.ringRing.length === 0, ov.ringRing.join("; ") || "none");
      check(sec, "arrival lines do not overlap each other", ov.arrivalArrival.length === 0, ov.arrivalArrival.join("; ") || "none");
      check(sec, "arrival lines do not overlap ring labels", ov.arrivalRing.length === 0, ov.arrivalRing.join("; ") || "none");
      check(sec, "the jet caption does not overlap a NEO name pill or an arrival line", ov.capPillOrArrival.length === 0, ov.capPillOrArrival.join("; ") || "none");
    }
    // The far day's run is over before the 5 s reading (the front is 10% past the farthest NEO), so
    // only the first two readings (0.5 s, 1.3 s) are required to show it there; the pulse is expected
    // gone once the run ended.
    check(sec, "the pulse mesh is visible at 0.5 s and 1.3 s (while the light runs)", moments.slice(0, 2).every((m) => m.f.pulse.exists && m.f.pulse.visible), moments.map((m) => (m.f.pulse.visible ? "Y" : "n")).join("") + " at 0.5, 1.3, 5, 12 s");

    if (size === "phone") {
      const f = moments[1].f;
      const sk = f.skipRect;
      const capBottom = f.caption?.rect?.[3];
      const clkBottom = f.clock?.rect?.[3];
      check(sec, "phone: jet caption and clock on the bottom edge above Skip and Next", f.caption?.placement === "bottom-edge" && capBottom <= sk[1] && clkBottom <= sk[1], `caption placement ${f.caption?.placement} bottom ${r(capBottom, 0)}, clock bottom ${r(clkBottom, 0)}, Skip top ${r(sk[1], 0)}; caption lines ${f.caption?.lines}, clock lines ${f.clock?.lines}`);
      const arrShown = moments.map((m) => m.f.arrivals.filter((a) => a.drawn && a.rect[0] >= 0 && a.rect[2] <= m.f.w && a.rect[1] >= 0 && a.rect[3] <= m.f.h).length + "/" + m.f.arrivals.length);
      info(sec, `phone: arrival labels drawn and inside the viewport at 0.5, 1.3, 5, 12 s: ${arrShown.join(", ")}; ring labels drawn: ${moments.map((m) => m.f.rings.filter((x) => x.drawn).length).join(", ")}`);
    } else {
      info(sec, `desktop: jet caption placement at 1.3 s: ${moments[1].f.caption?.placement}, lines ${moments[1].f.caption?.lines}; clock lines ${moments[1].f.clock?.lines}`);
    }

    // Scenario 6: live region.
    const live = (await page.evaluate((s) => window.__live.filter((x) => x.t >= s), stepAt)).map((x) => x.text).filter((t) => t.length > 0);
    const jetReads = live.filter((t) => /passenger jet/.test(t));
    check(sec, "the live region reads the jet caption once and the region changes once in beat 3", live.length === 1 && jetReads.length === 1, `${live.length} non-empty texts: ${live.map((t) => `"${t}"`).join(" | ")}`);
    const shownArr = moments.flatMap((m) => m.f.arrivals.filter((a) => a.drawn));
    check(sec, "shown arrival elements are in the page and not display:none", shownArr.length > 0 && shownArr.every((a) => a.display !== "none" && !a.hiddenClass), `${shownArr.length} shown readings; displays ${[...new Set(shownArr.map((a) => a.display))].join(",")}`);
    info(sec, `beat 1 before: u ${r(before.u, 3)}`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// fps (scenario 3): requestAnimationFrame callbacks over ~3 s during the run
// ---------------------------------------------------------------------------
async function fpsSection(size, fixture) {
  const sec = `fps ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    const stepAt = await intoBeat3(page);
    const start = await waitLightStart(page, stepAt);
    if (!start) return void check(sec, "the clock moves", false);
    const a = start.moved.t + 1000;
    const b = start.moved.t + 4000;
    await waitUntil(page, b + 100);
    const n = await page.evaluate(([x, y]) => window.__frames.filter((t) => t >= x && t < y).length, [a, b]);
    info(sec, `rAF callbacks 1 s to 4 s after the light starts: ${n} in 3 s = ${r(n / 3, 1)} fps (emulated ${size}, headless Chromium, software WebGL (SwiftShader), page otherwise idle, no screenshots in the window)`);
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------------------
// free (scenario 4): after Skip, the dim line's Light speed, a run, pause, hide, then hover/tap
// ---------------------------------------------------------------------------
async function freeSection(size, fixture) {
  const sec = `free ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    await page.evaluate(() => document.querySelector('[data-testid="tour-skip"]').click());
    await waitState(page, (s) => s.beat === "ended", 20_000);
    // Skip eases the camera to the free view; wait until the camera has stopped (same pose in two
    // reads 3 s apart) before taking the pose the run is compared against.
    let s0 = await read(page);
    for (let i = 0; i < 30; i += 1) {
      await page.waitForTimeout(3000);
      const nx = await read(page);
      const still = nx.u === s0.u && nx.cam.every((v, k) => Math.abs(v - s0.cam[k]) < 1e-9);
      s0 = nx;
      if (still) break;
    }
    const isShown = async (id) => page.evaluate((i) => { const el = document.querySelector(`[data-testid="${i}"]`); if (!el) return false; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return b.width > 0 && cs.visibility !== "hidden" && cs.display !== "none"; }, id);
    if (!(await isShown("dim-line-light"))) {
      if (await isShown("dim-line-more")) await page.evaluate(() => document.querySelector('[data-testid="dim-line-more"]').click());
      await page.waitForTimeout(500);
    }
    await page.evaluate(() => document.querySelector('[data-testid="dim-line-light"]').click());
    await page.waitForTimeout(800);
    const playShown = await isShown("ruler-play");
    check(sec, "Light speed opens the ruler strip with its run button (ruler-play)", playShown, `play button text "${await page.evaluate(() => document.querySelector('[data-testid="ruler-play"]')?.textContent ?? null)}"`);
    if (!playShown) return;
    await page.evaluate(() => document.querySelector('[data-testid="ruler-play"]').click());
    await page.waitForTimeout(2500);
    const running = await read(page);
    const arrRunning = running.arrivals.filter((a) => a.drawn);
    info(sec, `running (${shotName(await shot(page, `free-${size}-${fixture}-running`))}): arrivals shown ${arrRunning.length}/${running.arrivals.length} [${arrRunning.map((a) => `${a.id} "${a.text}"`).join("; ")}]; pulse ${running.pulse.visible ? "visible" : "not visible"}; ruler clock "${await page.evaluate(() => document.querySelector('[data-testid="ruler-clock"]')?.textContent ?? null)}"`);
    await page.keyboard.press("Space");
    await page.waitForTimeout(1200);
    const paused = await read(page);
    const arrPaused = paused.arrivals.filter((a) => a.drawn);
    info(sec, `paused by Space (${shotName(await shot(page, `free-${size}-${fixture}-paused`))}): arrivals shown ${arrPaused.length}/${paused.arrivals.length}`);
    check(sec, "arrival times show while running", arrRunning.length > 0, `${arrRunning.length}`);
    check(sec, "arrival times stay while paused (Space)", arrPaused.length > 0, `${arrPaused.length}`);
    // Resume at the fastest rate offered, wait for the end.
    const rate = await page.evaluate(() => {
      const btns = [...document.querySelectorAll('[data-testid^="ruler-rate-"]')];
      const top = btns[btns.length - 1];
      top?.click();
      return top?.dataset.testid ?? null;
    });
    await page.keyboard.press("Space").catch(() => {});
    const t0 = Date.now();
    let after = null;
    let sawLit = false;
    while (Date.now() - t0 < 120_000) {
      const f = await read(page);
      if (f.arrivals.some((a) => a.lit === "true" && a.drawn)) sawLit = true;
      if (f.arrivals.every((a) => !a.drawn) && (sawLit || Date.now() - t0 > 20_000)) {
        after = f;
        break;
      }
      await page.waitForTimeout(500);
    }
    info(sec, `resumed at ${rate}; ${after ? `after the run ended every arrival is hidden (${r((Date.now() - t0) / 1000, 1)} s)` : "arrivals still shown after 120 s"}`);
    check(sec, "arrival times hide after the run ends", after !== null);
    const sEnd = await read(page);
    check(sec, "the camera stays still through the run (trackPosition, camera pose)", sEnd.u === s0.u && sEnd.cam.every((v, i) => Math.abs(v - s0.cam[i]) < 1e-9) && running.u === s0.u && paused.u === s0.u, `u ${r(s0.u, 5)} -> ${r(running.u, 5)} -> ${r(paused.u, 5)} -> ${r(sEnd.u, 5)}; cam ${s0.cam.slice(0, 3).map((v) => r(v, 3))} -> ${sEnd.cam.slice(0, 3).map((v) => r(v, 3))}`);

    // Hover (desktop) or tap (phone) a NEO at rest.
    await page.evaluate(() => document.querySelector('[data-testid="dim-line-light"]')?.click());
    await page.waitForTimeout(500);
    const pt = await page.evaluate((id) => {
      const g = window.__scene.get();
      const obj = g.scene.getObjectByName(`neo-${id}`);
      if (!obj) return null;
      const v = obj.getWorldPosition(g.camera.position.clone()).project(g.camera);
      return { x: ((v.x + 1) / 2) * g.size.width, y: ((1 - v.y) / 2) * g.size.height };
    }, `fx-${fixture}-1`);
    if (!pt) return void info(sec, "no neo object for hover/tap");
    if (size === "desktop") await page.mouse.move(pt.x, pt.y, { steps: 4 });
    else await page.touchscreen.tap(pt.x, pt.y);
    await page.waitForTimeout(1200);
    const hov = await read(page);
    const arrHov = hov.arrivals.filter((a) => a.drawn);
    const pill = hov.pills.find((p) => p.id === `fx-${fixture}-1`);
    info(sec, `${size === "desktop" ? "hover" : "tap"} at (${r(pt.x, 0)}, ${r(pt.y, 0)}) on fx-${fixture}-1 at rest (${shotName(await shot(page, `free-${size}-${fixture}-${size === "desktop" ? "hover" : "tap"}`))}): name pill ${pill ? "shown" : "NOT shown"}; arrivals shown ${arrHov.length} [${arrHov.map((a) => `${a.id} "${a.text}"`).join("; ")}]; tour beat ${hov.beat}`);
    // run2: a NEO at rest shows its arrival time with its name (run1 expected none).
    const mine = arrHov.find((a) => a.id === `fx-${fixture}-1`);
    check(sec, `${size === "desktop" ? "hover" : "tap"} on a NEO at rest shows its name and its arrival time`, Boolean(pill && mine && /light (reaches it in|has reached it|takes)/.test(mine.text)), `pill ${pill ? "shown" : "NOT shown"}; arrival ${mine ? `"${mine.text}"` : "NOT shown"}; ${arrHov.length} arrivals shown`);
  } finally {
    await ctx.close();
  }
}
const shotName = (n) => n;

// ---------------------------------------------------------------------------
// reduced (scenario 5): beat 3's still frame
// ---------------------------------------------------------------------------
async function reducedSection(size, fixture) {
  const sec = `reduced ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture, reduced: true });
  try {
    await pressNext(page);
    await waitState(page, (s) => s.beat === "pullback", 20_000);
    await page.waitForTimeout(1500);
    await pressNext(page);
    await waitState(page, (s) => s.beat === "light", 20_000);
    await page.waitForTimeout(2500);
    const f = await read(page);
    info(sec, `${describe(f)}; collisions [${collisions(f).join(", ") || "none"}]; shot ${await shot(page, `reduced-${size}-${fixture}`)}`);
    check(sec, "no pulse and no clock", (!f.pulse.exists || !f.pulse.visible) && (!f.clock || !f.clock.drawn), `pulse ${f.pulse.exists ? (f.pulse.visible ? "visible" : "hidden") : "absent"}, clock ${f.clock?.drawn ? "drawn" : "absent"}`);
    check(sec, "every NEO shows its still light time (\"light takes … to reach it\")", f.arrivals.length > 0 && f.arrivals.every((a) => a.drawn && /light takes .* to reach it/i.test(a.text)), f.arrivals.map((a) => `${a.id}: ${a.drawn ? a.text : "hidden"}`).join("; "));
    await ringDiag(page, sec, "reduced");
    const rov = overlapKinds(f);
    check(sec, "reduced: no overlaps among ring labels, arrival lines, name pills and the jet caption", Object.values(rov).every((v) => v.length === 0), JSON.stringify(rov));
    // run3: reduced desktop places the jet caption by the beside layout where the picture is true (close day); far day is compressed, bottom-edge.
    if (size === "desktop") check(sec, `reduced: jet caption placement is ${fixture === "close" ? "beside" : "bottom-edge"}`, f.caption?.placement === (fixture === "close" ? "beside" : "bottom-edge"), `placement ${f.caption?.placement}`);
    check(sec, "ring labels and the jet caption show", f.rings.length > 0 && f.rings.some((x) => x.drawn) && f.caption?.drawn === true, `${f.rings.filter((x) => x.drawn).length}/${f.rings.length} ring labels; caption ${f.caption?.drawn ? "shown" : "hidden"}`);
  } finally {
    await ctx.close();
  }
}

const started = Date.now();
const want = (n) => !ONLY || ONLY.has(n);
async function run(name, fn) {
  try {
    await fn();
  } catch (e) {
    check(name, "the section ran", false, String(e).split("\n")[0].slice(0, 300));
  }
}
try {
  for (const size of SIZE_LIST) {
    for (const fixture of FIXTURES) {
      if (want("beat3")) await run(`beat3 ${size} ${fixture}`, () => beat3Section(size, fixture));
      if (want("fps")) await run(`fps ${size} ${fixture}`, () => fpsSection(size, fixture));
      if (want("reduced")) await run(`reduced ${size} ${fixture}`, () => reducedSection(size, fixture));
    }
    if (want("free")) await run(`free ${size} close`, () => freeSection(size, "close"));
  }
} catch (e) {
  check("script", "ran to the end", false, String(e).slice(0, 400));
} finally {
  await browser.close();
}
check("page", "no page errors", pageErrors.length === 0, pageErrors.join(" | "));
out(`TOTAL ${passCount} passed, ${failCount} failed, ${r((Date.now() - started) / 1000, 0)} s`);
fs.writeFileSync(OUTPUT, lines.join("\n") + "\n");
