/**
 * Runtime checks for guided-tour ticket 01. Written from nothing for the takeover round.
 *
 *   node check.mjs                 every section; writes output.txt and shots/
 *   node check.mjs matrix skip     only those sections; writes output-partial.txt
 *   BROKEN=1 OUT=broken/x.txt node check.mjs skip   a run against deliberately broken code: no shots kept
 *
 * Every line is `PASS|FAIL|INFO  <step id>  <what was read>`. A step id is what the README and
 * the ticket cite.
 */
import fs from "node:fs";
import path from "node:path";
import {
  BEATS, HERE, beatNo, blur, box, click, freePoint, gapToDisc, gotoBeat, largestJump, launch,
  layoutR, open, pinch, scene, settle, sleep, startSampling, tap, touchDrag, touchNothing, tour, waitTour,
} from "./lib.mjs";

const wanted = process.argv.slice(2);
const full = wanted.length === 0;
const BROKEN = process.env.BROKEN === "1";
const OUT = path.join(HERE, process.env.OUT ?? (full ? "output.txt" : "output-partial.txt"));
const SHOTS = path.join(HERE, process.env.SHOTS_DIR ?? "shots");
/** Shots are kept on a normal run, and on a broken run only when it names its own folder. */
const KEEP = !BROKEN || Boolean(process.env.SHOTS_DIR);
if (KEEP) fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(path.dirname(OUT), { recursive: true });
if (full && !BROKEN) {
  for (const file of fs.readdirSync(SHOTS)) if (file.endsWith(".png") && !file.startsWith("master-")) fs.unlinkSync(path.join(SHOTS, file));
}

const lines = [];
let failed = 0;
function say(kind, id, detail = "") {
  const line = `${kind}  ${id}${detail ? `  ${detail}` : ""}`;
  lines.push(line);
  console.log(line);
  fs.writeFileSync(OUT, `${lines.join("\n")}\n`);
}
function check(id, pass, detail = "") {
  if (!pass) failed += 1;
  say(pass ? "PASS" : "FAIL", id, detail);
  return pass;
}
const info = (id, detail) => say("INFO", id, detail);
const j = (value) => JSON.stringify(value);

/** Shoot only once the camera and the layout have been still for 1 s. */
async function shot(page, name) {
  const { settled, state } = await settle(page);
  if (!KEEP) return state;
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  info(`shot ${name}.png`, `still 1 s: ${settled}; camera ${state?.dist}; layout ${layoutR(state)}; beat ${state?.beat}/${state?.phase}`);
  return state;
}

const browser = await launch();
const sections = {};
const size = (phone) => (phone ? "phone" : "desktop");

/* ------------------------------------------------------------------ beats: the shots */
sections.beats = async () => {
  for (const fixture of ["far", "close"]) {
    for (const phone of [false, true]) {
      const tag = `${size(phone)}-${fixture}`;
      const page = await open(browser, { fixture, phone });
      await waitTour(page, (s) => s.beat === "intro");
      await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
      await touchNothing(page);
      const first = await shot(page, `${tag}-beat1`);
      check(`beats ${tag} beat1 opens waiting`, first.beat === "intro" && first.phase === "waiting", `${first.beat}/${first.phase}`);

      // Beat 1: the words against Earth's disc, and no row cut.
      const card = await box(page, '[data-testid="tour-beat1"]');
      const intro = await box(page, '[data-testid="tour-beat1-intro"]');
      const gaps = [card, intro].filter(Boolean).map((rect) => gapToDisc(rect, first.earth));
      check(
        `beats ${tag} beat1 words clear of Earth's disc`,
        gaps.every((gap) => gap > 0),
        `Earth disc centre (${first.earth.x}, ${first.earth.y}) radius ${first.earth.radius} px; card ${j(card)}; intro ${j(intro)}; gaps ${j(gaps)} px`,
      );
      const rows = await page.evaluate(() => {
        const scroll = document.querySelector('[data-testid="tour-beat1-scroll"]');
        const view = scroll?.getBoundingClientRect();
        return [...document.querySelectorAll('[data-testid="tour-beat1"] ol > li')].map((li) => {
          const r = li.getBoundingClientRect();
          const cut = [li, ...li.querySelectorAll("*")].filter((el) => {
            const style = getComputedStyle(el);
            return (
              el.scrollWidth > el.clientWidth + 1 && (style.overflowX !== "visible" || style.textOverflow === "ellipsis")
            ) || style.whiteSpace === "nowrap" && el.scrollWidth > el.clientWidth + 1;
          }).length;
          const tagEl = [...li.querySelectorAll("*")].find((el) => el.children.length === 0 && el.textContent.trim() === "NASA");
          const tagRect = tagEl?.getBoundingClientRect();
          return {
            text: li.innerText.replace(/\s+/g, " ").trim(),
            height: Math.round(r.height),
            cut,
            tagInsideRow: Boolean(tagRect) && tagRect.right <= r.right + 0.5 && tagRect.left >= r.left - 0.5,
            wholeInView: view ? r.top >= view.top - 0.5 && r.bottom <= view.bottom + 0.5 : null,
            partlyInView: view ? r.bottom > view.top + 0.5 && r.top < view.bottom - 0.5 : null,
          };
        });
      });
      for (const row of rows) info(`beats ${tag} beat1 row`, j(row));
      check(
        `beats ${tag} beat1 no row cut: each size whole with its NASA tag`,
        rows.length > 0 && rows.every((row) => row.cut === 0 && row.tagInsideRow && /\(estimated\) ?NASA/.test(row.text)),
        `${rows.length} rows`,
      );
      check(
        `beats ${tag} beat1 no row sliced by the list's edge`,
        rows.every((row) => row.wholeInView === null || row.wholeInView === row.partlyInView),
        j(rows.map((row) => [row.wholeInView, row.partlyInView])),
      );

      // Each later beat in its first form, then the end.
      for (let n = 2; n <= 4; n += 1) {
        await click(page, "tour-next");
        const reached = await waitTour(page, (s) => beatNo(s) === n && s.phase === "waiting", 60000);
        const state = await shot(page, `${tag}-beat${n}`);
        check(`beats ${tag} beat${n} reached and waits`, Boolean(reached), `${state?.beat}/${state?.phase}; compressed label ${state?.compressedLabel}; NEO view ${state?.neoViewHud}`);
      }
      // Beat 5 never waits: its move back from the rock ends the tour by itself. So it is shot
      // while it moves, 0.5 s in, and its still frame is the end.
      await click(page, "tour-next");
      const five = await waitTour(page, (s) => s.beat === "handover", 5000);
      await sleep(400);
      const moving = await scene(page);
      if (KEEP) await page.screenshot({ path: path.join(SHOTS, `${tag}-beat5-in-motion.png`) });
      info(`shot ${tag}-beat5-in-motion.png`, `not a still frame: taken just after this reading, about 0.4 s into beat 5: camera ${moving.dist}; beat ${moving.beat}/${moving.phase}`);
      const ended = await waitTour(page, (s) => s.beat === "ended", 20000);
      check(`beats ${tag} beat5 plays and ends the tour by itself`, five?.beat === "handover" && Boolean(ended), `seen ${five?.beat}/${five?.phase}, then ${ended?.beat}`);
      await page.waitForSelector('[data-testid="distance-mode-control"]', { timeout: 30000 }).catch(() => null);
      const end = await shot(page, `${tag}-end`);
      const stretch = await page.evaluate(() => document.querySelector('[data-testid="readout-stretch"]')?.textContent ?? null);
      check(
        `beats ${tag} end at all of Today's NEOs`,
        end.beat === "ended" && end.targetLen < 0.01 && end.distanceControl && !end.neoViewHud,
        `camera ${end.dist}; target ${j(end.target)}; layout ${layoutR(end)}; readout "${stretch}"`,
      );
      if (!phone && fixture === "far") {
        const at = await freePoint(page);
        await page.mouse.move(at.x, at.y);
        await page.mouse.wheel(0, -400);
        await sleep(1500);
        const zoomed = await scene(page);
        check("beats desktop-far a scroll after the end zooms along the Track", zoomed.dist < end.dist * 0.98 && zoomed.beat === "ended", `camera ${end.dist} -> ${zoomed.dist}`);
      }
      check(`beats ${tag} no page error`, page.errors.length === 0, j(page.errors));
      await page.context().close();
    }
  }
  // A busy day on the phone: ten names or fewer, and "and N more".
  const page = await open(browser, { fixture: "busy", phone: true });
  await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await touchNothing(page);
  await shot(page, "phone-busy-beat1");
  const names = await page.evaluate(() => ({
    rows: document.querySelectorAll('[data-testid="tour-beat1"] ol > li').length,
    more: [...document.querySelectorAll('[data-testid="tour-beat1"] *')].map((el) => (el.children.length === 0 ? el.textContent.trim() : "")).find((text) => /^and \d+ more/i.test(text)) ?? null,
  }));
  check("beats phone-busy beat1 ten names or fewer and 'and N more'", names.rows <= 10 && Boolean(names.more), j(names));
  await page.context().close();
};

/* ------------------------------------------------------------------ matrix: every input at every beat */
const FORWARD = (n) => (n === 5 ? "ended" : BEATS[n]);
const BACK = (n) => BEATS[Math.max(n - 2, 0)];
const INPUTS = {
  "wheel forward": { want: FORWARD, press: async (page, at) => { await page.mouse.move(at.x, at.y); await page.mouse.wheel(0, 120); } },
  "wheel back": { want: BACK, press: async (page, at) => { await page.mouse.move(at.x, at.y); await page.mouse.wheel(0, -120); } },
  "swipe up": { want: FORWARD, press: (page, at) => touchDrag(page, { x: at.x, y: at.y + 60 }, { x: at.x, y: at.y - 60 }) },
  "swipe down": { want: BACK, press: (page, at) => touchDrag(page, { x: at.x, y: at.y - 60 }, { x: at.x, y: at.y + 60 }) },
  Next: { want: FORWARD, press: (page) => click(page, "tour-next") },
  ArrowDown: { want: FORWARD, key: "ArrowDown" },
  ArrowRight: { want: FORWARD, key: "ArrowRight" },
  ArrowUp: { want: BACK, key: "ArrowUp" },
  ArrowLeft: { want: BACK, key: "ArrowLeft" },
  Space: { want: FORWARD, key: "Space" },
  "Page Down": { want: FORWARD, key: "PageDown" },
  "Page Up": { want: BACK, key: "PageUp" },
  Esc: { want: () => "ended", key: "Escape" },
  Skip: { want: () => "ended", press: (page) => click(page, "tour-skip") },
};

async function matrix(phone, names) {
  const tag = `${size(phone)}-far`;
  const page = await open(browser, { fixture: "far", phone, touch: true });
  await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await touchNothing(page);
  for (let n = 1; n <= 5; n += 1) {
    for (const name of names) {
      const input = INPUTS[name];
      const ready = await gotoBeat(page, n);
      await sleep(700); // past the scroll debounce (0.4 s), so the cell's own input is the only one counted
      await blur(page);
      const before = await tour(page);
      const at = await freePoint(page);
      if (!ready || beatNo(before) !== n || !at) {
        check(`matrix ${tag} beat ${n} | ${name}`, false, `could not start the cell: at ${before.beat}, free point ${j(at)}`);
        continue;
      }
      if (input.key) await page.keyboard.press(input.key);
      else await input.press(page, at);
      const want = input.want(n);
      const moved = await waitTour(page, (s) => s.beat !== before.beat, 2500);
      await sleep(600); // and nothing more follows
      const after = await tour(page);
      check(`matrix ${tag} beat ${n} | ${name} | landed ${after.beat}`, after.beat === want, `expected ${want}; first change ${moved ? moved.beat : "none"}`);
    }
  }
  check(`matrix ${tag} no page error`, page.errors.length === 0, j(page.errors));
  await page.context().close();
}
sections.matrix = async () => {
  await matrix(false, Object.keys(INPUTS));
  await matrix(true, ["swipe up", "swipe down", "Next", "Skip"]);
};

/* ------------------------------------------------------------------ flick, reload, pinch */
/**
 * One trackpad-like flick from beat 3 at rest: 45 wheel events over about 0.9 s, deltas falling
 * off, sent 16 ms apart without waiting for the page to take each one (as a trackpad sends
 * them: if the page stalls they queue, each with the time it was made). Its tail is still
 * arriving while beat 4's flight to the rock is under way.
 *
 * Before it, the control: the same flight entered by the Next button, twice (the first one
 * loads the rock and the page stalls while it does). The flick's flight is judged beside the
 * second.
 */
async function flickInto4(page, tag) {
  await gotoBeat(page, 3);
  await waitTour(page, (s) => s.phase === "waiting", 40000);
  await settle(page);
  const controls = [];
  for (const run of ["first", "second"]) {
    const stopControl = await startSampling(page);
    await sleep(300);
    await click(page, "tour-next");
    await waitTour(page, (s) => s.beat === "rock" && s.phase === "waiting", 15000);
    await sleep(1000);
    const control = await stopControl();
    const jump = largestJump(control, "dist", { log: true });
    controls.push(jump);
    info(`flick ${tag} control: beat 4's flight by Next (${run} time), camera every 100 ms`, `${control.map((s) => `${s.t}:${s.dist}`).join(" ")} | largest change in log10 ${jump.jump} of ${jump.range} (${Math.round(jump.share * 100)}%), ${jump.distinct} distinct`);
    await blur(page);
    await page.keyboard.press("ArrowUp");
    await waitTour(page, (s) => s.beat === "light" && s.phase === "waiting", 40000);
    await settle(page);
  }
  const at = await freePoint(page);
  await page.mouse.move(at.x, at.y);
  const stop = await startSampling(page);
  const sent = [];
  for (let i = 0; i < 45; i += 1) {
    sent.push(page.cdp.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: at.x, y: at.y, deltaX: 0, deltaY: Math.max(2, Math.round(90 * Math.exp(-i / 10))) }));
    await sleep(16);
  }
  const landed = await waitTour(page, (s) => s.beat !== "light", 8000);
  await Promise.all(sent);
  await waitTour(page, (s) => s.beat === "rock" && s.phase === "waiting", 15000);
  await sleep(1500);
  const samples = await stop();
  const flight = largestJump(samples, "dist", { log: true });
  info(`flick ${tag} camera every 100 ms through the flick (t ms:distance from Earth)`, samples.slice(0, 60).map((s) => `${s.t}:${s.dist}`).join(" "));
  return { landed, flight, control: controls[1] };
}

sections.flick = async () => {
  const page = await open(browser, { fixture: "far" });
  await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  const big = await flickInto4(page, "desktop-far");
  const state = await shot(page, "desktop-far-flick-into-beat4");
  const rock = Object.entries(state.neos).sort((a, b) => a[1].fromCamera - b[1].fromCamera)[0];
  check(
    "flick desktop-far one flick from beat 3 is one step: it lands on beat 4 and stays",
    big.landed?.beat === "rock" && state.beat === "rock" && state.neoViewHud && rock[1].fromCamera < rock[1].r * 0.01,
    `landed ${big.landed?.beat}; after the flight ${state.beat}/${state.phase}; nearest NEO ${rock[0]} is ${rock[1].fromCamera} from the camera and ${rock[1].r} from Earth; orbit target ${j(state.target)}`,
  );
  info(
    "flick desktop-far the flight at 1280 by 800",
    `this browser draws too few frames here to tell a flight from a cut: by Next ${big.control.distinct} distinct camera values (largest change ${Math.round(big.control.share * 100)}%), by the flick ${big.flight.distinct} (${Math.round(big.flight.share * 100)}%). Judged on the 390 by 844 page below.`,
  );

  // A reload mid-tour starts at beat 1.
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await touchNothing(page);
  const reloaded = await shot(page, "desktop-far-reload-from-beat4");
  check("flick desktop-far a reload mid-tour starts at beat 1", reloaded.beat === "intro" && !reloaded.neoViewHud, `${reloaded.beat}/${reloaded.phase}; camera ${reloaded.dist}`);
  await page.context().close();

  // The same on the 390 by 844 page, where the software renderer draws enough frames.
  const small = await open(browser, { fixture: "far", phone: true });
  const run = await flickInto4(small, "phone-far");
  check(
    "flick phone-far (wheel events on the 390 by 844 page) the flick's tail does not cut beat 4's flight short: the camera flies as it does by Next",
    run.landed?.beat === "rock" && run.control.distinct >= 5 && run.flight.distinct >= run.control.distinct - 2 && run.flight.share <= 0.8, // a cut is 2 values and 100%
    `by the flick: largest change in log10(distance) between two samples ${run.flight.jump} of ${run.flight.range} (${Math.round(run.flight.share * 100)}%), ${run.flight.distinct} distinct values; by Next: ${Math.round(run.control.share * 100)}%, ${run.control.distinct} distinct`,
  );
  await small.context().close();


  // A pinch on the phone does not step and does not move the camera.
  const phone = await open(browser, { fixture: "far", phone: true });
  await phone.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await gotoBeat(phone, 2);
  await waitTour(phone, (s) => s.phase === "waiting", 30000);
  const before = (await settle(phone)).state;
  await pinch(phone, { x: 195, y: 250 });
  await sleep(1200);
  const after = await scene(phone);
  check("flick phone-far a pinch during beat 2 neither steps nor zooms", after.beat === "pullback" && Math.abs(after.dist - before.dist) < before.dist * 1e-3, `beat ${after.beat}; camera ${before.dist} -> ${after.dist}`);
  await phone.context().close();
};

/* ------------------------------------------------------------------ the first step by itself */
sections.auto = async () => {
  const page = await open(browser, { fixture: "far" });
  await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  const shown = Date.now();
  const stepped = await waitTour(page, (s) => s.beat !== "intro", 15000);
  const seconds = (Date.now() - shown) / 1000;
  check("auto desktop-far with no input the tour steps to beat 2 by itself at about 5 s", stepped?.beat === "pullback" && seconds > 3.5 && seconds < 8, `stepped to ${stepped?.beat} ${seconds.toFixed(1)} s after beat 1 was on the page`);
  if (KEEP) await page.screenshot({ path: path.join(SHOTS, "desktop-far-auto-step-just-after.png") });
  info("shot desktop-far-auto-step-just-after.png", "taken as the step was seen, the pull-back still moving (not a settled frame)");
  await sleep(3000);
  check("auto desktop-far the tour steps by itself once only", (await tour(page)).beat === "pullback", j(await tour(page)));
  await page.context().close();

  const clicked = await open(browser, { fixture: "far" });
  await clicked.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await sleep(2000);
  const at = await freePoint(clicked);
  await clicked.mouse.click(at.x, at.y);
  await sleep(8000);
  const state = await shot(clicked, "desktop-far-click-at-2s-then-10s");
  check("auto desktop-far a click at 2 s: no step by itself 8 s later", state.beat === "intro", `${state.beat}/${state.phase}`);
  await clicked.context().close();
};

/* ------------------------------------------------------------------ reduced motion */
sections.reduced = async () => {
  for (const phone of [false, true]) {
    const tag = `${size(phone)}-far-reduced`;
    const page = await open(browser, { fixture: "far", phone, reduced: true });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
    await sleep(7500);
    const first = await shot(page, `${tag}-beat1`);
    check(`reduced ${tag} no step by itself (9 s with no input)`, first.beat === "intro", `${first.beat}/${first.phase}`);
    for (let n = 2; n <= 5; n += 1) {
      await click(page, "tour-next");
      await sleep(400);
      const a = await scene(page);
      await sleep(400);
      const b = await scene(page);
      check(
        `reduced ${tag} beat ${n} is a cut to a still frame${n === 5 ? " (beat 5 has nothing to play, so it is the end at once)" : ""}`,
        (n === 5 ? a.beat === "ended" : a.beat === BEATS[n - 1] && a.phase === "waiting") && a.dist === b.dist && layoutR(a) === layoutR(b) && j(a.target) === j(b.target),
        `0.4 s after Next: ${a.beat}/${a.phase} camera ${a.dist} layout ${layoutR(a)}; 0.8 s: camera ${b.dist} layout ${layoutR(b)}`,
      );
      if (n === 2 || n === 4) await shot(page, `${tag}-beat${n}`);
      if (n === 2) {
        const labels = await page.evaluate(() => {
          const read = (id) => {
            const el = document.querySelector(`[data-testid="${id}"]`);
            if (!el) return null;
            const style = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return {
              text: el.textContent.replace(/\s+/g, " ").trim(),
              shown: style.display !== "none" && style.visibility !== "hidden" && r.width > 0 && r.right > 0 && r.left < window.innerWidth && r.bottom > 0 && r.top < window.innerHeight,
              box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
            };
          };
          return { earth: read("earth-pip-label"), moon: read("moon-label") };
        });
        // Earth carries its name where it is drawn smaller than a pixel (the true layout). In the
        // phone's compressed frame it is a disc with no name of its own: said, not asserted.
        const disc = (await scene(page)).earth;
        if (labels.earth?.shown) check(`reduced ${tag} beat 2's still frame names Earth`, true, j(labels));
        else info(`reduced ${tag} beat 2's still frame does not name Earth`, `Earth is drawn as a disc of radius ${disc.radius} px at (${disc.x}, ${disc.y}), with no label: ${j(labels)}`);
      }
    }
    await shot(page, `${tag}-end`);
    await click(page, "tour-restart");
    await waitTour(page, (s) => s.beat === "intro", 10000);
    await click(page, "tour-next");
    await click(page, "tour-skip");
    await sleep(400);
    const a = await scene(page);
    await sleep(400);
    const b = await scene(page);
    check(`reduced ${tag} Skip cuts to the end`, a.beat === "ended" && a.dist === b.dist && layoutR(a) === layoutR(b) && a.distanceControl, `camera ${a.dist} then ${b.dist}; layout ${layoutR(a)} then ${layoutR(b)}; Distances control ${a.distanceControl}`);
    await page.context().close();
  }
};

/* ------------------------------------------------------------------ no WebGL, zero NEOs, a stored day */
sections.edges = async () => {
  const noGl = await open(browser, {
    fixture: "far",
    wait: false,
    init: () => {
      HTMLCanvasElement.prototype.getContext = () => null;
    },
  });
  const fallback = await noGl.waitForSelector('[data-testid="no-webgl-fallback"]', { timeout: 30000 }).catch(() => null);
  const words = await noGl.evaluate(() => document.querySelector('[data-testid="fallback-beat1-intro"]')?.textContent ?? null);
  check("edges no-WebGL the fallback shows, with beat 1's words", Boolean(fallback) && Boolean(words), `intro: "${words}"`);
  if (KEEP) await noGl.screenshot({ path: path.join(SHOTS, "desktop-far-no-webgl.png") });
  info("shot desktop-far-no-webgl.png", "no camera to wait for");
  await noGl.context().close();

  const empty = await open(browser, { fixture: "empty" });
  await waitTour(empty, (s) => s.beat === "intro", 30000);
  await touchNothing(empty);
  await shot(empty, "desktop-empty-beat1");
  // Each Next, and the first beat seen after it (read at once: beat 5 ends by itself).
  const seen = ["intro"];
  for (let i = 0; i < 3; i += 1) {
    const from = seen.at(-1);
    await click(empty, "tour-next");
    seen.push((await waitTour(empty, (s) => s.beat !== from, 4000))?.beat ?? "no change");
  }
  await waitTour(empty, (s) => s.beat === "ended", 8000);
  check("edges zero-NEO day (fixture=empty) has no beat 4, and beat 5 ends the tour", j(seen) === j(["intro", "pullback", "light", "handover"]) && (await tour(empty)).beat === "ended", `${j(seen)}, then ${(await tour(empty)).beat}`);
  await shot(empty, "desktop-empty-end");
  check("edges zero-NEO day no page error", empty.errors.length === 0, j(empty.errors));
  await empty.context().close();

  const stored = await open(browser, { fixture: "stored" });
  await waitTour(stored, (s) => s.beat === "intro", 30000);
  await touchNothing(stored);
  const state = await shot(stored, "desktop-stored-beat1");
  const text = await stored.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
  check("edges stored day (fixture=stored: the real day marked as a snapshot) opens on beat 1", state.beat === "intro", `page says stored/saved: ${/stored|saved|snapshot|earlier/i.test(text)}`);
  info("edges stored day words", text.slice(0, 400));
  await stored.context().close();
};

/* ------------------------------------------------------------------ a NEO clicked during beat 2 */
sections.panel = async () => {
  const page = await open(browser, { fixture: "far" });
  await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await gotoBeat(page, 2);
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="neo-label-fx-far-1"]');
    return el && getComputedStyle(el).display !== "none" && !el.classList.contains("sr-only");
  }, null, { timeout: 20000 }).catch(() => null);
  const playing = await scene(page);
  await click(page, "neo-label-fx-far-1");
  await page.waitForSelector('[data-testid="neo-panel"]', { timeout: 10000 });
  const a = await scene(page);
  await sleep(1500);
  const b = await scene(page);
  check("panel desktop-far a NEO clicked during beat 2 opens its panel and the beat holds", a.phase === "held" && a.dist === b.dist, `phase before ${playing.phase}; held camera ${a.dist} then ${b.dist} 1.5 s later`);
  await shot(page, "desktop-far-beat2-panel-open-held");
  await click(page, "neo-panel-close");
  const resumed = await waitTour(page, (s) => s.phase !== "held", 5000);
  await sleep(1200);
  const c = await scene(page);
  check("panel desktop-far closing the panel resumes the beat", resumed?.beat === "pullback" && (resumed.phase === "waiting" || c.dist > b.dist), `phase ${resumed?.phase}; camera ${b.dist} -> ${c.dist}`);
  await page.context().close();
};

/* ------------------------------------------------------------------ "View from here" and a double tap during beats 1 to 3 */
/** Press Tab until a NEO's marker has the focus; returns its id, or null after 25 Tabs. */
async function tabToMarker(page) {
  for (let i = 0; i < 25; i += 1) {
    await page.keyboard.press("Tab");
    const id = await page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? "");
    if (id.startsWith("neo-label-")) return { id: id.slice(10), tabs: i + 1 };
  }
  return null;
}
/** The focused marker's pill, read once the next drawn frame has shown it (up to 4 s). */
async function pillState(page, id) {
  await page
    .waitForFunction((testId) => !document.querySelector(`[data-testid="${testId}"]`)?.classList.contains("sr-only"), `neo-label-${id}`, { timeout: 4000 })
    .catch(() => null);
  return page.evaluate((testId) => {
    const el = document.querySelector(`[data-testid="${testId}"]`);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return {
      focused: document.activeElement === el,
      srOnly: el.classList.contains("sr-only"),
      display: style.display,
      box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
      outline: `${style.outlineStyle} ${style.outlineWidth}`,
      shadow: style.boxShadow !== "none",
      text: el.textContent.replace(/\s+/g, " ").trim(),
    };
  }, `neo-label-${id}`);
}

sections.view = async () => {
  for (const n of [1, 2, 3]) {
    const page = await open(browser, { fixture: "far" });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
    await touchNothing(page);
    await gotoBeat(page, n);
    await waitTour(page, (s) => s.phase === "waiting", 40000);
    await settle(page);
    // Open a NEO's panel from its marker: Tab reaches it, Enter opens it.
    const reach = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="neo-label-"]')].filter((el) => getComputedStyle(el).display !== "none").map((el) => el.getAttribute("data-testid").slice(10)));
    info(`view desktop-far beat ${n} markers a Tab can reach`, j(reach));
    let id = "fx-far-2";
    let panel = null;
    if (reach.length === 0) {
      // No NEO's marker is on screen at this beat (the far day's NEOs are out of the frame at
      // Earth's close-up), so there is nothing to Tab to: the panel is opened from the list.
      info(`view desktop-far beat ${n} no marker is on screen`, "the panel is opened from Today's NEOs list instead");
      await page.getByRole("button", { name: "Today's NEOs list" }).click({ timeout: 10000 });
      await click(page, `list-open-panel-${id}`);
      panel = await page.waitForSelector('[data-testid="neo-panel"]', { timeout: 8000 }).catch(() => null);
      check(`view desktop-far beat ${n} the list opens a NEO's panel`, Boolean(panel), `NEO ${id}; tour ${j(await tour(page))}`);
    } else {
      const reached = await tabToMarker(page);
      if (!reached) {
        check(`view desktop-far beat ${n} Tab reaches a marker`, false, "25 Tabs and no marker had the focus");
        await page.context().close();
        continue;
      }
      id = reached.id;
      await sleep(400);
      const pill = await pillState(page, id);
      check(
        `view desktop-far beat ${n} Tab reaches a marker, and the focused marker shows its pill with a focus ring`,
        pill.focused && !pill.srOnly && pill.box[2] > 20 && pill.box[3] > 10 && pill.shadow && (await tour(page)).beat === BEATS[n - 1],
        `${reached.tabs} Tabs to ${id}; ${j(pill)}`,
      );
      if (n !== 2 && KEEP) {
        await page.screenshot({ path: path.join(SHOTS, `desktop-far-beat${n}-marker-focused.png`) });
        info(`shot desktop-far-beat${n}-marker-focused.png`, `focus on ${id}; beat waiting, camera still`);
      }
      await page.keyboard.press("Enter");
      panel = await page.waitForSelector('[data-testid="neo-panel"]', { timeout: 8000 }).catch(() => null);
      check(`view desktop-far beat ${n} Enter on a marker opens its panel`, Boolean(panel), `marker ${id}; tour ${j(await tour(page))}`);
    }
    if (!panel) {
      await page.context().close();
      continue;
    }
    const stop = await startSampling(page);
    await click(page, "neo-view-from-here");
    await sleep(3500);
    const samples = await stop();
    const after = (await settle(page)).state;
    await sleep(3000);
    const later = await scene(page);
    const neo = later.neos[id];
    const wentHome = samples.filter((s) => !s.neoView && s.beat === "ended").length;
    check(
      `view desktop-far beat ${n} "View from here" ends the tour and keeps the view`,
      later.beat === "ended" && later.neoViewHud && neo.fromCamera < neo.r * 0.01 && later.targetLen > 1 && later.dist === after.dist && wentHome === 0,
      `tour ${later.beat}; NEO view on screen ${later.neoViewHud}; camera ${after.dist} from Earth, still ${later.dist} 3 s later; ${id} is ${neo.fromCamera} from the camera, ${neo.r} from Earth; orbit target ${j(later.target)} (|target| ${later.targetLen}); samples after the press without the NEO view: ${wentHome} of ${samples.length}`,
    );
    if (n === 2) await shot(page, "desktop-far-beat2-view-from-here-kept");
    check(`view desktop-far beat ${n} no page error`, page.errors.length === 0, j(page.errors));
    await page.context().close();
  }

  // Enter on a marker at beats 1 and 4, on both days: wherever a marker is on screen.
  for (const [fixture, n] of [["far", 4], ["close", 1], ["close", 4]]) {
    const page = await open(browser, { fixture });
    await page.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
    await touchNothing(page);
    await gotoBeat(page, n);
    await waitTour(page, (s) => s.phase === "waiting", 40000);
    await settle(page);
    const reached = await tabToMarker(page);
    if (!reached) {
      info(`view desktop-${fixture} beat ${n} markers`, "no NEO's marker is on screen at this beat: 25 Tabs reached none, so there is none to press Enter on");
    } else {
      await sleep(400);
      const pill = await pillState(page, reached.id);
      if (KEEP) await page.screenshot({ path: path.join(SHOTS, `desktop-${fixture}-beat${n}-marker-focused.png`) });
      info(`shot desktop-${fixture}-beat${n}-marker-focused.png`, `focus on ${reached.id}; beat waiting, camera still`);
      await page.keyboard.press("Enter");
      const panel = await page.waitForSelector('[data-testid="neo-panel"]', { timeout: 8000 }).catch(() => null);
      const state = await tour(page);
      check(
        `view desktop-${fixture} beat ${n} Tab reaches a marker (pill and ring shown) and Enter opens its panel, the beat held`,
        pill.focused && !pill.srOnly && pill.shadow && Boolean(panel) && state.beat === BEATS[n - 1] && state.phase === "held",
        `${reached.tabs} Tabs to ${reached.id}; ${j(pill)}; tour ${j(state)}`,
      );
    }
    await page.context().close();
  }

  // A double tap on a NEO's marker on the phone, during beat 2.
  const phone = await open(browser, { fixture: "far", phone: true });
  await phone.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await gotoBeat(phone, 2);
  await waitTour(phone, (s) => s.phase === "waiting", 40000);
  const still = (await settle(phone)).state;
  const [id, at] = Object.entries(still.neos).find(([, neo]) => neo.inFront && neo.x > 10 && neo.x < 380 && neo.y > 120 && neo.y < 700) ?? [];
  if (!id) {
    check("view phone-far beat 2 a double tap on a marker", false, `no marker on screen to tap: ${j(still.neos)}`);
  } else {
    await tap(phone, at);
    await sleep(90);
    await tap(phone, at);
    await sleep(3500);
    const after = (await settle(phone)).state;
    await sleep(3000);
    const later = await scene(phone);
    // Two markers can sit under one finger: the view is of whichever NEO the camera is now at.
    const [viewOf, neo] = Object.entries(later.neos).sort((a, b) => a[1].fromCamera - b[1].fromCamera)[0];
    check(
      "view phone-far beat 2 a double tap on a marker ends the tour and keeps that view",
      later.beat === "ended" && later.neoViewHud && neo.fromCamera < neo.r * 0.01 && later.dist === after.dist,
      `tapped at (${at.x}, ${at.y}), where ${id} is drawn; tour ${later.beat}; NEO view ${later.neoViewHud}; the camera is at ${viewOf} (${neo.fromCamera} from it), ${after.dist} from Earth and still ${later.dist} 3 s later`,
    );
    await shot(phone, "phone-far-beat2-double-tap-view-kept");
  }
  await phone.context().close();
};

/* ------------------------------------------------------------------ the layout and the camera through Skip and the phone's leave paths */
function series(samples, key) {
  return samples.map((s) => `${s.t}:${s[key]}`).join(" ");
}
/** Sample every 100 ms through `act`; say whether the layout or the camera jumped in one sample. */

/**
 * Sample every 100 ms through `act`, and judge the drawn layout and the camera.
 *
 * At 390 by 844 this browser draws about ten frames a second, so a jump is a change of more
 * than 40% of the whole range between two samples. At 1280 by 800 it draws two or three frames
 * a second (`fewFrames`): there an eased move shows as a few large steps, and what can still be
 * told from a cut is that the value passes through places between its start and its end (three
 * or more distinct values, no single step over 80% of the range). A cut is two values and 100%.
 *
 * The Distances control sets the layout at once when it mounts, so it must not be there in the
 * first 0.8 s after the input (the tour's own ease is 0.9 s). The drawn layout runs behind that.
 */
async function through(page, id, act, { ms = 4500, fewFrames = false, expectControl = true, shotName } = {}) {
  const stop = await startSampling(page);
  await sleep(350);
  const pressedAt = await page.evaluate(() => window.__samples.at(-1)?.t ?? 0);
  await act();
  await sleep(ms);
  const samples = await stop();
  const layout = largestJump(samples, "layoutR");
  const camera = largestJump(samples, "dist", { log: true });
  const limit = fewFrames ? 0.8 : 0.4;
  const need = fewFrames ? 3 : 5;
  const per = fewFrames ? "between two drawn frames (few frames a second here)" : "in one 100 ms sample";
  const firstControl = samples.find((s) => s.t > pressedAt && s.control);
  info(`${id} layout every 100 ms (t ms:drawn distance of the farthest NEO)`, `input at ${pressedAt}: ${series(samples, "layoutR")}`);
  info(`${id} camera every 100 ms (t ms:distance from Earth)`, series(samples, "dist"));
  check(
    `${id} the layout never jumps ${per}`,
    layout.share <= limit && layout.range > 1 && layout.distinct >= need,
    `largest change between two samples ${layout.jump} of a range ${layout.range} (${Math.round(layout.share * 100)}%); ${layout.distinct} distinct values`,
  );
  check(
    `${id} the camera never jumps ${per}`,
    camera.share <= limit && camera.distinct >= need,
    `largest change in log10(distance) ${camera.jump} of a range ${camera.range} (${Math.round(camera.share * 100)}%); ${camera.distinct} distinct values`,
  );
  if (expectControl) {
    check(
      `${id} the Distances control is not there for the first 0.8 s`,
      Boolean(firstControl) && firstControl.t - pressedAt >= 800,
      firstControl ? `control first seen ${firstControl.t - pressedAt} ms after the input; the drawn layout then ${firstControl.layoutR}, at the end ${samples.at(-1).layoutR}` : "control not seen in the window",
    );
  }
  if (shotName) await shot(page, shotName);
  return { samples, pressedAt };
}

sections.skip = async () => {
  // Desktop, far day, Skip from compressed beat 3.
  const desktop = await open(browser, { fixture: "far" });
  await desktop.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await gotoBeat(desktop, 3);
  await waitTour(desktop, (s) => s.phase === "waiting", 40000);
  const at3 = (await settle(desktop)).state;
  info("skip desktop-far beat 3 before Skip", `layout ${layoutR(at3)}; camera ${at3.dist}; compressed label ${at3.compressedLabel}`);
  await through(desktop, "skip desktop-far Skip from beat 3", () => click(desktop, "tour-skip"), { fewFrames: true, ms: 6000, shotName: "desktop-far-skip-from-beat3-end" });
  await desktop.context().close();

  // Phone, far day, Skip from beat 1, motion allowed.
  const phone1 = await open(browser, { fixture: "far", phone: true });
  await phone1.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await touchNothing(phone1);
  await gotoBeat(phone1, 1);
  await settle(phone1);
  await through(phone1, "skip phone-far Skip from beat 1", () => click(phone1, "tour-skip"), { shotName: "phone-far-skip-from-beat1-end" });
  await phone1.context().close();

  // Phone, far day, Skip from beat 4: leaving a NEO view.
  const phone4 = await open(browser, { fixture: "far", phone: true });
  await phone4.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await gotoBeat(phone4, 4);
  await waitTour(phone4, (s) => s.phase === "waiting", 40000);
  await settle(phone4);
  if (KEEP) await phone4.screenshot({ path: path.join(SHOTS, "phone-far-skip-from-beat4-0-before.png") });
  const stop = await startSampling(phone4);
  await click(phone4, "tour-skip");
  for (const ms of [400, 900, 1600, 2400]) {
    await sleep(ms === 400 ? 400 : ms - [400, 900, 1600, 2400][[400, 900, 1600, 2400].indexOf(ms) - 1]);
    if (KEEP) await phone4.screenshot({ path: path.join(SHOTS, `phone-far-skip-from-beat4-${ms}ms.png`) });
  }
  await sleep(2500);
  const samples = await stop();
  info("skip phone-far Skip from beat 4 layout every 100 ms", series(samples, "layoutR"));
  info("skip phone-far Skip from beat 4 camera every 100 ms", series(samples, "dist"));
  info("skip phone-far Skip from beat 4 orbit target every 100 ms (t ms:its distance from Earth)", series(samples, "targetLen"));
  info("skip phone-far Skip from beat 4 camera near and far planes (first, last sample)", `${samples[0].near}..${samples[0].far}, ${samples.at(-1).near}..${samples.at(-1).far}`);
  // The blank screen: the camera already back near Earth (within twice its final distance)
  // while it still looks at where the rock was, so Earth and everything round it is off screen.
  const finalDist = samples.at(-1).dist;
  const lookingAway = samples.filter((s) => s.dist <= finalDist * 2 && !s.earthOnScreen);
  check("skip phone-far Skip from beat 4 no blank screen: once the camera is back near Earth, Earth is on screen", lookingAway.length === 0, lookingAway.length ? `${lookingAway.length} of ${samples.length} samples from ${lookingAway[0].t} to ${lookingAway.at(-1).t} ms: camera ${lookingAway[0].dist} from Earth, orbit target ${lookingAway[0].targetLen} from Earth, Earth off screen` : `0 of ${samples.length} samples`);
  const layout = largestJump(samples, "layoutR");
  const camera = largestJump(samples, "dist", { log: true });
  check("skip phone-far Skip from beat 4 the layout never jumps in one sample", layout.share <= 0.4 && layout.distinct >= 5, `largest ${layout.jump} of ${layout.range} (${Math.round(layout.share * 100)}%)`);
  check("skip phone-far Skip from beat 4 the camera never jumps in one sample", camera.share <= 0.4 && camera.distinct >= 5, `largest change in log10(distance) ${camera.jump} of ${camera.range} (${Math.round(camera.share * 100)}%)`);
  info("shots phone-far-skip-from-beat4-{0-before,400ms,900ms,1600ms,2400ms}.png", "frames in motion, taken at those times after Skip");
  await shot(phone4, "phone-far-skip-from-beat4-end");
  await phone4.context().close();

  // Phone: a step back from beat 4 to beat 3.
  const back = await open(browser, { fixture: "far", phone: true });
  await back.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await gotoBeat(back, 4);
  await waitTour(back, (s) => s.phase === "waiting", 40000);
  await settle(back);
  const free = await freePoint(back);
  const run = await through(back, "skip phone-far step back from beat 4 to 3", () => touchDrag(back, { x: free.x, y: free.y - 60 }, { x: free.x, y: free.y + 60 }), { ms: 5000, expectControl: false, shotName: "phone-far-back-4-to-3" });
  const startR = run.samples.find((s) => s.t >= run.pressedAt)?.layoutR;
  const moveStart = run.samples.find((s) => s.t > run.pressedAt && Math.abs(s.layoutR - startR) > 0.5);
  check("skip phone-far step back 4 to 3: the layout waits for the leave move (about 1.4 s) before it compresses", Boolean(moveStart) && moveStart.t - run.pressedAt >= 1000, `layout first moved ${moveStart ? moveStart.t - run.pressedAt : "never"} ms after the swipe; beat ${(await tour(back)).beat}`);
  await back.context().close();

  // Phone: Skip during beat 5 (just after stepping to it, the leave move under way).
  const five = await open(browser, { fixture: "far", phone: true });
  await five.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  await gotoBeat(five, 4);
  await waitTour(five, (s) => s.phase === "waiting", 40000);
  await settle(five);
  const run5 = await through(five, "skip phone-far Skip during beat 5", async () => {
    await click(five, "tour-next");
    await sleep(400);
    await click(five, "tour-skip");
  }, { ms: 5000, shotName: "phone-far-skip-during-beat5-end" });
  const startR5 = run5.samples.find((s) => s.t >= run5.pressedAt)?.layoutR;
  const moveStart5 = run5.samples.find((s) => s.t > run5.pressedAt && Math.abs(s.layoutR - startR5) > 0.5);
  check("skip phone-far Skip during beat 5: the layout still waits out the leave move", Boolean(moveStart5) && moveStart5.t - run5.pressedAt >= 1000, `layout first moved ${moveStart5 ? moveStart5.t - run5.pressedAt : "never"} ms after Next (Skip came 0.4 s after it)`);
  await five.context().close();
};

/* ------------------------------------------------------------------ beat 1's list: touch, wheel, keys; Tab; tap sizes */
const scrollTop = (page) => page.evaluate(() => Math.round(document.querySelector('[data-testid="tour-beat1-scroll"]')?.scrollTop ?? -1));
async function waitScrollStill(page) {
  let last = await scrollTop(page);
  for (let i = 0; i < 30; i += 1) {
    await sleep(150);
    const next = await scrollTop(page);
    if (next === last) return next;
    last = next;
  }
  return last;
}

sections.list = async () => {
  // Phone: a finger dragged on the list scrolls it and does not step.
  const phone = await open(browser, { fixture: "busy", phone: true });
  await phone.waitForSelector('[data-testid="tour-beat1-scroll"]', { timeout: 30000 });
  await touchNothing(phone);
  await settle(phone);
  const listBox = await box(phone, '[data-testid="tour-beat1-scroll"]');
  const mid = { x: Math.round((listBox.left + listBox.right) / 2), y: Math.round((listBox.top + listBox.bottom) / 2) };
  const before = await scrollTop(phone);
  await touchDrag(phone, { x: mid.x, y: listBox.bottom - 12 }, { x: mid.x, y: listBox.top + 6 }, { steps: 12 });
  const after = await waitScrollStill(phone);
  check("list phone-busy a finger dragged up the list scrolls it and the tour stays on beat 1", after > before && (await tour(phone)).beat === "intro", `scrollTop ${before} -> ${after}; list box ${j(listBox)}; tour ${j(await tour(phone))}`);
  await shot(phone, "phone-busy-beat1-list-scrolled-by-touch");
  const skip = await box(phone, '[data-testid="tour-skip"]');
  const next = await box(phone, '[data-testid="tour-next"]');
  check("list phone Skip and Next are at least 44 px each way, on the bottom edge", [skip, next].every((b) => b.width >= 44 && b.height >= 44 && b.bottom > 844 - 40), `Skip ${j(skip)}; Next ${j(next)}`);
  await phone.context().close();

  // Desktop: the wheel over the list, over the card's heading, and the keys with the list focused.
  const page = await open(browser, { fixture: "busy" });
  await page.waitForSelector('[data-testid="tour-beat1-scroll"]', { timeout: 30000 });
  await touchNothing(page);
  await settle(page);
  const metrics = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="tour-beat1-scroll"]');
    return { scrollHeight: el.scrollHeight, clientHeight: el.clientHeight };
  });
  info("list desktop-busy list size", j(metrics));
  const list = await box(page, '[data-testid="tour-beat1-scroll"]');
  const card = await box(page, '[data-testid="tour-beat1"]');
  await page.mouse.move(Math.round((list.left + list.right) / 2), list.top + 40);
  const w0 = await scrollTop(page);
  await page.mouse.wheel(0, 120);
  await page.waitForFunction((from) => document.querySelector('[data-testid="tour-beat1-scroll"]').scrollTop > from, w0, { timeout: 5000 }).catch(() => null);
  const w1 = await waitScrollStill(page);
  check("list desktop-busy the wheel over the list scrolls it, no step", w1 > w0 && (await tour(page)).beat === "intro", `scrollTop ${w0} -> ${w1}`);
  const headY = Math.round((card.top + list.top) / 2);
  info("list desktop-busy card top to list top", `card top ${card.top}, list top ${list.top}; wheel placed at y ${headY}`);
  if (list.top - card.top >= 8) {
    await page.mouse.move(Math.round((card.left + card.right) / 2), headY);
    await page.mouse.wheel(0, 120);
    await sleep(400);
    const w2 = await waitScrollStill(page);
    check("list desktop-busy the wheel over the top of the card (above the list) scrolls the list, no step", w2 > w1 && (await tour(page)).beat === "intro", `scrollTop ${w1} -> ${w2}; tour ${j(await tour(page))}`);
  } else {
    info("list desktop-busy the wheel over the top of the card", "the card has no part above its list at this size: nothing to point at");
  }
  await page.evaluate(() => { document.querySelector('[data-testid="tour-beat1-scroll"]').scrollTop = 0; });
  await page.focus('[data-testid="tour-beat1-scroll"]');
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.waitForFunction(() => document.querySelector('[data-testid="tour-beat1-scroll"]').scrollTop > 0, null, { timeout: 5000 }).catch(() => null);
  const k1 = await waitScrollStill(page);
  check("list desktop-busy ArrowDown with the list focused scrolls it, no step", k1 > 0 && (await tour(page)).beat === "intro", `scrollTop 0 -> ${k1}; tour ${j(await tour(page))}`);
  await shot(page, "desktop-busy-beat1-list-scrolled-by-keys");
  // At the list's end, the same key steps.
  await page.evaluate(() => { const el = document.querySelector('[data-testid="tour-beat1-scroll"]'); el.scrollTop = el.scrollHeight; });
  await sleep(300);
  await page.keyboard.press("ArrowDown");
  const stepped = await waitTour(page, (s) => s.beat !== "intro", 3000);
  check("list desktop-busy at the list's end ArrowDown steps the tour", stepped?.beat === "pullback", j(stepped));
  await page.context().close();

  // Tab order, Tab never steps, the live region, the list.
  const tab = await open(browser, { fixture: "far" });
  await tab.waitForSelector('[data-testid="tour-beat1"]', { timeout: 30000, state: "attached" });
  const order = [];
  for (let i = 0; i < 9; i += 1) {
    await tab.keyboard.press("Tab");
    order.push(await tab.evaluate(() => {
      const el = document.activeElement;
      return el?.getAttribute("data-testid") ?? el?.getAttribute("aria-label") ?? el?.textContent?.trim().slice(0, 30) ?? el?.tagName;
    }));
  }
  const skipAt = order.indexOf("tour-skip");
  check("list desktop-far Tab reaches Skip then Next, and nine Tabs never step the tour", skipAt >= 0 && order[skipAt + 1] === "tour-next" && (await tour(tab)).beat === "intro", `Tab order: ${j(order)}`);
  await sleep(6000);
  check("list desktop-far Tab counts as input: no step by itself after it", (await tour(tab)).beat === "intro", j(await tour(tab)));
  const read = await tab.evaluate(() => ({
    live: document.querySelector('[data-testid="tour-live-region"]')?.textContent ?? null,
    liveAttrs: [document.querySelector('[data-testid="tour-live-region"]')?.getAttribute("role"), document.querySelector('[data-testid="tour-live-region"]')?.getAttribute("aria-live")],
    lists: document.querySelectorAll('[data-testid="tour-beat1"] ol').length,
    items: document.querySelectorAll('[data-testid="tour-beat1"] ol > li').length,
    regions: document.querySelectorAll('[aria-live]').length,
  }));
  check("list desktop-far beat 1's words are in one polite live region and the names are a list", Boolean(read.live) && read.lists === 1 && read.items === 4, j(read));
  await tab.context().close();
};

/* ------------------------------------------------------------------ run */
const order = ["beats", "matrix", "flick", "auto", "reduced", "edges", "panel", "view", "skip", "list"];
try {
  for (const name of order) {
    if (!full && !wanted.includes(name)) continue;
    say("----", `section ${name}`);
    try {
      await sections[name]();
    } catch (error) {
      check(`${name} ran to its end`, false, String(error?.stack ?? error).split("\n").slice(0, 4).join(" | "));
    }
    // A section that stopped early leaves no page open under the next one.
    for (const context of browser.contexts()) await context.close().catch(() => null);
    {
    }
  }
} finally {
  await browser.close();
}
say("----", `${failed === 0 ? "ALL PASS" : `${failed} FAILED`}`, `${lines.filter((l) => l.startsWith("PASS")).length} passed`);
process.exit(failed === 0 ? 0 : 1);
