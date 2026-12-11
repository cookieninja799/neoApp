# 07: The tour's text types itself, so each step says what is going on

Parent spec: [../spec.md](../spec.md) ("What a visitor sees in each beat", "Reduced motion", "Accessibility floor"; `docs/VISION.md` principles 5 and 7). Filed from the user's words of 2026-12-08, recorded in [the art-direction wiki page](../../../agents/wiki/art-direction-2026-12-08.md). No open ticket owns it: 02 and 04 place the tour's captions and the live region but say nothing about how a caption appears.

## What to build

The user, 2026-12-08, to the chief of staff: "maybe text animations would help like a modern riced out zsh shell and typing aniations for subtiles for the tour so we know whats going on on each next slide step thing". The audience is a visitor stepping through the tour with Next: the words for each step arrive as typing, so the eye follows what changed and the visitor knows which step they are on.

What to build is a starting list for triage, not a spec:

1. The tour's captions and subtitles (beat 1's text, beat 2's and 3's captions, beat 4's caption, beat 5's hand-over) appear by typing, a few characters at a time, then rest. One step's words finish before the next step's start; a step taken during typing completes the line and moves on.
2. A quiet step marker with each step, so "what is going on" is named (for example the beat's number and its name), in the same type as the caption.
3. Reduced motion: the whole line appears at once, no typing. The polite live region reads the full text once, not letter by letter (a typed string must not be announced as it types).
4. The look follows the art direction when it exists (JetBrains Mono, Omarchy widget spacing); until then the animation is the only change and no new font is added.

**Blocked by:** guided-tour 02 (it builds the caption layer this types), 04 and 05 (their captions).

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Needs a browser and a person's eye on the timing.

**Removes:** Nothing.

**Size:** S to M.

**Status:** needs-triage

- [ ] Triage: the user decides whether this waits for the art-direction spec ("after tour"), and how fast the typing should feel.
- [ ] Tests first, seen failing: a pure typing function (text and elapsed time to the visible prefix; never more than the full text; the full text at once under reduced motion); a component test that the live region holds the whole line once.
- [ ] Runtime check at 1280 by 800 and 390 by 844: a step per beat seen typing; Next during typing completes the line and moves on; reduced motion once.
- [ ] `./wf check` passes.

## Comments

- 2026-12-11 (triage, for the chief of staff): Missing: the art-direction spec. The user said (2026-12-08 11:17, and again 2026-12-11) the look is decided after the tour tickets and after first-prototype parity; typing captions is not in the first prototype. Decided without the user: parked behind art direction, so it is not ready and not a question now.

- 2026-12-08 (filed by a records subagent for the twenty-second chief-of-staff session): `needs-triage`, not read by the user. Checked against guided-tour 01 to 06 and connected-system 20 to 26: none owns a typing or text animation. Ticket 02 says captions appear "as the camera reaches" a thing and fade, and are read once in the live region; that is the layer this ticket adds typing to. Nothing was run.
- 2026-12-08 (the user, to the twenty-second chief-of-staff session, in an answer that also said yes to starting the art direction before guided-tour 02 and 03): "as for the note on the termnial line animations its meant for in the moment situations working like close captions the rest of the ui and stuff doesn't need to adopt it if it makes it feel like a dashboard but i doubt it if we use it right and in the right time". Recorded by a records subagent; boxes and Status unchanged. Reading (the chief of staff's): the typing is for in-the-moment narration like closed captions, which is this ticket's scope (the tour's captions and steps); the rest of the UI does not need it. Triage may still decide the timing.
- 2026-12-08, 11:17 EST (the user, to the twenty-second chief-of-staff session): "i think the real art direction decsion become more clear after we finsih up the guided tour tickets and all the other gripes then itd be easier to lokcin a art direction". Recorded by a records subagent; boxes and Status unchanged. Reading (the chief of staff's, unconfirmed): this ticket waits for the art direction, which is decided after the guided-tour tickets and the other gripes. See [the art-direction page](../../../agents/wiki/art-direction-2026-12-08.md).
