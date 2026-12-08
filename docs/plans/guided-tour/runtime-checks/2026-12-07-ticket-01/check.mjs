/**
 * Runtime check for guided-tour ticket 01, rewritten from nothing by builder gt01-opus on
 * 2026-12-08 (takeover). Nothing of the earlier script is kept but the browser flags.
 *
 * Usage (dev server: `npx next dev --webpack -p 3041`):
 *   node check.mjs                                  every section; writes output.txt and shots/
 *   node check.mjs --only=flick,view --label=break-x  some sections; writes output-break-x.txt
 *                                                     and shots into shots-break-x/
 *   node check.mjs --only=master-leave --base=http://localhost:3042 --label=master
 *   --break=<name> presses the wrong thing or breaks the page on purpose (see BREAKS below).
 *
 * Rules this script keeps (the takeover brief's "Evidence"):
 * - Every check asserts on something read from outside the code under test: the tour and Scene
 *   state (`window.__tour`, dev only), the camera (`window.__scene`), DOM geometry.
 * - A shot is taken only after the camera, its target and the layout have been still for 1 s
 *   (`settle`); a settle that times out is a FAIL line, never silent.
 * - A step "at beat N" is pressed while the tour state says beat N, read just before the press.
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
const BASE = args.base ?? "http://localhost:3041";
const LABEL = args.label ?? "main";
const ONLY = args.only ? new Set(args.only.split(",")) : null;
const BREAK = args.break ?? null;
const SHOTS = LABEL === "main" ? path.join(HERE, "shots") : path.join(HERE, `shots-${LABEL}`);
const OUTPUT = path.join(HERE, LABEL === "main" ? "output.txt" : `output-${LABEL}.txt`);
fs.mkdirSync(SHOTS, { recursive: true });
if (!ONLY) {
  for (const f of fs.readdirSync(SHOTS)) if (f.endsWith(".png")) fs.unlinkSync(path.join(SHOTS, f));
}

const lines = [];
let passCount = 0;
let failCount = 0;
function out(line) {
  lines.push(line);
  if (!args.quiet || /^(FAIL|TOTAL|NOT-)/.test(line)) console.log(line);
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
const r = (x, d = 3) => (typeof x === "number" ? Number(x.toFixed(d)) : x);

const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 },
};
const BEATS = ["intro", "pullback", "light", "rock", "handover"];

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const pageErrors = [];

async function openPage({ size, fixture, reduced = false, noWebgl = false, master = false }) {
  const ctx = await browser.newContext({
    ...SIZES[size],
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  if (noWebgl) {
    await ctx.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        if (String(type).startsWith("webgl") || String(type).startsWith("experimental-webgl")) return null;
        return original.call(this, type, ...rest);
      };
    });
  }
  // Installed before the app's own listeners (which stop propagation): the time each input
  // event was made, and every wheel event's made and handled times.
  await ctx.addInitScript(() => {
    window.__lastInputAt = null;
    window.__wheelStamps = [];
    for (const type of ["keydown", "wheel", "pointerdown", "touchstart"]) {
      window.addEventListener(
        type,
        (e) => {
          window.__lastInputAt ??= e.timeStamp;
          if (type === "wheel") window.__wheelStamps.push({ made: e.timeStamp, handled: performance.now() });
        },
        { capture: true, passive: true },
      );
    }
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(`${size}/${fixture}: ${String(e).slice(0, 200)}`));
  await page.goto(`${BASE}/${fixture ? `?fixture=${fixture}` : ""}`, { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  if (!noWebgl) await waitReady(page, fixture, master);
  return { ctx, page };
}

async function waitReady(page, fixture, master = false) {
  if (master) {
    await page.waitForFunction(() => Boolean(window.__scene), null, { timeout: 90_000 });
    return;
  }
  await page.waitForFunction(
    () => Boolean(window.__tour && window.__scene && window.__tour.getScene().track),
    null,
    { timeout: 90_000 },
  );
  if (fixture === "far" || fixture === "close" || fixture === "busy") {
    await page.waitForFunction(
      (id) => Boolean(document.querySelector(`[data-testid="neo-label-${id}"]`)),
      `fx-${fixture}-1`,
      { timeout: 60_000 },
    );
  }
  if (fixture === "empty") {
    await page.waitForFunction(() => !document.querySelector('[data-testid^="neo-label-"]'), null, { timeout: 60_000 });
  }
  // A log of every tour state change, with the page's time, and the time of the last input
  // event as the browser made it, so a press is credited only with what came after it.
  await page.evaluate(() => {
    window.__tourLog = [];
    window.__tour.subscribe(() => {
      const s = window.__tour.getTour();
      window.__tourLog.push({ t: performance.now(), beat: s.phase === "ended" ? "ended" : s.beat?.id, phase: s.phase });
    });
    window.__lastInputAt = null;
  });
  await page.waitForTimeout(300);
}

/** Mark the log, so the next press is read from here. */
async function markInput(page) {
  return page.evaluate(() => {
    window.__lastInputAt = null;
    return window.__tourLog.length;
  });
}
/** What the press did: the tour changes after the input event, and any before it. */
async function readPress(page, mark) {
  return page.evaluate((m) => {
    const at = window.__lastInputAt;
    const log = window.__tourLog.slice(m);
    return {
      inputAt: at,
      before: at === null ? [] : log.filter((x) => x.t < at).map((x) => x.beat),
      entries: log,
      beatStartedAt: (() => {
        const all = window.__tourLog;
        for (let i = all.length - 1; i > 0; i -= 1) if (all[i].t < (at ?? Infinity) && all[i].beat !== all[i - 1].beat) return { beat: all[i].beat, t: all[i].t };
        return null;
      })(),
      after: (at === null ? log : log.filter((x) => x.t >= at)).map((x) => x.beat).filter((b, i, a) => i === 0 || b !== a[i - 1]),
    };
  }, mark);
}

/** The tour, the Scene state and the camera, read from outside. */
async function st(page) {
  return page.evaluate(() => {
    const t = window.__tour.getTour();
    const s = window.__tour.getScene();
    const g = window.__scene.get();
    const c = g.camera;
    const ctl = window.__scene.controlsRef?.current ?? g.controls;
    const stops = s.track?.trackStops ?? [];
    const stopU = (id) => stops.find((x) => x.id === id)?.trackPosition ?? null;
    return {
      phase: t.phase,
      beat: t.phase === "ended" ? "ended" : (t.beat?.id ?? "none"),
      n: t.phase === "ended" ? 6 : t.beatIndex + 1,
      settling: t.layoutSettling,
      keeps: t.keepsNeoView,
      mode: s.distanceMode,
      u: s.trackPosition,
      view: s.neoViewTarget,
      todayU: stopU("today") ?? stopU("moon"),
      earthU: stopU("earth"),
      dist: c.position.length(),
      cam: [c.position.x, c.position.y, c.position.z],
      tgt: ctl ? [ctl.target.x, ctl.target.y, ctl.target.z] : [0, 0, 0],
      w: g.size.width,
      h: g.size.height,
      control: Boolean(document.querySelector('[data-testid="distance-mode-control"]')),
    };
  });
}

/** Camera position, target and layout still for `quietMs`; FAIL line on timeout. */
async function settle(page, section, what, { quietMs = 1000, timeoutMs = 45_000 } = {}) {
  const start = Date.now();
  let last = null;
  let stillSince = Date.now();
  while (Date.now() - start < timeoutMs) {
    const s = await st(page);
    const key = [...s.cam, ...s.tgt, s.mode];
    if (last) {
      const moved = key.some((v, i) => Math.abs(v - last[i]) > 1e-4 * Math.max(1, Math.abs(last[i])));
      if (moved) stillSince = Date.now();
      else if (Date.now() - stillSince >= quietMs) return s;
    }
    last = key;
    await page.waitForTimeout(100);
  }
  check(section, `settle before ${what}`, false, `camera or layout still moving after ${timeoutMs} ms`);
  return st(page);
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  return `${name}.png`;
}

async function blur(page) {
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
}

async function waitFor(page, pred, { timeoutMs = 20_000 } = {}) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const s = await st(page);
    if (pred(s)) return s;
    await page.waitForTimeout(80);
  }
  return st(page);
}

const cdpSessions = new WeakMap();
async function cdp(page) {
  if (!cdpSessions.has(page)) cdpSessions.set(page, await page.context().newCDPSession(page));
  return cdpSessions.get(page);
}
/** A real one-finger swipe through CDP touch events (the browser makes the pointer events). */
async function swipe(page, dy, { x = 195, y = 470, steps = 10 } = {}) {
  const c = await cdp(page);
  await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
  for (let i = 1; i <= steps; i += 1) {
    await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + i * 0.4, y: y + (dy * i) / steps, id: 1 }] });
    await page.waitForTimeout(16);
  }
  await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
async function wheelAt(page, dy, size) {
  const at = size === "phone" ? { x: 195, y: 470 } : { x: 900, y: 250 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.wheel(0, dy);
}

/** Bring the tour to beat n (1..4) by uncounted steps (Next keys; restart from the end). */
async function ensureBeat(page, n) {
  for (let guard = 0; guard < 14; guard += 1) {
    const s = await st(page);
    if (s.n === n) return s;
    if (s.phase === "ended") {
      await page.click('[data-testid="tour-restart"]');
      await waitFor(page, (x) => x.beat === "intro");
      await blur(page);
      continue;
    }
    await blur(page);
    await page.keyboard.press(s.n < n ? "ArrowRight" : "ArrowLeft");
    await page.waitForTimeout(150);
  }
  return st(page);
}

/** Install a frame sampler in the page: one sample per animation frame. */
async function startSampler(page) {
  await page.evaluate(() => {
    window.__samples = [];
    const loop = (t) => {
      const tour = window.__tour.getTour();
      const s = window.__tour.getScene();
      const c = window.__scene.get().camera;
      const ctl = window.__scene.controlsRef?.current ?? window.__scene.get().controls;
      window.__samples.push({
        t,
        mode: s.distanceMode,
        dist: c.position.length(),
        cam: [c.position.x, c.position.y, c.position.z],
        tgtLen: ctl ? Math.hypot(ctl.target.x, ctl.target.y, ctl.target.z) : 0,
        phase: tour.phase,
        beat: tour.beat?.id ?? "ended",
        settling: tour.layoutSettling,
        view: s.neoViewTarget,
        control: Boolean(document.querySelector('[data-testid="distance-mode-control"]')),
        label: Boolean(document.querySelector('[data-testid="tour-compressed-label"]')),
        block: Boolean(document.querySelector('[data-testid="tour-beat1"]')),
      });
      if (!window.__stopSampler) requestAnimationFrame(loop);
    };
    window.__stopSampler = false;
    requestAnimationFrame(loop);
  });
}
async function stopSampler(page) {
  return page.evaluate(() => {
    window.__stopSampler = true;
    return window.__samples;
  });
}
/** The largest change of distanceMode between two frames, and that change's frame gap. */
function largestModeJump(samples) {
  let worst = { d: 0, dt: 0, i: -1 };
  for (let i = 1; i < samples.length; i += 1) {
    const d = Math.abs(samples[i].mode - samples[i - 1].mode);
    if (d > worst.d) worst = { d, dt: samples[i].t - samples[i - 1].t, i };
  }
  return worst;
}
/** A mode change is a tween step, not a jump, when it is within MODE_SWITCH_SECONDS' rate. */
const MODE_SWITCH_SECONDS = 0.9;
function isTweenStep(jump) {
  return jump.d <= jump.dt / 1000 / MODE_SWITCH_SECONDS + 0.02;
}

/** Earth's drawn disc: the true outline of the radius-1 sphere at the origin (not r/d). */
async function earthDisc(page) {
  return page.evaluate(() => {
    const g = window.__scene.get();
    const cam = g.camera;
    const p = cam.position.clone().set(0, 0, 0).project(cam);
    const cx = ((p.x + 1) / 2) * g.size.width;
    const cy = ((1 - p.y) / 2) * g.size.height;
    const d = cam.position.length();
    const half = (cam.fov * Math.PI) / 360;
    const radius = (g.size.height / 2) * (Math.tan(Math.asin(1 / d)) / Math.tan(half));
    return { cx, cy, radius, left: cx - radius, right: cx + radius, top: cy - radius, bottom: cy + radius };
  });
}
async function rect(page, selector) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height };
  }, selector);
}

const sections = [];
function section(name, fn) {
  sections.push({ name, fn });
}

// ---------------------------------------------------------------------------------------------
// Beat 1, every day and size: Earth's disc clear, sizes whole, rows whole, caps.
// ---------------------------------------------------------------------------------------------
section("beat1", async () => {
  for (const size of ["desktop", "phone"]) {
    for (const fixture of ["far", "close", "busy", "stored"]) {
      const S = `beat1 ${size} ${fixture}`;
      const { ctx, page } = await openPage({ size, fixture });
      await page.keyboard.press("x"); // input: cancels the first step by itself, does nothing else
      const s = await settle(page, S, "beat 1 shot");
      check(S, "opens on beat 1, waiting, at the Earth stop", s.beat === "intro" && s.phase === "waiting" && Math.abs(s.u - s.earthU) < 1e-3, `beat=${s.beat} phase=${s.phase} u=${r(s.u)} earthU=${r(s.earthU)}`);
      const disc = await earthDisc(page);
      if (size === "desktop") {
        const card = await rect(page, '[data-testid="tour-beat1"]');
        check(S, "card beside Earth's drawn disc, not over it", card && card.right < disc.left, `card.right=${r(card?.right, 1)} disc.left=${r(disc.left, 1)} gap=${r(disc.left - (card?.right ?? 0), 1)}px (disc r=${r(disc.radius, 1)} at ${r(disc.cx, 1)},${r(disc.cy, 1)})`);
        const rows = await page.evaluate(() => {
          const card = document.querySelector('[data-testid="tour-beat1"]').getBoundingClientRect();
          const box = document.querySelector('[data-testid="tour-beat1-scroll"]').getBoundingClientRect();
          return [...document.querySelectorAll('[data-testid="tour-beat1"] ol > li')].map((li) => {
            const size = li.querySelector("span.block");
            const tag = size?.lastElementChild?.getBoundingClientRect();
            const b = li.getBoundingClientRect();
            const cs = size ? getComputedStyle(size) : null;
            return {
              text: size?.textContent ?? "",
              cut: !size || cs.textOverflow === "ellipsis" || cs.whiteSpace === "nowrap" || size.scrollWidth > size.clientWidth + 1,
              tagInside: Boolean(tag) && tag.right <= card.right + 0.5 && tag.width > 0,
              whole: b.top >= box.top - 0.5 && b.bottom <= box.bottom + 0.5,
            };
          });
        });
        const bad = rows.filter((x) => x.cut || !x.tagInside || !/\((estimated)\)|Diameter not reported/.test(x.text));
        check(S, "every row's size line is whole, says (estimated) and shows its NASA tag", rows.length > 0 && bad.length === 0, `${rows.length} rows; first: "${rows[0]?.text}"${bad.length ? `; bad: ${JSON.stringify(bad[0])}` : ""}`);
        info(S, `rows whole on the first frame: ${rows.filter((x) => x.whole).length} of ${rows.length}`);
      } else {
        const intro = await rect(page, '[data-testid="tour-beat1-intro"]');
        const list = await rect(page, '[data-testid="tour-beat1"]');
        check(S, "intro above Earth's disc and list under it, neither over it", intro && list && intro.bottom < disc.top && list.top > disc.bottom, `intro.bottom=${r(intro?.bottom, 1)} disc.top=${r(disc.top, 1)} disc.bottom=${r(disc.bottom, 1)} list.top=${r(list?.top, 1)}`);
        const rows = await page.evaluate(() => {
          const box = document.querySelector('[data-testid="tour-beat1-scroll"]').getBoundingClientRect();
          const lis = [...document.querySelectorAll('[data-testid="tour-beat1"] ol > li')].map((li) => li.getBoundingClientRect());
          const sizes = [...document.querySelectorAll('[data-testid="tour-beat1"] ol > li span.block')].map((el) => ({
            cut: getComputedStyle(el).textOverflow === "ellipsis" || el.scrollWidth > el.clientWidth + 1,
            text: el.textContent,
          }));
          return {
            count: lis.length,
            whole: lis.filter((b) => b.top >= box.top - 0.5 && b.bottom <= box.bottom + 0.5).length,
            sliced: lis.filter((b) => b.top < box.bottom - 0.5 && b.bottom > box.bottom + 0.5).length,
            more: document.querySelector('[data-testid="tour-beat1-more"]')?.textContent ?? "",
            sizes,
          };
        });
        check(S, "first frame: at least three whole rows (or all), none sliced by the list's edge", rows.whole >= Math.min(3, rows.count) && rows.sliced === 0, `rows=${rows.count} whole=${rows.whole} sliced=${rows.sliced}`);
        check(S, "size lines whole", rows.sizes.every((x) => !x.cut), `first: "${rows.sizes[0]?.text}"`);
        const gloss = await page.evaluate(() => {
          const g = document.querySelector('[data-testid="tour-beat1-lunar-gloss"]');
          return g ? (g.closest('[data-testid="tour-beat1-intro"]') ? "intro" : g.closest('[data-testid="tour-beat1"]') ? "list" : "elsewhere") : "missing";
        });
        check(S, "the lunar-distance gloss is shown once, in the intro or at the list's end", gloss === "intro" || gloss === "list", `gloss in ${gloss}`);
        if (fixture === "busy") check(S, "ten names and 'and 2 more'", rows.count === 10 && /and 2 more/.test(rows.more), `count=${rows.count} more="${rows.more}"`);
      }
      if (fixture === "stored") {
        const notice = await page.evaluate(() => document.querySelector("[data-title-card]")?.textContent ?? "");
        check(S, "stored-day notice in the title card", /not available right now/.test(notice), `title card: "${notice.slice(0, 160)}"`);
      }
      info(S, `shot ${await shot(page, `gt01-${size}-${fixture}-beat1`)}`);
      await ctx.close();
    }
  }
});

// ---------------------------------------------------------------------------------------------
// Beats 2 to 5 and the end, both fixture days, both sizes; Skip's end.
// ---------------------------------------------------------------------------------------------
section("beats", async () => {
  for (const size of ["desktop", "phone"]) {
    for (const fixture of ["far", "close"]) {
      const S = `beats ${size} ${fixture}`;
      const { ctx, page } = await openPage({ size, fixture });
      await page.keyboard.press("x");
      for (const n of [2, 3, 4]) {
        await blur(page);
        await page.click('[data-testid="tour-next"]');
        await waitFor(page, (x) => x.n === n && x.phase === "waiting", { timeoutMs: 30_000 });
        const s = await settle(page, S, `beat ${n} shot`);
        const ok = s.n === n && s.phase === "waiting";
        let detail = `beat=${s.beat} phase=${s.phase} dist=${r(s.dist, 2)} mode=${r(s.mode)} view=${s.view}`;
        if (n === 2) {
          const pills = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="neo-label-"]')].filter((b) => b.classList.contains("flex") && !b.classList.contains("sr-only")).map((b) => b.textContent));
          detail += `; pills=${JSON.stringify(pills)}`;
          if (size === "phone") check(S, "beat 2 phone pills spell out lunar distances (no unexplained LD)", pills.length > 0 && pills.every((p) => /lunar distance/.test(p) && !/\bLD\b/.test(p)), JSON.stringify(pills));
        }
        if (n === 3) {
          const label = Boolean(await page.$('[data-testid="tour-compressed-label"]'));
          detail += `; compressed label=${label}`;
          check(S, "beat 3 compressed picture is labeled when drawn compressed", (s.mode > 0.5) === label, `mode=${r(s.mode)} label=${label}`);
        }
        if (n === 4) check(S, "beat 4 is the closest NEO's view", s.view === `fx-${fixture}-1`, `view=${s.view}`);
        check(S, `beat ${n} reached and finished`, ok, detail);
        info(S, `shot ${await shot(page, `gt01-${size}-${fixture}-beat${n}`)}`);
      }
      await blur(page);
      await startSampler(page);
      await page.click('[data-testid="tour-next"]');
      const end = await waitFor(page, (x) => x.phase === "ended" && !x.settling, { timeoutMs: 30_000 });
      const s5 = await settle(page, S, "end of beat 5 shot");
      const endJump = largestModeJump(await stopSampler(page));
      const exitMode = size === "phone" ? 1 : 0;
      check(S, "beat 5 ends the tour at all of Today's NEOs, layout settled to free exploration's with no one-frame jump", end.phase === "ended" && Math.abs(s5.u - s5.todayU) < 1e-3 && Math.abs(s5.mode - exitMode) < 1e-3 && s5.control && s5.view === null && isTweenStep(endJump), `u=${r(s5.u)} todayU=${r(s5.todayU)} mode=${r(s5.mode)} control=${s5.control} view=${s5.view}; largest frame change of the layout ${r(endJump.d)} over ${r(endJump.dt, 0)} ms`);
      info(S, `shot ${await shot(page, `gt01-${size}-${fixture}-beat5-end`)}`);
      if (size === "phone") {
        const pills = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="neo-label-"]')].filter((b) => b.classList.contains("flex")).map((b) => b.textContent));
        info(S, `after the tour, phone pills (master's words): ${JSON.stringify(pills)}`);
      }
      // Start again, then Skip from beat 1: the end by Skip.
      await page.click('[data-testid="tour-restart"]');
      await waitFor(page, (x) => x.beat === "intro");
      await settle(page, S, "restart");
      await page.click('[data-testid="tour-skip"]');
      await waitFor(page, (x) => x.phase === "ended" && !x.settling, { timeoutMs: 30_000 });
      const sk = await settle(page, S, "Skip shot");
      check(S, "Skip from beat 1 lands at all of Today's NEOs, layout settled", Math.abs(sk.u - sk.todayU) < 1e-3 && Math.abs(sk.mode - exitMode) < 1e-3 && sk.control, `u=${r(sk.u)} todayU=${r(sk.todayU)} mode=${r(sk.mode)} control=${sk.control}`);
      const focus = await page.evaluate(() => document.activeElement?.getAttribute("data-testid"));
      check(S, "focus moves to Start the tour again after Skip", focus === "tour-restart", `focused=${focus}`);
      info(S, `shot ${await shot(page, `gt01-${size}-${fixture}-skip`)}`);
      await ctx.close();
    }
  }
});

// ---------------------------------------------------------------------------------------------
// The input matrix: every input pressed at every beat.
// ---------------------------------------------------------------------------------------------
const FORWARD = new Set(["wheel-fwd", "swipe-up", "Next", "ArrowDown", "ArrowRight", "Space", "PageDown"]);
const BACK = new Set(["wheel-back", "swipe-down", "ArrowUp", "ArrowLeft", "PageUp"]);
function expected(n, input) {
  if (FORWARD.has(input)) return n + 1;
  if (BACK.has(input)) return Math.max(1, n - 1);
  return 6; // Esc, Skip
}
const nameOf = (n) => (n === 6 ? "ended" : BEATS[n - 1]);
async function press(page, input, size) {
  if (BREAK === "matrix-wrong-key" && input === "ArrowDown") return page.keyboard.press("x");
  switch (input) {
    case "wheel-fwd":
      return wheelAt(page, 120, size);
    case "wheel-back":
      return wheelAt(page, -120, size);
    case "swipe-up":
      return swipe(page, -200);
    case "swipe-down":
      return swipe(page, 200);
    case "Next":
      return page.click('[data-testid="tour-next"]', { force: true, timeout: 5000 });
    case "Skip":
      return page.click('[data-testid="tour-skip"]', { force: true, timeout: 5000 });
    case "Space":
      return page.keyboard.press(" ");
    case "Escape":
      return page.keyboard.press("Escape");
    default:
      return page.keyboard.press(input);
  }
}
for (const size of ["desktop", "phone"]) {
  section(`matrix-${size}`, async () => {
    const S = `matrix ${size}`;
    const inputs = ["wheel-fwd", "wheel-back", ...(size === "phone" ? ["swipe-up", "swipe-down"] : []), "Next", "ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Space", "PageDown", "PageUp", "Escape", "Skip"];
    const { ctx, page } = await openPage({ size, fixture: "far" });
    await page.keyboard.press("x");
    for (let n = 1; n <= 5; n += 1) {
      for (const input of inputs) {
        await page.waitForTimeout(700); // the scroll debounce window of any earlier wheel has closed
        let pre;
        if (n === 5) {
          await ensureBeat(page, 4);
          await page.waitForTimeout(500);
          await blur(page);
          await page.keyboard.press("ArrowRight"); // uncounted: beat 5 lasts 1.4 s, press within it
          pre = await st(page);
        } else {
          pre = await ensureBeat(page, n);
          await blur(page);
          pre = await st(page);
        }
        if (pre.n !== n) {
          check(S, `beat ${n} ${input}`, false, `could not be at beat ${n} when pressing (was ${pre.beat})`);
          continue;
        }
        const mark = await markInput(page);
        try {
          await press(page, input, size);
        } catch (e) {
          check(S, `at beat ${n} (${nameOf(n)}, ${pre.phase}) ${input}`, false, `the press failed: ${String(e).split("\n")[0].slice(0, 160)}`);
          continue;
        }
        await page.waitForTimeout(1200); // a slow page may handle the press a frame or two late
        const p = await readPress(page, mark);
        const want = expected(n, input);
        if (p.inputAt === null) {
          check(S, `at beat ${n} (${nameOf(n)}, ${pre.phase}) ${input}`, false, "no input event reached the page");
          continue;
        }
        if (p.before.some((b) => b !== nameOf(n))) {
          out(`NOT-PRESSED [${S}] at beat ${n} ${input} | beat ${n} ended by itself before the input event was made (${p.before.join(" > ")}); then ${p.after.join(" > ") || "no change"}`);
          continue;
        }
        // Beat 5 (1.4 s) can end by itself after the input was made but before a slow page handled
        // it: an "ended" whose time is past beat 5's own length from its start is that end.
        const firstChange = p.entries.find((x) => x.t >= p.inputAt && x.beat !== nameOf(n));
        if (n === 5 && BACK.has(input) && firstChange?.beat === "ended" && p.beatStartedAt?.beat === "handover" && firstChange.t - p.beatStartedAt.t >= 1350) {
          out(`NOT-PRESSED [${S}] at beat 5 ${input} | beat 5 ended by itself ${r(firstChange.t - p.beatStartedAt.t, 0)} ms after it began, ${r(firstChange.t - p.inputAt, 0)} ms after the input was made and before it was handled`);
          continue;
        }
        const landed = firstChange?.beat ?? nameOf(n);
        check(S, `at beat ${n} (${nameOf(n)}, ${pre.phase}) ${input} -> ${landed}`, landed === nameOf(want), `expected ${nameOf(want)}; changes after the input: ${p.after.join(" > ") || "none"}`);
      }
    }
    await ctx.close();
  });
}

// ---------------------------------------------------------------------------------------------
// One trackpad-like flick into beat 4: one step, and beat 4's flight is not cut short.
// ---------------------------------------------------------------------------------------------
section("flick", async () => {
  const S = "flick desktop far";
  const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
  await page.keyboard.press("x");
  await ensureBeat(page, 3);
  await settle(page, S, "flick start");
  await startSampler(page);
  await page.mouse.move(900, 250);
  await page.evaluate(() => (window.__wheelStamps = []));
  const mark = await markInput(page);
  // A trackpad flick: 45 wheel events made 16 ms apart with decaying deltas, each stamped with
  // the time it was made (as the OS does), sent through CDP as real mouse-wheel input.
  const c = await cdp(page);
  const madeAt0 = Date.now() / 1000;
  let delta = BREAK === "flick-spread" ? 140 : 140;
  for (let i = 0; i < 45; i += 1) {
    const spacing = BREAK === "flick-spread" ? 0.6 : 0.016; // break: events made 600 ms apart
    await c.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 900, y: 250, deltaX: 0, deltaY: Math.max(1, Math.round(delta)), timestamp: madeAt0 + i * spacing });
    delta *= 0.92;
  }
  const s = await settle(page, S, "flick end");
  const samples = await stopSampler(page);
  const p = await readPress(page, mark);
  const stamps = await page.evaluate(() => window.__wheelStamps);
  const madeGap = Math.max(...stamps.slice(1).map((x, i) => x.made - stamps[i].made));
  const handledGap = Math.max(...stamps.slice(1).map((x, i) => x.handled - stamps[i].handled));
  info(S, `${stamps.length} wheel events: largest gap between when they were made ${r(madeGap, 1)} ms, between when they were handled ${r(handledGap, 1)} ms`);
  const moving = samples.filter((x, i) => i > 0 && Math.hypot(...x.cam.map((v, k) => v - samples[i - 1].cam[k])) > 1e-4);
  const spanMs = moving.length ? moving[moving.length - 1].t - moving[0].t : 0;
  const total = Math.hypot(...samples[samples.length - 1].cam.map((v, k) => v - samples[0].cam[k]));
  let biggest = 0;
  for (let i = 1; i < samples.length; i += 1) biggest = Math.max(biggest, Math.hypot(...samples[i].cam.map((v, k) => v - samples[i - 1].cam[k])));
  check(S, "one flick is one step: lands on beat 4, not beat 5", s.beat === "rock" && p.after.length === 1 && p.after[0] === "rock", `beat=${s.beat} view=${s.view}; tour changes after the flick: ${p.after.join(" > ")}`);
  check(S, "beat 4's flight runs its course (camera moving for at least 1 s of its 1.4 s, not cut to the end)", spanMs >= 1000, `camera moved over ${r(spanMs, 0)} ms in ${moving.length} frames; largest frame step ${r(biggest, 1)} of total ${r(total, 1)}`);
  info(S, `shot ${await shot(page, "gt01-desktop-far-flick-beat4")}`);
  await ctx.close();
});

// ---------------------------------------------------------------------------------------------
// Reload mid-tour; a scroll after the end; the first step by itself.
// ---------------------------------------------------------------------------------------------
section("reload", async () => {
  const S = "reload desktop far";
  const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
  await page.keyboard.press("x");
  const before = await ensureBeat(page, 3);
  if (BREAK !== "reload-none") await page.reload({ waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await waitReady(page, "far");
  const s = await settle(page, S, "after reload");
  check(S, "a reload at beat 3 starts again at beat 1, waiting, at the Earth stop", before.n === 3 && s.beat === "intro" && s.phase === "waiting" && Math.abs(s.u - s.earthU) < 1e-3, `before=${before.beat} after=${s.beat}/${s.phase} u=${r(s.u)} earthU=${r(s.earthU)}`);
  await ctx.close();
});

section("after-end", async () => {
  const S = "after-end desktop far";
  const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
  await page.click('[data-testid="tour-skip"]');
  await waitFor(page, (x) => x.phase === "ended" && !x.settling);
  const a = await settle(page, S, "scroll after the end");
  await blur(page);
  await page.mouse.move(900, 250);
  for (let i = 0; i < 6; i += 1) {
    await page.mouse.wheel(0, BREAK === "after-end-none" ? 0 : -100);
    await page.waitForTimeout(60);
  }
  const b = await settle(page, S, "after the scroll");
  check(S, "a scroll after the end moves the camera along the Track, tour stays ended", b.phase === "ended" && Math.abs(b.u - a.u) > 1e-3, `u ${r(a.u)} -> ${r(b.u)}; dist ${r(a.dist, 1)} -> ${r(b.dist, 1)}`);
  await ctx.close();
});

section("autostep", async () => {
  const S = "autostep desktop far";
  {
    const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
    const t0 = Date.now();
    let steppedAt = null;
    while (Date.now() - t0 < 12_000) {
      const s = await st(page);
      if (s.beat !== "intro") {
        steppedAt = Date.now() - t0;
        break;
      }
      await page.waitForTimeout(100);
    }
    check(S, "with no input, beat 1 steps to beat 2 by itself at about 5 s, not before 4.5 s", steppedAt !== null && steppedAt >= 4500 && steppedAt <= 7500, `stepped at ${steppedAt} ms after the Scene was ready`);
    await page.waitForTimeout(500);
    info(S, `shot ${await shot(page, "gt01-desktop-far-autostep")} (about 0.5 s into beat 2)`);
    await ctx.close();
  }
  {
    const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
    await page.waitForTimeout(2000);
    await page.mouse.click(1150, 700);
    await page.waitForTimeout(9000);
    const s = await st(page);
    check(S, "a click at 2 s: no step by itself by 11 s", s.beat === "intro", `beat=${s.beat}`);
    await ctx.close();
  }
});

// ---------------------------------------------------------------------------------------------
// A NEO clicked while beat 2's pull-back plays: the panel opens, the beat holds, then resumes.
// ---------------------------------------------------------------------------------------------
section("hold", async () => {
  const S = "hold desktop far";
  const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
  await page.keyboard.press("x");
  await blur(page);
  await page.click('[data-testid="tour-next"]');
  // The far day's pills come on screen part-way through the 12 s pull-back: click the first.
  let pill = null;
  const t0 = Date.now();
  while (!pill && Date.now() - t0 < 12_000 && (await st(page)).phase === "playing") {
    pill = await page.evaluate(() => {
      const b = [...document.querySelectorAll('[data-testid^="neo-label-"]')].find((x) => {
        const rr = x.getBoundingClientRect();
        return !x.classList.contains("hidden") && !x.classList.contains("sr-only") && rr.width > 10 && rr.left >= 0 && rr.right <= innerWidth && rr.top >= 0 && rr.bottom <= innerHeight;
      });
      if (!b) return null;
      const rr = b.getBoundingClientRect();
      return { id: b.getAttribute("data-testid"), x: rr.left + rr.width / 2, y: rr.top + rr.height / 2 };
    });
    if (!pill) await page.waitForTimeout(150);
  }
  const playing = await st(page);
  info(S, `pill seen ${Date.now() - t0} ms into beat 2: ${pill?.id ?? "none"}`);
  if (!pill) {
    check(S, "a visible pill to click during beat 2", false, "none visible");
  } else {
    await page.mouse.click(pill.x, pill.y);
    await page.waitForTimeout(300);
    const a = await st(page);
    await page.waitForTimeout(1500);
    const b = await st(page);
    const panel = Boolean(await page.$('[data-testid="neo-panel"]'));
    check(S, "clicked while playing: the panel opens and the beat holds (camera still)", playing.phase === "playing" && panel && a.phase === "held" && Math.abs(a.dist - b.dist) < 1e-6, `before=${playing.phase} pill=${pill.id} panel=${panel} phase=${a.phase} dist ${r(a.dist, 3)} -> ${r(b.dist, 3)} (1.5 s)`);
    info(S, `shot ${await shot(page, "gt01-desktop-far-beat2-held")}`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    const c = await st(page);
    await page.waitForTimeout(1000);
    const d = await st(page);
    check(S, "closing the panel resumes the pull-back where it was", c.phase === "playing" && Math.abs(d.dist - c.dist) > 1e-3 && !(await page.$('[data-testid="neo-panel"]')), `phase=${c.phase} dist ${r(c.dist, 2)} -> ${r(d.dist, 2)}`);
    const e = await waitFor(page, (x) => x.phase === "waiting", { timeoutMs: 30_000 });
    check(S, "then beat 2 finishes at Today", e.beat === "pullback" && Math.abs(e.u - e.todayU) < 1e-3, `beat=${e.beat} u=${r(e.u)} todayU=${r(e.todayU)}`);
  }
  await ctx.close();
});

// ---------------------------------------------------------------------------------------------
// Reduced motion at each size; no WebGL; zero-NEO day.
// ---------------------------------------------------------------------------------------------
section("reduced", async () => {
  for (const size of ["desktop", "phone"]) {
    const S = `reduced ${size} far`;
    const { ctx, page } = await openPage({ size, fixture: "far", reduced: true });
    await page.waitForTimeout(8000);
    const s1 = await st(page);
    check(S, "opens on beat 1, still, and no step by itself after 8 s", s1.beat === "intro" && s1.phase === "waiting", `beat=${s1.beat} phase=${s1.phase}`);
    info(S, `shot ${await shot(page, `gt01-${size}-reduced-beat1`)}`);
    await startSampler(page);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(1500);
    const samples = await stopSampler(page);
    const s2 = await st(page);
    const distinct = new Set(samples.map((x) => x.dist.toFixed(4))).size;
    check(S, "a step cuts to beat 2's final frame (at most one change of camera, no easing)", s2.beat === "pullback" && s2.phase === "waiting" && distinct <= 2 && Math.abs(s2.u - s2.todayU) < 1e-3, `beat=${s2.beat} phase=${s2.phase} distinct camera distances over 1.5 s=${distinct}`);
    info(S, `shot ${await shot(page, `gt01-${size}-reduced-beat2`)}`);
    await ctx.close();
  }
});

section("nowebgl", async () => {
  const S = "no-webgl desktop";
  const { ctx, page } = await openPage({ size: "desktop", fixture: "far", noWebgl: BREAK !== "nowebgl-none" });
  await page.waitForSelector('[data-testid="fallback-beat1-intro"]', { timeout: 60_000 });
  const f = await page.evaluate(() => {
    const intro = document.querySelector('[data-testid="fallback-beat1-intro"]');
    const list = document.querySelector('[data-testid="no-webgl-fallback"]');
    return {
      tour: Boolean(document.querySelector('[data-testid="tour-hud"]')),
      heading: intro?.querySelector("h2")?.textContent,
      description: intro?.querySelector("p")?.textContent ?? "",
      link: intro?.querySelector("a")?.getAttribute("href"),
      before: Boolean(intro && list && intro.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
  });
  check(S, "no tour; heading, description and link head the accessible list", !f.tour && f.heading === "What are NEOs?" && /near-Earth object/.test(f.description) && /^https:/.test(f.link ?? "") && f.before, JSON.stringify(f));
  info(S, `shot ${await shot(page, "gt01-desktop-no-webgl")}`);
  await ctx.close();
});

section("empty", async () => {
  const S = "empty desktop";
  const { ctx, page } = await openPage({ size: "desktop", fixture: "empty" });
  await page.keyboard.press("x");
  const s = await settle(page, S, "zero-NEO beat 1");
  const text = await page.evaluate(() => document.querySelector('[data-testid="tour-beat1"]')?.textContent ?? "");
  check(S, "zero-NEO day: beat 1 gives the empty-day wording in place of names", s.beat === "intro" && /No NEOs have a Close approach/.test(text) && !/<ol/.test(text), `"${text.slice(0, 120)}"`);
  info(S, `shot ${await shot(page, "gt01-desktop-empty-beat1")}`);
  const seen = [];
  for (let i = 0; i < 4; i += 1) {
    await blur(page);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(400);
    seen.push((await st(page)).beat);
  }
  check(S, "zero-NEO day has no beat 4: pullback, light, then the end", JSON.stringify(seen.slice(0, 3)) === JSON.stringify(["pullback", "light", "handover"]) || JSON.stringify(seen.slice(0, 3)) === JSON.stringify(["pullback", "light", "ended"]), JSON.stringify(seen));
  await ctx.close();
});

// ---------------------------------------------------------------------------------------------
// "View from here" at beats 1, 2 and 3: the tour ends and the visitor keeps the view.
// ---------------------------------------------------------------------------------------------
section("view", async () => {
  for (const n of [1, 2, 3]) {
    const S = `view-from-here desktop far beat ${n}`;
    const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
    await page.keyboard.press("x");
    await ensureBeat(page, n);
    if (n !== 2) await settle(page, S, "open a panel");
    else await page.waitForTimeout(3000); // beat 2 still playing its pull-back
    // Open a panel the way a visitor can at this beat. Beats 1 and 2: the far day's NEOs are
    // off screen, so through "Today's NEOs list". Beat 3: Tab to a marker and press Enter.
    let opened = null;
    if (n < 3) {
      await page.getByRole("button", { name: "Today's NEOs list" }).click();
      await page.click('[data-testid="list-open-panel-fx-far-1"]');
      opened = "neo-label-fx-far-1";
    } else {
      for (let i = 0; i < 25 && !opened; i += 1) {
        await page.keyboard.press("Tab");
        const id = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? "");
        if (id.startsWith("neo-label-")) {
          await page.keyboard.press("Enter");
          opened = id;
        }
      }
    }
    info(S, `panel opened from ${n < 3 ? "Today's NEOs list" : "a marker by Tab and Enter"} at ${(await st(page)).beat}`);
    await page.waitForTimeout(400);
    const panel = Boolean(await page.$('[data-testid="neo-panel"]'));
    const held = await st(page);
    if (!panel) {
      check(S, "a NEO panel opened from a marker", false, `focused=${opened}`);
      await ctx.close();
      continue;
    }
    await page.click('[data-testid="neo-view-from-here"]');
    await page.waitForTimeout(3500);
    const s = await settle(page, S, "the view");
    await page.waitForTimeout(3000);
    const later = await st(page);
    check(S, "3 s later nothing has moved: track position, camera distance and view target unchanged", Math.abs(later.u - s.u) < 1e-6 && Math.abs(later.dist - s.dist) < 1e-3 && later.view === s.view, `u ${r(s.u, 4)} -> ${r(later.u, 4)}; dist ${r(s.dist, 2)} -> ${r(later.dist, 2)}; view ${s.view} -> ${later.view}`);
    const want = opened.replace("neo-label-", "");
    const tgtLen = Math.hypot(...s.tgt);
    check(S, "the tour ends and the visitor keeps the view they asked for (camera at the rock, nothing eased to Today)", held.phase === "held" && s.phase === "ended" && s.view === want && tgtLen > 1.5, `held=${held.phase} phase=${s.phase} view=${s.view} (asked ${want}) target |${r(tgtLen, 2)}| u=${r(s.u)} todayU=${r(s.todayU)} dist=${r(s.dist, 2)}`);
    info(S, `shot ${await shot(page, `gt01-desktop-far-view-from-here-beat${n}`)}`);
    await ctx.close();
  }
});

// ---------------------------------------------------------------------------------------------
// Skip's layout, sampled every frame: no one-frame jump; the Distances control mounts after.
// Phone Skip from beat 4 is also the blank-screen investigation: shots during the leave.
// ---------------------------------------------------------------------------------------------
async function skipLayout(size, n, S, shotsPrefix) {
  const { ctx, page } = await openPage({ size, fixture: "far" });
  await page.keyboard.press("x");
  await ensureBeat(page, n);
  await waitFor(page, (x) => x.phase === "waiting", { timeoutMs: 30_000 });
  const before = await settle(page, S, "Skip");
  await startSampler(page);
  const t0 = Date.now();
  await page.click('[data-testid="tour-skip"]');
  const shotsTaken = [];
  if (shotsPrefix) {
    for (const at of [300, 1000, 2000]) {
      await page.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
      shotsTaken.push(await shot(page, `${shotsPrefix}-t${at}`));
    }
  }
  await waitFor(page, (x) => x.phase === "ended" && !x.settling, { timeoutMs: 20_000 });
  const after = await settle(page, S, "after Skip");
  const samples = await stopSampler(page);
  const jump = largestModeJump(samples);
  const firstControl = samples.findIndex((x) => x.control);
  const exitMode = size === "phone" ? 1 : 0;
  check(S, `Skip from beat ${n}: distanceMode moves ${r(before.mode)} -> ${r(after.mode)} with no one-frame jump`, Math.abs(after.mode - exitMode) < 1e-3 && isTweenStep(jump), `largest frame change ${r(jump.d)} over ${r(jump.dt, 0)} ms at sample ${jump.i} of ${samples.length}`);
  check(S, "the Distances control mounts only once the layout has reached its value", firstControl > 0 && Math.abs(samples[firstControl].mode - exitMode) < 1e-3 && samples.slice(firstControl).every((x) => Math.abs(x.mode - exitMode) < 1e-3), `first frame with the control: ${firstControl} (mode ${r(samples[firstControl]?.mode)})`);
  return { ctx, page, samples, before, after, t0, shotsTaken };
}
section("skip-layout", async () => {
  {
    const S = "skip-layout desktop far beat 3";
    const { ctx, page, before } = await skipLayout("desktop", 3, S);
    check(S, "beat 3 on the far desktop day was drawn compressed before Skip", before.mode > 0.99, `mode=${r(before.mode)}`);
    info(S, `shot ${await shot(page, "gt01-desktop-far-skip-from-beat3")}`);
    await ctx.close();
  }
  {
    const S = "skip-layout phone far beat 1";
    const { ctx, page } = await skipLayout("phone", 1, S);
    info(S, `shot ${await shot(page, "gt01-phone-far-skip-from-beat1")}`);
    await ctx.close();
  }
  {
    const S = "skip-layout phone far beat 4";
    const { ctx, page, samples, shotsTaken } = await skipLayout("phone", 4, S, "gt01-phone-far-skip-from-beat4");
    const start = samples[0].t;
    const firstMove = samples.find((x) => x.mode > 1e-3);
    check(S, "leaving beat 4's view: compression waits for the leave move (about 1.4 s)", firstMove && firstMove.t - start >= 1200, `first compressed frame at ${r(firstMove ? firstMove.t - start : -1, 0)} ms after Skip`);
    info(S, `shots during the leave: ${shotsTaken.join(", ")}; end ${await shot(page, "gt01-phone-far-skip-from-beat4-end")}`);
    await ctx.close();
  }
});

// ---------------------------------------------------------------------------------------------
// The two other phone paths that leave a rock toward the compressed layout.
// ---------------------------------------------------------------------------------------------
section("phone-compress", async () => {
  {
    const S = "phone-compress far step back 4->3";
    const { ctx, page } = await openPage({ size: "phone", fixture: "far" });
    await page.keyboard.press("x");
    await ensureBeat(page, 4);
    await waitFor(page, (x) => x.phase === "waiting", { timeoutMs: 30_000 });
    await settle(page, S, "step back");
    await startSampler(page);
    await blur(page);
    const t0 = Date.now();
    await page.keyboard.press("ArrowUp");
    const shots = [];
    for (const at of [300, 1000, 2000]) {
      await page.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
      shots.push(await shot(page, `gt01-phone-far-back-4to3-t${at}`));
    }
    const s = await settle(page, S, "beat 3 after the step back");
    const samples = await stopSampler(page);
    const firstMove = samples.find((x) => x.mode > 1e-3);
    const jump = largestModeJump(samples);
    check(S, "beat 3 again, compressed only after the leave move, no jump", s.beat === "light" && s.mode > 0.99 && firstMove && firstMove.t - samples[0].t >= 1200 && isTweenStep(jump), `beat=${s.beat} mode=${r(s.mode)} first compressed frame ${r(firstMove ? firstMove.t - samples[0].t : -1, 0)} ms; largest frame change ${r(jump.d)}`);
    info(S, `shots ${shots.join(", ")}; end ${await shot(page, "gt01-phone-far-back-4to3-end")}`);
    await ctx.close();
  }
  {
    const S = "phone-compress far Skip during beat 5";
    const { ctx, page } = await openPage({ size: "phone", fixture: "far" });
    await page.keyboard.press("x");
    await ensureBeat(page, 4);
    await waitFor(page, (x) => x.phase === "waiting", { timeoutMs: 30_000 });
    await settle(page, S, "beat 5");
    await startSampler(page);
    await blur(page);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(300);
    const at5 = await st(page);
    await page.click('[data-testid="tour-skip"]');
    const shots = [];
    for (const at of [700, 2000]) {
      await page.waitForTimeout(at === 700 ? 400 : 1300);
      shots.push(await shot(page, `gt01-phone-far-skip-in-beat5-t${at}`));
    }
    await waitFor(page, (x) => x.phase === "ended" && !x.settling, { timeoutMs: 20_000 });
    const s = await settle(page, S, "end");
    const samples = await stopSampler(page);
    const firstMove = samples.find((x) => x.mode > 1e-3);
    const jump = largestModeJump(samples);
    check(S, "Skip 0.3 s into beat 5: compression still waits out the leave move, no jump", at5.beat === "handover" && s.mode > 0.99 && firstMove && firstMove.t - samples[0].t >= 1200 && isTweenStep(jump), `at press: ${at5.beat}; first compressed frame ${r(firstMove ? firstMove.t - samples[0].t : -1, 0)} ms after beat 5 began; largest frame change ${r(jump.d)}`);
    info(S, `shots ${shots.join(", ")}; end ${await shot(page, "gt01-phone-far-skip-in-beat5-end")}`);
    await ctx.close();
  }
});

// ---------------------------------------------------------------------------------------------
// Beat 1's list: a real wheel over the list and over the heading, the keys, a real finger.
// ---------------------------------------------------------------------------------------------
/** scrollTop once a scroll has started (up to 6 s) and then held still for 0.6 s. */
async function waitScroll(page, from = 0) {
  const read = () => page.evaluate(() => document.querySelector('[data-testid="tour-beat1-scroll"]').scrollTop);
  const start = Date.now();
  let v = await read();
  while (v === from && Date.now() - start < 6000) {
    await page.waitForTimeout(100);
    v = await read();
  }
  let still = 0;
  while (still < 4 && Date.now() - start < 15_000) {
    await page.waitForTimeout(150);
    const next = await read();
    still = next === v ? still + 1 : 0;
    v = next;
  }
  return v;
}
section("list", async () => {
  {
    const S = "list desktop busy";
    const { ctx, page } = await openPage({ size: "desktop", fixture: "busy" });
    await page.keyboard.press("x");
    await settle(page, S, "list");
    const box = await rect(page, '[data-testid="tour-beat1-scroll"]');
    await page.mouse.move(box.left + box.width / 2, box.top + box.height / 2);
    await page.mouse.wheel(0, BREAK === "list-wrong-place" ? 0 : 100);
    const a = await waitScroll(page);
    check(S, "a real wheel over the list scrolls it and does not step", a > 0 && (await st(page)).beat === "intro", `scrollTop=${a}`);
    await page.evaluate(() => (document.querySelector('[data-testid="tour-beat1-scroll"]').scrollTop = 0));
    await page.waitForTimeout(800);
    const h = await rect(page, "#tour-beat1-heading");
    await page.mouse.move(h.left + 20, h.top + h.height / 2);
    await page.mouse.wheel(0, 100);
    const b = await waitScroll(page);
    check(S, "a real wheel over the heading scrolls the list and does not step", b > 0 && (await st(page)).beat === "intro", `scrollTop=${b}`);
    await page.evaluate(() => (document.querySelector('[data-testid="tour-beat1-scroll"]').scrollTop = 0));
    await page.waitForTimeout(800);
    await page.focus('[data-testid="tour-beat1-scroll"]');
    for (let i = 0; i < 2; i += 1) await page.keyboard.press(BREAK === "list-wrong-key" ? "x" : "ArrowDown");
    const c = await waitScroll(page);
    check(S, "ArrowDown with the list focused scrolls it (read after it settles) and does not step", c > 0 && (await st(page)).beat === "intro", `scrollTop=${c}`);
    info(S, `shot ${await shot(page, "gt01-desktop-busy-beat1-scrolled")}`);
    await ctx.close();
  }
  {
    const S = "list phone busy";
    const { ctx, page } = await openPage({ size: "phone", fixture: "busy" });
    if (BREAK === "list-no-touch-scroll") {
      await page.addStyleTag({ content: '[data-testid="tour-beat1-scroll"]{overflow-y:hidden!important}' });
    }
    await page.keyboard.press("x");
    await settle(page, S, "touch scroll");
    const box = await rect(page, '[data-testid="tour-beat1-scroll"]');
    const before = await page.evaluate(() => document.querySelector('[data-testid="tour-beat1-scroll"]').scrollTop);
    await swipe(page, -90, { x: box.left + box.width / 2, y: box.top + box.height - 10, steps: 12 });
    const after = await waitScroll(page);
    check(S, "a real finger swipe on the list scrolls it and does not step", before === 0 && after > 0 && (await st(page)).beat === "intro", `scrollTop ${before} -> ${after}`);
    info(S, `shot ${await shot(page, "gt01-phone-busy-beat1-touch-scrolled")}`);
    await ctx.close();
  }
});

// ---------------------------------------------------------------------------------------------
// Keyboard: Tab order, Tab never steps, the live region, the list; Enter on a marker at beats 1-4.
// ---------------------------------------------------------------------------------------------
section("keyboard", async () => {
  {
    const S = "keyboard desktop far";
    const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
    const order = [];
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press("Tab");
      order.push(
        await page.evaluate(() => {
          const a = document.activeElement;
          const inTitle = Boolean(a?.closest("[data-title-card]") || a?.closest("header"));
          return `${inTitle ? "title-card:" : ""}${a?.getAttribute("data-testid") ?? a?.getAttribute("aria-label") ?? a?.textContent?.trim().slice(0, 24) ?? a?.tagName.toLowerCase()}`;
        }),
      );
    }
    const s = await st(page);
    const skipAt = order.indexOf("tour-skip");
    check(S, "Tab: the title card row first (its card and the Today's NEOs list button, as on master), then Skip, then Next; Tab never steps", skipAt > 0 && order.slice(0, skipAt).every((x) => x.startsWith("title-card:")) && order[skipAt + 1] === "tour-next" && s.beat === "intro", order.join(" > "));
    const live = await page.evaluate(() => document.querySelector('[data-testid="tour-live-region"]')?.textContent ?? "");
    check(S, "the polite live region holds beat 1's heading and description, once", (live.match(/What are NEOs\?/g) ?? []).length === 1 && /near-Earth object/.test(live), `"${live.slice(0, 90)}..."`);
    const list = await page.evaluate(() => ({ li: document.querySelectorAll('[data-testid="tour-beat1"] ol > li').length, buttons: document.querySelectorAll('[data-testid="tour-beat1"] ol button').length }));
    check(S, "the names are a real list, not buttons", list.li === 4 && list.buttons === 0, JSON.stringify(list));
    const taps = await page.evaluate(() => ["tour-skip", "tour-next"].map((id) => { const b = document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect(); return [id, Math.round(b.width), Math.round(b.height)]; }));
    check(S, "Skip and Next have 44 px tap areas", taps.every(([, w, h]) => w >= 44 && h >= 44), JSON.stringify(taps));
    await ctx.close();
  }
  for (let n = 1; n <= 4; n += 1) {
    const S = `marker desktop far beat ${n}`;
    const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
    await page.keyboard.press("x");
    await ensureBeat(page, n);
    await waitFor(page, (x) => x.phase === "waiting", { timeoutMs: 30_000 });
    await settle(page, S, "Tab to a marker");
    await blur(page);
    let focused = null;
    for (let i = 0; i < 25 && !focused; i += 1) {
      await page.keyboard.press("Tab");
      const f = await page.evaluate(() => {
        const a = document.activeElement;
        const id = a?.getAttribute("data-testid") ?? "";
        if (!id.startsWith("neo-label-")) return null;
        const b = a.getBoundingClientRect();
        return { id, w: b.width, h: b.height, x: b.left, y: b.top, srOnly: a.classList.contains("sr-only") };
      });
      if (f) focused = f;
    }
    if (!focused) {
      // Where the NEOs are, projected from the camera: none on screen means nothing to reach.
      const onScreen = await page.evaluate(() => {
        const g = window.__scene.get();
        let n = 0;
        g.scene.traverse((o) => {
          if (!o.name?.startsWith("neo-")) return;
          const p = o.getWorldPosition(o.position.clone()).project(g.camera);
          if (p.z < 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1) n += 1;
        });
        return n;
      });
      if (onScreen === 0) {
        out(`NOT-APPLICABLE [${S}] no NEO is on screen at this beat (0 projected inside the viewport), so no marker is in the tab order; a panel opens from Today's NEOs list (section view)`);
        await ctx.close();
        continue;
      }
      check(S, "a marker on screen is reachable by Tab", false, `no marker took focus in 25 Tabs; ${onScreen} NEOs project on screen`);
      await ctx.close();
      continue;
    }
    await page.waitForTimeout(1200); // a frame or two under SwiftShader
    const shown = await page.evaluate((id) => { const b = document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect(); return { w: b.width, h: b.height, x: b.left, y: b.top }; }, focused.id);
    check(S, "the focused marker shows its whole pill inside the viewport (focus never sits on nothing)", shown.w > 20 && shown.h > 10 && shown.x >= 0 && shown.x + shown.w <= 1280 && shown.y >= 0 && shown.y + shown.h <= 800, `${focused.id} ${JSON.stringify(shown)}`);
    if (n === 3) info(S, `shot ${await shot(page, "gt01-desktop-far-beat3-marker-focused")}`);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    const a = await st(page);
    const panel = Boolean(await page.$('[data-testid="neo-panel"]'));
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    const b = await st(page);
    check(S, "Enter on it opens its panel and holds the tour; Esc closes it and the tour goes on", panel && a.phase === "held" && b.phase !== "held" && b.phase !== "ended" && b.n === n, `panel=${panel} phase ${a.phase} -> ${b.phase} beat=${b.beat}`);
    await ctx.close();
  }
});

// ---------------------------------------------------------------------------------------------
// Phone: the compressed label on a step back to beat 1; tap areas; pinch; drag at beat 4.
// ---------------------------------------------------------------------------------------------
section("phone-misc", async () => {
  {
    const S = "compressed-label phone far step back 2->1";
    const { ctx, page } = await openPage({ size: "phone", fixture: "far" });
    await page.keyboard.press("x");
    await blur(page);
    await page.keyboard.press("ArrowRight");
    await waitFor(page, (x) => x.phase === "waiting", { timeoutMs: 30_000 });
    const s2 = await settle(page, S, "step back");
    await startSampler(page);
    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(400);
    info(S, `shot ${await shot(page, "gt01-phone-far-back-2to1-t400")}`);
    await settle(page, S, "beat 1 again");
    const samples = await stopSampler(page);
    const after = samples.filter((x) => x.beat === "intro");
    const both = after.filter((x) => x.label && x.block).length;
    const labelFirst = after[0]?.label;
    check(S, "the label stays while the picture is still compressed; beat 1's block never overlaps it and then shows", s2.mode > 0.99 && labelFirst === true && both === 0 && after[after.length - 1].block && !after[after.length - 1].label, `mode before=${r(s2.mode)}; first intro frame label=${labelFirst}; frames with both=${both}; last frame block=${after[after.length - 1]?.block} label=${after[after.length - 1]?.label}`);
    await ctx.close();
  }
  {
    const S = "taps phone far";
    const { ctx, page } = await openPage({ size: "phone", fixture: "far" });
    const taps = await page.evaluate(() => ["tour-skip", "tour-next"].map((id) => { const b = document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect(); return [id, Math.round(b.width), Math.round(b.height), Math.round(b.bottom)]; }));
    check(S, "Skip and Next: 44 px tap areas on the bottom edge", taps.every(([, w, h, bottom]) => w >= 44 && h >= 44 && bottom >= 844 - 24), JSON.stringify(taps));
    // A real two-finger pinch at beat 1.
    await page.keyboard.press("x");
    const a = await settle(page, S, "pinch");
    const c = await cdp(page);
    await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 170, y: 450, id: 1 }, { x: 220, y: 470, id: 2 }] });
    for (let i = 1; i <= 10; i += 1) {
      await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 170 - i * 8, y: 450 - i * 8, id: 1 }, { x: 220 + i * 8, y: 470 + i * 8, id: 2 }] });
      await page.waitForTimeout(16);
    }
    await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const b = await settle(page, S, "after pinch");
    check(S, "a real two-finger pinch does nothing during the tour (camera and beat unchanged)", b.beat === "intro" && Math.abs(b.dist - a.dist) < 1e-6, `dist ${r(a.dist, 4)} -> ${r(b.dist, 4)} beat=${b.beat}`);
    await ctx.close();
  }
  {
    const S = "drag desktop far beat 4";
    const { ctx, page } = await openPage({ size: "desktop", fixture: "far" });
    await page.keyboard.press("x");
    await ensureBeat(page, 4);
    await waitFor(page, (x) => x.phase === "waiting", { timeoutMs: 30_000 });
    const a = await settle(page, S, "drag");
    await page.mouse.move(1000, 300);
    await page.mouse.down();
    for (let i = 1; i <= 10; i += 1) await page.mouse.move(1000 - i * 20, 300, { steps: 1 });
    await page.mouse.up();
    const b = await settle(page, S, "after drag");
    check(S, "a drag at beat 4 does not end the tour; the beat stays 4", b.beat === "rock" && b.phase === "waiting", `beat=${b.beat} phase=${b.phase}`);
    info(S, `known gap (connected-system 20, NeoViewLayer.tsx): view before=${a.view} after=${b.view}; target |${r(Math.hypot(...a.tgt), 2)}| -> |${r(Math.hypot(...b.tgt), 2)}|`);
    info(S, `shot ${await shot(page, "gt01-desktop-far-beat4-after-drag")}`);
    await ctx.close();
  }
});

// ---------------------------------------------------------------------------------------------
// `master` (run with --base at a master dev server): a phone leaving a NEO view, for comparison.
// ---------------------------------------------------------------------------------------------
section("master-leave", async () => {
  const S = "master phone leave a NEO view";
  const { ctx, page } = await openPage({ size: "phone", fixture: null, master: true });
  await page.waitForTimeout(9000); // master's 6 s pull-back on load
  await page.keyboard.press("]");
  await page.waitForTimeout(3000);
  const inView = await page.evaluate(() => { const c = window.__scene.controlsRef?.current ?? window.__scene.get().controls; return Math.hypot(c.target.x, c.target.y, c.target.z); });
  info(S, `after ]: orbit target |${r(inView, 2)}| (non-zero: in a NEO view); shot ${await shot(page, "master-phone-in-neo-view")}`);
  await page.keyboard.press("Escape");
  const t0 = Date.now();
  for (const at of [300, 1000, 2000, 4000]) {
    await page.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
    info(S, `shot ${await shot(page, `master-phone-leave-neo-view-t${at}`)}`);
  }
  await ctx.close();
});

// ---------------------------------------------------------------------------------------------
try {
  const startAll = Date.now();
  for (const { name, fn } of sections) {
    if (ONLY ? !ONLY.has(name) : name === "master-leave") continue;
    const t = Date.now();
    try {
      await fn();
    } catch (e) {
      check(name, "section ran to its end", false, String(e).split("\n")[0].slice(0, 240));
    }
    info(name, `took ${Math.round((Date.now() - t) / 1000)} s`);
  }
  info("all", `took ${Math.round((Date.now() - startAll) / 1000)} s; page errors: ${pageErrors.length ? pageErrors.join(" || ") : "none"}`);
} finally {
  await browser.close();
  out(`TOTAL ${passCount} passed, ${failCount} failed (label ${LABEL}${BREAK ? `, break ${BREAK}` : ""})`);
  fs.writeFileSync(OUTPUT, `${lines.join("\n")}\n`);
}
