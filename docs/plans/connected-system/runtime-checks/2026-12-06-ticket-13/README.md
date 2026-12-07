# Runtime check, ticket 13: the pull-back plays on every page load

Run on 2026-12-06, local (desktop-2o35kmv), `next dev` on port 3113, headless Chromium on software GL (SwiftShader), `?fixture=far` and `?fixture=close`, at 1280 by 800 (`desktop`) and 390 by 844 (`phone`, touch). Script: `rc.mjs` (the ticket 05 pattern; it only observes through a frozen clock and the readout, and uses the visitor's own inputs: Skip, wheel, key). Run it with `node rc.mjs shots|duration|interrupt|reduced`; it needs `playwright-core` and a Chromium, and a dev server at `RC_BASE`.

## What was seen

**Every load plays the pull-back, including a reload in the same tab.** Each fixture and view was loaded, then reloaded in the same page (same `sessionStorage`). Both loads opened on Earth large, pulled back, and ended on Today. `sessionStorage` holds no key after the reload (`[]`).

| View, day | Opening frame: Earth share of the shorter side (load / reload) | Pull-back seconds, Skip shown to gone (load / reload) |
| --- | --- | --- |
| desktop, far | 0.41 / 0.41 | 5.41 / 5.47 |
| desktop, close | 0.41 / 0.41 | 5.06 / 5.11 |
| phone, far | 0.40 / 0.40 | 4.99 / 5.01 |
| phone, close | 0.40 / 0.40 | 4.61 / 4.60 |

The seconds are from the `duration` scenario (no frozen clock), measured as ticket 05 did. The cap is 6 seconds; the longest was 5.47. (The `shots` scenario's own "pullbackSeconds" figures include the time the clock was held for screenshots; ignore them.)

Frames, per `<view>-<fixture>-<load1|reload>`: `-1-opening.png` (Earth large, Skip shown), `-2-mid-pullback.png` (about 2.2 s in), `-3-today.png` (every NEO in frame). The reload frame sets are the proof it plays again.

**Skip, a wheel turn and a key each stop it, on a reloaded page** (desktop, far; `desktop-far-reload-stopped-by-*.png`):

- Skip: from slider 106 to 1000 (Today); Skip gone.
- Wheel (120 down): from 101 to 781, then still 1.5 s later; the pull-back did not restart.
- Key (`x`): stayed at 118 and still 1.5 s later; Skip gone.

**Reduced motion** (`prefers-reduced-motion: reduce`, desktop and phone, load and reload; `*-far-reduced-*-today.png`): opens on Today (slider 1000), Skip not shown, nothing moves over the next 3 seconds.

## What was not seen

- No real GPU, no real browser window: headless software GL only. The first frame in the development server is slow there; the clock was held from page start for the opening frames so a slow first frame could not eat them. In a first run without that, two reload opening frames were captured late (Earth at 17% of the side, and nearly at Today), while Skip was still shown and the pull-back ran its full 5 to 6 seconds. That is the "slow first frame" caveat in the ticket: the move is timed by the wall clock, so a slow first frame shortens what the visitor sees of it. Not measured on the user's machine.
- A duplicated tab, a new window, a back-forward navigation and a hard reload with the cache cleared were not driven. Nothing is stored, so none can differ from a plain reload.
- Phone interrupts (tap) were not re-run; ticket 05 covered them and this ticket does not touch that code.
- The wheel case moved the track to 781 (a wheel turn acts on its own meaning after stopping the move); it is the same as ticket 05.
