# After the rebase onto `origin/master` (51abfea), 2026-12-06

Same script (`../rc.mjs`, now with `RC_FIXTURES` and `RC_VIEWS` filters), `?fixture=far`, dev server on port 3113, headless Chromium on software GL, clock held from page start for the opening frames. Run: `RC_FIXTURES=far node rc.mjs shots`, then `node rc.mjs reduced`, both with `RC_OUT` set to this folder.

Both loads (first, then reload in the same tab) opened on Earth (about 40% of the shorter side, Skip shown), pulled back, and ended on Today. `sessionStorage` is empty after the reload. Pull-back seconds, Skip shown to gone, with the clock held for screenshots (so only roughly comparable to the first README's table): desktop 5.91 / 5.63, phone 5.09 / 5.06. No console errors.

Frames, `<view>-far-<load1|reload>-<n>`: `-1-opening` Earth large with Skip, `-2-mid-pullback` the camera between Earth and Today, `-3-today` every NEO in frame. Reduced motion: `<view>-far-reduced-<load|reload>-today.png`: opens on Today (slider 1000), no Skip, still after 3 s more.

Things that differ from the first run, from tickets that landed since, not from this one:

- The new controls (light-speed panel, Distances: True or Compressed, "View from a NEO...") show in every frame. In the desktop opening frame the light-speed panel covers the lower part of Earth.
- On the phone the Distances control defaults to Compressed (ticket 10), so Today's camera distance is 34 rather than 45,687. Desktop is True and unchanged at 22,443.
