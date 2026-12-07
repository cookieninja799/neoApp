# Ticket 05 runtime check, 2026-12-06

Headless Chromium on software GL (SwiftShader, no GPU), Playwright's cached build driven with `playwright-core` (script `rc.mjs`, one scenario per argument: `shots`, `duration`, `interrupt`, `keys`, `resize`, `reduced`, `reload`, `slider`, `fps`). The dev server ran on the branch at port 3055. Fixture days load with `?fixture=far|close` (development only). A fresh browser context per scenario, so each is a first visit in its session. In `shots` the controller's clock (`performance.now`) is frozen for each screenshot so the camera holds still, then thawed.

Screenshots (`shots/`), 1280 by 800 (`desktop-`) and 390 by 844 at dpr 2 with touch (`phone-`):

- `*-1-opening.png`: the opening frame, caught as soon as Skip shows, which is 0.1 to 0.6 s into the pull-back (software GL is slow, so the phone frames are the later ones: the camera is already 6% farther than the Earth stop). Earth's silhouette in those frames is 40.5% (desktop, far day), 38.5% (desktop, close day) and 37.6% to 38.0% (phone) of the shorter side, worked from the camera's distance and field of view. Worked at the Earth stop itself (distance 6.04 on desktop, 13.06 on the phone, from the track module) the silhouette is 40.5% and 40.1%.
- `*-2-moon-caption.png`: mid pull-back, at the first frame the Moon's caption shows.
- `*-3-today.png`: the Today stop, every NEO in frame. Earth is the labeled pip on both days (under 2 px).
- `desktop-far-reduced-today.png`, `phone-far-reduced-today.png`: reduced motion, the page opens here and stays.
- `desktop-close-reload-today.png`: a reload in the same session opens on Today.

What the scripted checks printed is in the ticket's Comments.
