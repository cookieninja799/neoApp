You are the Builder for ticket 16 (branch connected-system-16). Fix round 2. Everything else in your last shots passed. One defect remains.

All four *-neo-view-open shots: "What is drawn here" is open but none of its text is visible; only the button's shade changes. In NeoViewHud.tsx the opened text seems to sit under the opaque sticky button row of a fixed-height card until someone scrolls. Your README says it scrolls under the buttons, which no shot shows.

Fix: opening it must show its text at once, at 1280x800 and 390x844, without the visitor having to find a scroll, and the way to close it, Previous and Next stay visible. Add a test where a test can hold it. Retake the four *-neo-view-open shots, open each, and confirm you can read the text in the PNG. The README claims only what each PNG shows. `./wf check` must pass. Commit on the branch; do not push, merge or land. Stop at your done line. One shell command per call.
