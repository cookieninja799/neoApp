/**
 * Runtime check for guided-tour ticket 26 (the "Next to be reached: NAME, in TIME" line under the
 * light clock), 2026-12-11.
 *
 * Usage (dev server: `npx next dev -p 3049`):
 *   node check.mjs                          every section; writes output.txt and shots/
 *   node check.mjs --label=x                output-x.txt and shots-x/
 *   node check.mjs --only=beat3-desktop-far some sections (beat3-, ruler-, reduced-)
 *   --base=http://localhost:3049 (default)
 *
 * Everything is read from outside the code under test: `window.__tour` (dev only) for the tour and
 * the day's NEOs, and the DOM. A sampler reads, in one pass per animation frame, the line, the
 * clock and every NEO's own countdown label, so no comparison spans two frames.
 *
 * To take a shot at a chosen light time the page's `performance.now` can be slowed and its
 * `requestAnimationFrame` held (both wrapped before the app loads). The app's code is not touched.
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
const BASE = args.base ?? "http://localhost:3049";
const ONLY = args.only ? new Set(args.only.split(",")) : null;
const LABEL = args.label ?? null;
const SHOTS = path.join(HERE, LABEL ? `shots-${LABEL}` : "shots");
const OUTPUT = path.join(HERE, LABEL ? `output-${LABEL}.txt` : "output.txt");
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

const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 },
};

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const pageErrors = [];

/** Before the app loads: a clock that can be slowed, and frames that can be held. */
function installTimeControl() {
  const realNow = performance.now.bind(performance);
  const realRaf = window.requestAnimationFrame.bind(window);
  let base = realNow();
  let virtualBase = base;
  let factor = 1;
  performance.now = () => virtualBase + (realNow() - base) * factor;
  window.__setRate = (f) => {
    virtualBase = performance.now();
    base = realNow();
    factor = f;
  };
  window.__realRaf = realRaf;
  window.__frozen = false;
  window.requestAnimationFrame = (cb) =>
    realRaf(function run(ts) {
      if (window.__frozen) realRaf(run);
      else cb(ts);
    });
}

/** In-page: `__sample()` reads the line, the clock and every countdown in one pass. */
async function installSampler(page) {
  await page.evaluate(() => {
    const q = (id) => document.querySelector(`[data-testid="${id}"]`);
    const drawn = (el) => {
      if (!el) return false;
      const cs = getComputedStyle(el);
      const b = el.getBoundingClientRect();
      return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0.05 && b.width > 1 && b.height > 1;
    };
    const rect = (el) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return [b.left, b.top, b.right, b.bottom].map((v) => Math.round(v * 10) / 10);
    };
    /** The box of the words themselves. */
    const textRect = (el) => {
      if (!el) return null;
      const range = document.createRange();
      range.selectNodeContents(el);
      const b = range.getBoundingClientRect();
      return [b.left, b.top, b.right, b.bottom].map((v) => Math.round(v * 10) / 10);
    };
    const seconds = (text) => {
      const m = text?.match(/(?:(\d+) h )?(?:(\d+) min ?)?(?:(\d+(?:\.\d+)?) s)?/);
      if (!m || !m[0].trim()) return null;
      return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
    };
    window.__seconds = seconds;
    window.__sample = (kind) => {
      const t = window.__tour.getTour();
      // `name` is the id here, so which NEO is picked can be judged apart from how it is written;
      // `display` is the name on the NEO's own pill.
      const neos = [...window.__tour.getScene().track.neoStops]
        .map((s) => ({ id: s.neoId, name: s.neoId, display: q(`neo-label-${s.neoId}`)?.querySelector(".font-medium")?.textContent.trim() ?? null, d: s.neoDistance }))
        .sort((a, b) => a.d - b.d || a.id.localeCompare(b.id));
      const lineEl = q(kind === "tour" ? "tour-next-arrival" : "ruler-next-arrival");
      const lineRaw = lineEl?.textContent ?? null;
      let line = lineRaw;
      for (const n of neos) if (n.display) line = line?.replace(`: ${n.display}, in `, `: ${n.id}, in `) ?? null;
      const clockEl = q(kind === "tour" ? "tour-light-clock" : "ruler-clock");
      const amountEl = kind === "tour" ? q("tour-light-clock-amount") : clockEl;
      const countdowns = neos.map((n) => ({ ...n, words: q(`ruler-arrival-words-${n.id}`)?.textContent ?? null }));
      const counting = countdowns.filter((c) => /^light reaches it in /.test(c.words ?? ""));
      const allReached = countdowns.every((c) => c.words === "light has reached it");
      const expected = counting.length
        ? `Next to be reached: ${counting[0].name}, in ${counting[0].words.replace("light reaches it in ", "")}`
        : null;
      let amount = amountEl?.textContent ?? null;
      let traveled = null;
      if (amount !== null) {
        if (kind === "tour") traveled = seconds(amount.split(" · ")[0]);
        else {
          const m = amount.match(/light time traveled (.*?)(?:Next to be reached|$)/);
          traveled = m ? seconds(m[1]) : null;
        }
      }
      return {
        t: performance.now(),
        beat: t.phase === "ended" ? "ended" : t.beat?.id,
        line,
        lineRaw,
        pillName: counting[0]?.display ?? null,
        lineInClock: lineEl ? Boolean(clockEl?.contains(lineEl)) : null,
        lineDrawn: drawn(lineEl),
        expected,
        nextId: counting[0]?.id ?? null,
        allReached,
        amount,
        traveled,
        play: q("ruler-play")?.textContent ?? null,
        countdowns: countdowns.map((c) => `${c.id}=${c.words}`),
      };
    };
    /** The line's box against everything near it. */
    window.__geometry = (kind) => {
      const lineEl = q(kind === "tour" ? "tour-next-arrival" : "ruler-next-arrival");
      if (!lineEl) return null;
      const clockEl = q(kind === "tour" ? "tour-light-clock" : "ruler-clock");
      const fixed = {};
      if (kind === "tour") {
        const cap = q("tour-caption-light");
        if (drawn(cap)) fixed.caption = rect(cap);
        fixed.skip = rect(q("tour-skip"));
        fixed.next = rect(q("tour-next"));
        fixed.clockHeading = textRect(clockEl.children[0]);
        fixed.clockAmount = textRect(q("tour-light-clock-amount"));
      } else {
        fixed.playButton = rect(q("ruler-play"));
        document.querySelectorAll('[data-testid^="ruler-rate-"]').forEach((b) => (fixed[b.dataset.testid] = rect(b)));
        const row = q("dim-line-row");
        if (drawn(row)) fixed.dimLine = rect(row);
      }
      const labels = [];
      for (const el of document.querySelectorAll('[data-testid^="neo-label-"], [data-testid^="ruler-arrival-"], [data-testid^="ruler-ring-label-"], [data-testid="tour-compressed-label"], [data-title-card]')) {
        const id = el.dataset.testid ?? "title-card";
        if (id.startsWith("ruler-arrival-words-") || el.classList.contains("sr-only") || !drawn(el)) continue;
        labels.push({ id, rect: rect(el) });
      }
      const r = {
        vw: innerWidth,
        vh: innerHeight,
        line: textRect(lineEl),
        lineBox: rect(lineEl),
        lineHeightPx: parseFloat(getComputedStyle(lineEl).lineHeight),
        fontPx: parseFloat(getComputedStyle(lineEl).fontSize),
        clock: rect(clockEl),
        panel: kind === "ruler" ? rect(q("ruler-hud")) : null,
        fixed,
        labels,
      };
      // How wide the line would be with the pill's name in place of the id (edited and put back).
      const node = lineEl.firstChild;
      const text = node.nodeValue;
      const s = window.__sample(kind);
      if (s.nextId && s.pillName) {
        node.nodeValue = text.replace(`: ${s.nextId}, in `, `: ${s.pillName}, in `);
        r.named = { text: node.nodeValue, rect: textRect(lineEl) };
        node.nodeValue = text;
      }
      // The same page without the line: where the clock block and the caption would sit.
      const was = lineEl.style.display;
      lineEl.style.display = "none";
      r.without = {
        clock: rect(clockEl),
        caption: kind === "tour" ? rect(q("tour-caption-light")) : null,
        panel: kind === "ruler" ? rect(q("ruler-hud")) : null,
      };
      lineEl.style.display = was;
      r.with = { caption: kind === "tour" ? rect(q("tour-caption-light")) : null };
      return r;
    };
    /** Sample every frame while `__watch` names a kind; slow or hold at a chosen light time. */
    window.__samples = [];
    window.__watch = null;
    window.__slowAt = null;
    window.__freezeAt = null;
    const frame = () => {
      if (window.__watch && !window.__frozen) {
        const s = window.__sample(window.__watch);
        const inScope = window.__watch === "tour" ? s.beat === "light" : s.play !== null;
        if (inScope && s.amount !== null) {
          window.__samples.push(s);
          if (window.__slowAt !== null && s.traveled >= window.__slowAt) {
            window.__slowAt = null;
            window.__setRate(0.05);
          }
          if (window.__freezeAt !== null && s.traveled >= window.__freezeAt) {
            window.__freezeAt = null;
            window.__frozen = true;
          }
        }
      }
      window.__realRaf(frame);
    };
    window.__realRaf(frame);
  });
}

async function openPage({ size, fixture, reduced = false }) {
  const ctx = await browser.newContext({ ...SIZES[size], reducedMotion: reduced ? "reduce" : "no-preference" });
  await ctx.addInitScript(installTimeControl);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => pageErrors.push(`${size}/${fixture}: ${String(e).slice(0, 200)}`));
  await page.goto(`${BASE}/?fixture=${fixture}`, { waitUntil: "domcontentloaded" });
  // Beat 1 steps on by itself after 5 s unless the visitor does something: disarm it.
  await page.waitForFunction(
    () => {
      if (!window.__tour) return false;
      const t = window.__tour.getTour();
      if (t.phase === "ended" || t.beat?.id !== "intro" || !t.autoStepArmed) return true;
      document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
      return !window.__tour.getTour().autoStepArmed;
    },
    null,
    { timeout: 120_000, polling: 20 },
  );
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.waitForFunction(() => Boolean(window.__tour && window.__scene && window.__tour.getScene().track), null, { timeout: 120_000 });
  await page.waitForFunction((id) => Boolean(document.querySelector(`[data-testid="neo-label-${id}"]`)), `fx-${fixture}-1`, { timeout: 90_000 });
  await page.waitForTimeout(500);
  await installSampler(page);
  return { ctx, page };
}

const click = (page, id) => page.evaluate((i) => document.querySelector(`[data-testid="${i}"]`).click(), id);
const waitBeat = (page, beat, phase = null, timeout = 90_000) =>
  page.waitForFunction(
    ([b, p]) => {
      const t = window.__tour.getTour();
      const now = t.phase === "ended" ? "ended" : t.beat?.id;
      return now === b && (!p || t.phase === p);
    },
    [beat, phase],
    { timeout, polling: 50 },
  );
async function shot(page, name) {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), timeout: 60_000 });
  return `${name}.png`;
}
const overlap = (a, b) => a && b && a[0] < b[2] - 0.5 && b[0] < a[2] - 0.5 && a[1] < b[3] - 0.5 && b[1] < a[3] - 0.5;
const fmt = (r) => (r ? `[${r.map((v) => Math.round(v)).join(",")}]` : "none");

async function dayData(page, S) {
  const neos = await page.evaluate(() =>
    [...window.__tour.getScene().track.neoStops]
      .map((s) => ({ id: s.neoId, name: s.neoId, lightSeconds: (s.neoDistance * 6371) / 299792.458 }))
      .sort((a, b) => a.lightSeconds - b.lightSeconds),
  );
  info(S, `the day, nearest first (light seconds from the track's distances): ${neos.map((n) => `${n.name} ${n.lightSeconds.toFixed(2)}`).join("; ")}`);
  return neos;
}

/** Checks over every sampled frame of one run. */
function checkRun(S, samples, neos, where) {
  info(S, `${where}: ${samples.length} frames sampled; ${samples.filter((s) => s.line !== null).length} with the line`);
  const misnamed = samples.filter((s) => s.lineRaw !== null && s.pillName !== null && !s.lineRaw.startsWith(`Next to be reached: ${s.pillName}, in `));
  check(
    S,
    `${where}: the line writes the NEO's name as its own pill does`,
    samples.some((s) => s.lineRaw !== null) && misnamed.length === 0,
    misnamed.length ? `${misnamed.length} frames differ, first: line "${misnamed[0].lineRaw}", pill "${misnamed[0].pillName}"` : "",
  );
  const wrong = samples.filter((s) => s.line !== null && s.line !== s.expected);
  check(
    S,
    `${where}: every frame that has the line names the nearest NEO whose countdown is not at zero, with that countdown's time`,
    samples.some((s) => s.line !== null) && wrong.length === 0,
    wrong.length
      ? `${wrong.length} frames differ, first: line "${wrong[0].line}" expected "${wrong[0].expected}" at ${wrong[0].amount}; ${wrong[0].countdowns.join(" | ")}`
      : `e.g. "${samples.find((s) => s.line)?.line}"`,
  );
  // Against the day's own data: light time of the named NEO minus light traveled is the time shown.
  const offData = samples.filter((s) => {
    if (s.line === null || s.traveled === null) return false;
    const next = neos.find((n) => s.line.startsWith(`Next to be reached: ${n.name}, in `));
    if (!next) return true;
    const shown = parseTime(s.line.split(", in ")[1]);
    // Both readings are rounded: to 0.1 s under a minute, to 1 s above; the ruler panel's clock
    // also drops the decimals from 10 s on.
    const tolerance = next.lightSeconds > 59 || s.traveled > 59 ? 1.1 : where === "ruler panel" && s.traveled >= 9.95 ? 0.56 : 0.11;
    return Math.abs(next.lightSeconds - s.traveled - shown) > tolerance;
  });
  check(
    S,
    `${where}: the time shown is the NEO's light time (from the day's data) minus the clock's light time`,
    offData.length === 0,
    offData.length ? `${offData.length} frames off, first: "${offData[0].line}" with clock "${offData[0].amount}"` : "within rounding",
  );
  const missing = samples.filter((s) => s.line === null && s.expected !== null && s.traveled > 0 && (where !== "ruler panel" || /Pause/i.test(s.play)));
  check(S, `${where}: the line is there on every running frame while some NEO is still ahead`, missing.length === 0, missing.length ? `${missing.length} frames without it, first at "${missing[0].amount}", expected "${missing[0].expected}"` : "");
  let ups = [];
  let downs = 0;
  const order = [];
  let prev = null;
  for (const s of samples) {
    if (s.line === null) continue;
    const name = s.line.slice("Next to be reached: ".length, s.line.lastIndexOf(", in "));
    const time = parseTime(s.line.split(", in ")[1]);
    if (order.at(-1) !== name) order.push(name);
    if (prev && prev.name === name) {
      if (time > prev.time + 1e-6) ups.push(`${name}: ${prev.time} then ${time}`);
      if (time < prev.time - 1e-6) downs += 1;
    }
    prev = { name, time };
  }
  check(S, `${where}: the time counts down and never up for the same NEO`, downs > 0 && ups.length === 0, `${downs} decreases; increases: ${ups.slice(0, 3).join("; ") || "none"}`);
  const ranks = order.map((n) => neos.findIndex((x) => x.name === n));
  check(S, `${where}: the names come nearest first, ending on the farthest`, ranks.every((r, i) => r >= 0 && (i === 0 || r > ranks[i - 1])) && ranks.at(-1) === neos.length - 1, order.join(" > "));
  const reached = samples.filter((s) => s.allReached);
  check(S, `${where}: once every NEO is reached the line is gone`, reached.every((s) => s.line === null), `${reached.length} sampled frames with every NEO reached; with the line: ${reached.filter((s) => s.line !== null).length}`);
}
function parseTime(text) {
  const m = text.match(/(?:(\d+) h ?)?(?:(\d+) min ?)?(?:(\d+(?:\.\d+)?) s)?/);
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

function checkGeometry(S, g, where, size) {
  if (!check(S, `${where}: the line can be measured in the shot's frame`, g !== null)) return;
  info(S, `${where}: line words ${fmt(g.line)} (font ${g.fontPx} px, line height ${g.lineHeightPx} px, box height ${(g.lineBox[3] - g.lineBox[1]).toFixed(0)} px), clock block ${fmt(g.clock)} (without the line ${fmt(g.without.clock)})`);
  check(S, `${where}: the line's words are inside the ${g.vw}x${g.vh} viewport`, g.line[0] >= -0.5 && g.line[1] >= -0.5 && g.line[2] <= g.vw + 0.5 && g.line[3] <= g.vh + 0.5, fmt(g.line));
  check(S, `${where}: the line is on one row`, g.line[3] - g.line[1] < g.lineHeightPx * 1.6, `words ${(g.line[3] - g.line[1]).toFixed(0)} px tall`);
  const hits = Object.entries(g.fixed).filter(([, r]) => overlap(g.line, r)).map(([k, r]) => `${k} ${fmt(r)}`);
  check(S, `${where}: the line overlaps none of ${Object.keys(g.fixed).join(", ")}`, hits.length === 0, hits.join("; "));
  if (g.panel) {
    check(S, `${where}: the line is inside the ruler panel, and the panel inside the viewport`, g.line[0] >= g.panel[0] && g.line[2] <= g.panel[2] && g.line[3] <= g.panel[3] && g.panel[1] >= 0 && g.panel[3] <= g.vh, `panel ${fmt(g.panel)} (without the line ${fmt(g.without.panel)})`);
  }
  if (g.named) info(S, `${where}: with the pill's name instead ("${g.named.text}") the words would be ${fmt(g.named.rect)}`);
  const lineHits = g.labels.filter((l) => overlap(g.line, l.rect)).map((l) => l.id);
  const blockHits = g.labels.filter((l) => overlap(g.clock, l.rect)).map((l) => l.id);
  const withoutHits = g.labels.filter((l) => overlap(g.without.clock, l.rect)).map((l) => l.id);
  info(S, `${where} (${size}), Scene labels: under the line ${lineHits.join(", ") || "none"}; under the clock block with the line ${blockHits.join(", ") || "none"}; under it without the line ${withoutHits.join(", ") || "none"}`);
  if (g.with.caption && g.without.caption) {
    const capWith = g.labels.filter((l) => overlap(g.with.caption, l.rect)).map((l) => l.id);
    const capWithout = g.labels.filter((l) => overlap(g.without.caption, l.rect)).map((l) => l.id);
    info(S, `${where} (${size}), caption ${fmt(g.with.caption)} (without the line ${fmt(g.without.caption)}); labels under it: ${capWith.join(", ") || "none"} (without: ${capWithout.join(", ") || "none"})`);
  }
}

async function beat3Section(size, fixture) {
  const S = `beat3 ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    const neos = await dayData(page, S);
    await click(page, "tour-next");
    await waitBeat(page, "pullback", "waiting");
    await page.waitForTimeout(500);
    check(S, "no line before beat 3", (await page.$('[data-testid="tour-next-arrival"]')) === null);
    // Hold the frame mid-run: 4.5 s of light on the far day (the prototype shot is at 4.59 s),
    // 3 s on the close day. The far day runs fast past the Moon's orbit, so slow the clock there.
    await page.evaluate((far) => {
      window.__watch = "tour";
      window.__slowAt = far ? 1.15 : null;
      window.__freezeAt = far ? 4.3 : 3;
    }, fixture === "far");
    await click(page, "tour-next");
    await waitBeat(page, "light", null, 20_000);
    await page.waitForFunction(() => window.__frozen, null, { timeout: 150_000, polling: 100 });
    await page.waitForTimeout(500);
    const mid = await page.evaluate(() => ({ s: window.__sample("tour"), g: window.__geometry("tour") }));
    info(S, `mid-run frame held: clock "${mid.s.amount}", line "${mid.s.lineRaw}" (next NEO's pill: "${mid.s.pillName}"); countdowns ${mid.s.countdowns.join(" | ")}`);
    check(S, "mid-run: the line is drawn inside the clock block, for the next NEO, with its countdown's time", mid.s.lineDrawn && mid.s.lineInClock && mid.s.line === mid.s.expected, `"${mid.s.line}" vs "${mid.s.expected}"`);
    info(S, `shot ${await shot(page, `beat3-${size}-${fixture}-mid`)}`);
    checkGeometry(S, mid.g, "beat 3 mid-run", size);
    await page.evaluate(() => {
      window.__setRate(1);
      window.__frozen = false;
    });
    await page.waitForFunction(() => window.__samples.some((s) => s.allReached), null, { timeout: 240_000, polling: 200 });
    await page.waitForTimeout(3000);
    const end = await page.evaluate(() => ({ s: window.__sample("tour"), all: window.__samples }));
    check(S, "after the last NEO is reached the line is gone, the clock still there", end.s.allReached && end.s.line === null && end.s.amount !== null, `beat ${end.s.beat}, clock "${end.s.amount}", line ${end.s.line}`);
    info(S, `shot ${await shot(page, `beat3-${size}-${fixture}-end`)}`);
    checkRun(S, end.all, neos, "beat 3");
  } finally {
    await ctx.close();
  }
}

async function rulerSection(size, fixture) {
  const S = `ruler ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture });
  try {
    const neos = await dayData(page, S);
    await click(page, "tour-skip");
    await waitBeat(page, "ended", null, 20_000);
    await page.waitForTimeout(4000);
    const visible = (id) => page.isVisible(`[data-testid="${id}"]`);
    if (!(await visible("dim-line-light"))) {
      await click(page, "dim-line-more");
      await page.waitForTimeout(500);
    }
    await click(page, "dim-line-light");
    await page.waitForSelector('[data-testid="ruler-play"]', { state: "visible", timeout: 20_000 });
    await page.waitForTimeout(800);
    check(S, "no line before Play", (await page.$('[data-testid="ruler-next-arrival"]')) === null);
    await page.evaluate(() => {
      window.__watch = "ruler";
    });
    await click(page, "ruler-play");
    await page.waitForFunction(() => window.__samples.filter((s) => s.line !== null && s.traveled > 0).length >= 4, null, { timeout: 60_000, polling: 100 });
    // Pause mid-run: the line stays.
    await click(page, "ruler-play");
    await page.waitForTimeout(1200);
    const paused = await page.evaluate(() => ({ s: window.__sample("ruler"), g: window.__geometry("ruler") }));
    check(S, "paused mid-run: the line stays, inside the clock, and matches the countdown", paused.s.lineDrawn && paused.s.lineInClock && paused.s.line === paused.s.expected, `play "${paused.s.play}", clock "${paused.s.amount}"`);
    info(S, `shot ${await shot(page, `ruler-${size}-${fixture}-paused`)}`);
    checkGeometry(S, paused.g, "ruler panel", size);
    // Resume at the slowest rate offered that crosses the day in 30 s or less.
    const rate = await page.evaluate((farthest) => {
      const rates = [...document.querySelectorAll('[data-testid^="ruler-rate-"]')].map((b) => Number(b.dataset.testid.replace("ruler-rate-", ""))).sort((a, b) => a - b);
      const pick = rates.find((r) => (farthest * 1.1) / r <= 30) ?? rates.at(-1);
      document.querySelector(`[data-testid="ruler-rate-${pick}"]`).click();
      return pick;
    }, neos.at(-1).lightSeconds);
    info(S, `resumed at ${rate}x`);
    await click(page, "ruler-play");
    await page.waitForFunction(() => window.__samples.some((s) => s.allReached) || (window.__samples.length > 10 && /Run|Play/i.test(window.__sample("ruler").play)), null, { timeout: 300_000, polling: 200 });
    await page.waitForFunction(() => !/Pause/i.test(window.__sample("ruler").play), null, { timeout: 120_000, polling: 200 });
    await page.waitForTimeout(1500);
    const end = await page.evaluate(() => ({ s: window.__sample("ruler"), all: window.__samples }));
    check(S, "after the run ends the line is gone, the panel's clock still there", end.s.line === null && end.s.amount !== null, `play "${end.s.play}", clock "${end.s.amount}"`);
    info(S, `shot ${await shot(page, `ruler-${size}-${fixture}-end`)}`);
    checkRun(S, end.all, neos, "ruler panel");
  } finally {
    await ctx.close();
  }
}

async function reducedSection(size, fixture) {
  const S = `reduced ${size} ${fixture}`;
  const { ctx, page } = await openPage({ size, fixture, reduced: true });
  try {
    await click(page, "tour-next");
    await waitBeat(page, "pullback", null, 20_000);
    await page.waitForTimeout(1500);
    await click(page, "tour-next");
    await waitBeat(page, "light", null, 20_000);
    await page.waitForTimeout(3000);
    check(S, "reduced motion, beat 3: no next-arrival line", (await page.$('[data-testid="tour-next-arrival"], [data-testid="ruler-next-arrival"]')) === null);
  } finally {
    await ctx.close();
  }
}

const SECTIONS = {};
for (const size of ["desktop", "phone"]) {
  for (const fixture of ["far", "close"]) {
    SECTIONS[`beat3-${size}-${fixture}`] = () => beat3Section(size, fixture);
    SECTIONS[`ruler-${size}-${fixture}`] = () => rulerSection(size, fixture);
  }
  SECTIONS[`reduced-${size}`] = () => reducedSection(size, "far");
}

const started = Date.now();
for (const [name, fn] of Object.entries(SECTIONS)) {
  if (ONLY && !ONLY.has(name)) continue;
  try {
    await fn();
  } catch (e) {
    check(name, "the section ran", false, String(e).split("\n")[0].slice(0, 300));
  }
}
await browser.close();
check("all", "no page errors", pageErrors.length === 0, pageErrors.join("; "));
out(`TOTAL: ${passCount} passed, ${failCount} failed, of ${passCount + failCount} (${Math.round((Date.now() - started) / 1000)} s)`);
fs.writeFileSync(OUTPUT, `${lines.join("\n")}\n`);
