# Ticket 07 runtime check, 2026-12-06

Headless Chromium on software GL (SwiftShader), driven with `playwright-core`. Script `rc.mjs`, one scenario per argument: `nearest`, `hazardous`, `exits`, `step`, `reduced`, `reach`, `trace`. Dev server on port 3077 (stopped). Fixture days load with `?fixture=far|close`. Desktop is 1280 by 800, phone is 390 by 844 at dpr 2 with touch.

Screenshots in `shots/`: the NEO view of each day's nearest NEO (`*-neo-view.png`), the hazardous view, stepping, each exit, reduced motion, and the panel button.

Not seen: a real GPU, a real touch device, real NASA data.
