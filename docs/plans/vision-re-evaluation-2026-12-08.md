# The Vision against an 8.5: a brief for the user's re-evaluation

Written 2026-12-08 by a subagent of the chief of staff. It is for the user first, and for the agent the user runs `/grill-with-docs` with second. It decides nothing and does not edit `docs/VISION.md`. My own readings are marked **(reading)**. The user's words are quoted exactly, with their date.

How we got here:

- 2026-12-06: the Vision was settled in a `/grill-with-docs` session.
- 2026-12-08, about 01:05 EST: the awwwards audit predicted **5.6 out of 10** (`docs/research/2026-12-08-awwwards-audit/findings.md`).
- About 01:20 EST, the user: "how do we get the audit score closer to like a 8.5".
- About 01:25 EST, on when to start an art-direction spec, the user: "after tour".
- About 01:30 EST, the user: "no calls missed 8.5 should be our goal".
- Later on 2026-12-08, the user: "the vision may need to be re-evaluated". (As the chief of staff relayed it to me. It is not yet in the wiki.)

## 1. The answer, on one screen

**Does the Vision as written cap the score below 8.5? Mostly no.**

The gap is execution and art direction that the Vision already allows. The audit says so too: "The concept is not the ceiling."

Where the 2.9 points must come from (the audit's scores, each lifted to 8.5):

| Criterion | Weight | Today | Points needed | Share of the gap |
|---|---|---|---|---|
| Design | 40% | 5.3 | 1.30 | 45% |
| Usability | 30% | 5.4 | 0.94 | 33% |
| Creativity | 20% | 6.4 | 0.42 | 15% |
| Content | 10% | 6.5 | 0.20 | 7% |

Nearly four fifths of the gap is Design and Usability. The Vision has no line on type, colour, layout, load time or frame rate. So it is not what holds those at 5.3 and 5.4. **(reading)**

**Two lines cap the score if read as written:**

1. **Principle 7: "Desktop is the showcase; phones get a lighter scene."** Jurors open sites on phones. The skill calls a phone without the signature moment "a 6.0-tier decision" (`13-responsive.md`). The audit scored Mobile 5.0. Lighter rendering is fine. A lighter experience is not.
2. **Principle 3, if "one tap away" is read as "a tag in sight on every number".** The text does not say that, but the build does it: "a NASA badge on every row (seven on one rock's card)" (audit, [d-13](../research/2026-12-08-awwwards-audit/shots/d-13-neo-panel.png)). The audit: "Repetition of tags wears."

**One line is out of date, not a cap:** "sees in ten seconds" (What this is). The user's guided tour of 2026-12-07 has moved past it.

**Lines that rule out what juries like, at little cost (reading):** the calm tone (no exploding objects, no counters, no kinetic type) and true proportion (frames that are mostly empty). The skill calls the spatial 3D register the "highest ceiling". Calm sites win too. These cost style options, not points, if the staging is good.

**What matters more is what the Vision does not say:** no art direction, no signature moment, no audience for the score, no budgets, no phone stance beyond "lighter". See section 3.

**One honest caution (reading):** the skill's own table tops out at "> 7.5: Strong SOTD / SOTM contender". 8.5 is above every row it has. It is one agent's prediction, and a real jury drops its three outlying scores. A goal that high means "no juror finds a reason to mark you down" (`01-scoring.md`).

**The eight questions, in one line each** (section 4 has the options):

1. Art direction: "observatory at night" (quiet, a face for numbers, no boxes). Rec: yes.
2. The one signature moment: the pull-back. Rec: yes, with its end frame designed.
3. NASA and drawn tags: a quiet mark in sight, the words one tap away. Rec: yes.
4. Phone: the same experience with lighter rendering. Rec: yes.
5. "Ten seconds": know it in ten seconds in words; the tour shows it in about a minute. Rec: yes.
6. Budgets: the skill's for the page, plus "Earth drawn" and 60 fps on a named real phone. Rec: yes.
7. New packages: case by case, within the JS budget. Rec: yes.
8. Who the 8.5 is for: a yardstick now, a submission only if a re-audit predicts 7.5 or more. Rec: yes.

## 2. Line by line through the Vision

Each line gets **keep**, **sharpen** (same meaning, clearer words) or **reopen** (the user's choice is needed). "Moved past" marks where the user's later words already go further than the text.

### What this is

- **"NEO Tracker is a showpiece web app that turns today's NEOs into a 3D scene."** Keep. The audit scored the concept 7.5: "It exists, the app expresses it, and it holds without motion."
- **"A curious visitor with no astronomy background arrives from the author's GitHub or portfolio"**. Reopen (question 8). The user, 2026-12-08: "8.5 should be our goal". A jury is a second audience the text does not name. The audit: "The Vision's audience is portfolio and GitHub visitors, not a jury." Also not in the text: the user, 2026-12-06, "probably we should be kid and layman friendly primaryly but we can cater to more expert audiences too". And the app was "not deployed anywhere" (the user, 2026-12-06), so neither audience can reach it yet.
- **"sees in ten seconds what is passing Earth today, how close and how big"**. Sharpen (question 5). **Moved past.** The user, 2026-12-07 about 20:57 EST: "When the app loads, it should function almost like a guided tour". Then "yes to all three reversals" (20:58), one of which is the 12-second pull-back. Then "assumptions are fine, go with your recs" (21:18) for sizes in beat 1 and a first step by itself after about 5 seconds. The tour spec says the NEOs come into view in 3D "about 15 to 17 seconds after load", and lists this as against the Vision, "stated and not resolved". The skill: a signature moment "discoverable within 3 seconds"; a juror spends "60–120 seconds" on a site.
- **"and leaves having learned something"**. Keep. The user's tour "teaches you what a Neo is, teaches you about the expansiveness of how far they are" (2026-12-07).
- **"The scene is different every day because the day's NEOs drive it."** Keep. The user, 2026-12-07: "obvs the neos are different for different days".

### Principles

1. **"The scene is the page. The 3D scene is the first thing a visitor sees, full-screen; everything else overlays it."** Keep, sharpen. **Moved past.** The user, 2026-12-07 about 19:24 EST: "the HUD should just disappear honestly. It's so distracting. It's supposed to be like an art piece. If we have all of these cards here, it's just a dashboard". At about 19:33: "clicking objects and navigating through those actual celestial bodies, rather than the HUD". The audit's landing frame "reads as a monitoring tool": eight bordered boxes, more than 20 controls ([d-02](../research/2026-12-08-awwwards-audit/shots/d-02-today-production.png)). A sharper line might be: everything else overlays it, and only while it is about something on screen. **(reading)**
2. **"Data drives the scene; art dresses it."** Keep. The cost is real: on a far day the true-proportion frame is dots on black ([d-02](../research/2026-12-08-awwwards-audit/shots/d-02-today-production.png)). The audit's "most attractive frame" is the compressed one ([d-11](../research/2026-12-08-awwwards-audit/shots/d-11-compressed.png)). But the principle already lets art dress the dark ("Shapes, textures, glow ... are invented"). The user, 2026-12-06: "true proportions are something i love about learning about space and should be expressed". On 2026-12-07 at 21:18 the user took the compressed view, labelled, for the light beat on far days. Do not reopen.
3. **"A true number is always one tap away, and an invented one never poses as real."** Sharpen (question 3). The text allows the tag to sit one tap away. The build puts it in sight everywhere: seven NASA badges on one card, four tags in an always-on legend. The audit: the tags "can be quieter, not gone".
4. **"Inform, don't alarm."** Keep. It rules out the skill's "explodes or assembles" moments, "tap-to-explode", and the kinetic and brutalist registers (`NEOAPP.md` conflicts 1 and 2). Little score cost **(reading)**: the skill names those as options, not requirements.
5. **"Spectacle beats information density; it never beats a true number or the calm tone."** Keep. The 8.5 goal is this principle with a number on it. The user, 2026-12-07 about 20:27 EST: "the answer is not the one that's the easiest, it's the one that looks the best".
6. **"Learning happens in the scene."** Keep. The tour is this principle. Watch the pull on "Not doing: an educational library" (below).
7. **"The scene always loads."** Keep the fallback sentence; it already earns points (the stored day, the no-WebGL list and the error boundary are built, per `NEOAPP.md`). **Reopen** "Desktop is the showcase; phones get a lighter scene" (question 4). **Moved past:** the tour spec gives the phone all five beats. That was the chief of staff's call under the user's "phone i leave to you for judgement call" (2026-12-07, about 21:06 EST), not the user's own words. Keep "reduced motion gets a still one": the text is right, the build is not yet (the audit found Earth and the Moon still turning).

### Not doing

- **Accounts, saved objects and alerts.** Keep. The user, 2026-12-07: "everytime you you refersh the app it restarts".
- **An educational library of its own: the app links out instead.** Keep, sharpen. The tour opens on "What are NEOs?". The tour spec flags this: "A later wish to teach more in the tour would cross this line." A sharper line might be: the tour teaches about today's objects; general lessons link out. **(reading)**
- **Observing data for astronomers.** Keep.
- **Impact risk or prediction of any kind.** Keep, but know the pull. The user, 2026-12-07: "teaching them that they're not anything to be worried about". The tour spec: "The lesson may land weaker than the user imagines, most of all on a close-pass day". One option the user may want **(reading)**: quote NASA's own published statement about a NEO, tagged NASA and linked. Those would be NASA's words, not the app's prediction. Score effect is small (Content is 10%), so it is not among the questions below.
- **Satellites and other non-NEO objects.** Keep.

### Open questions

- **"Today only, no browsing other dates."** Keep as not-now. Little score effect **(reading)**. The tour and the concept are built on today. A date control is one more control on a page the user wants calmer.
- **"Approach directions stay invented, no Horizons."** Keep as not-now. Little score effect; the "drawn" tag covers it. Note **(reading)**: Earth's direction seen from a rock (tour beat 4) follows from these invented directions. It is honest as long as it stays tagged.

## 3. What the Vision does not say, and an 8.5 needs

| Topic | Why it matters for 8.5 | Today | Proposed position (reading) | Question |
|---|---|---|---|---|
| Audience | Decides who wins when the Vision and a jury differ | GitHub and portfolio visitors; not deployed | Visitors first; the jury score is the yardstick | 8 |
| Signature moment | Creativity row at 5.0; the skill wants exactly one | Three moments of equal weight in the tour | The pull-back | 2 |
| Art direction | Design is 40%; type scored 4.5 | One face (Inter) at 9 to 24 px with no ratio; the sky accent has five jobs; eight bordered boxes | A named register, a face for numbers, one accent with one job, almost no boxes | 1, 3 |
| Sound | Can add to Creativity; jurors "mute-then-penalize" | None | None. Say so in the Vision. The skill and `NEOAPP.md` both default to absent | - |
| Length | A juror spends 60 to 120 s | The tour is about 40 to 60 s if the visitor steps at once (from the spec's timings) | Known in 10 s, shown in about a minute, always skippable | 5 |
| Performance budgets | Usability is 30% and measurable | Cold LCP 3.8 s, Earth's texture at 10.4 s, JS 414 KB, frame rate not measured | The skill's page budgets plus "Earth drawn" and 60 fps on a named phone | 6 |
| Phone | Mobile row 5.0; 10 of 13 tap targets under 44 px; most text at 12 px or less | "a lighter scene" | Same experience, lighter rendering | 4 |
| New packages | Shaders and motion need code; JS is already over budget | three, react-three-fiber, drei; bloom uses three's own examples; no GSAP. `NEOAPP.md`: a ticket and the user's yes | Case by case, within the JS budget | 7 |

## 4. The trade-offs, as questions

Ordered by how much each moves the score. Each answer fits in a sentence. Score effects are my readings, built on the audit's numbers.

### Q1. Which art direction does the page take?

Moves Design (40%): type 4.5, layout 5.5, craft 4.5. The skill: "Typography is the single largest lever inside Design's 40%." No ticket covers it (audit).

- **a. Tidy today's look.** Keep Inter, add a type scale, drop most boxes. Cost: small. Ceiling: about 7 for Design. The skill calls this kind of site "competent, forgettable".
- **b. "Observatory at night"** (my name for it). A quiet register inside the 3D one: very few elements, a display face for the few headings, a monospace or tabular face so every number reads like an instrument, one accent with one job, text straight on the dark with no boxes. Cost: a short spec settled in a grill, and one or two throwaway prototypes of the landing frame and the rock frame. A second font through `next/font` adds no package.
- **c. Science magazine.** Serif display type, captions set like print. Cost: as b. Risk: it fights the 3D scene and reads as a template.

**Recommendation: b.** The user said "after tour" for the art-direction spec (2026-12-08, about 01:25 EST); this brief does not change that order.

### Q2. Which one moment is the signature?

Moves Creativity's "signature moment" row (5.0), and craft and navigation with it. The skill wants "exactly one hero moment", "discoverable within 3 seconds and repeatable", written down before it is built (`05-motion.md`).

- **a. The pull-back (tour beat 2).** It is the concept: Earth shrinks to "smaller than a pixel". The audit's pick. Weak spots: the camera path is "a familiar pattern", and today it ends on the weakest frame ([d-02](../research/2026-12-08-awwwards-audit/shots/d-02-today-production.png), [mid-flight](../research/2026-12-08-awwwards-audit/shots/d-15-pullback-mid.png)).
- **b. Light crossing the rings (beat 3).** The audit's most original interaction: "an original, teachable interaction". Weak spots: the light front looks like the fixed rings ([d-09](../research/2026-12-08-awwwards-audit/shots/d-09-light-speed-110x.png)), and on a far day it needs the compressed view.
- **c. Beside a rock (beat 4).** The best caption in the app. Weak spot: today the rock is "near-black on near-black" and Earth is off screen ([d-06](../research/2026-12-08-awwwards-audit/shots/d-06-neo-view.png)).

**Recommendation: a**, with its end frame designed as the frame a visitor (and a thumbnail) remembers. Keep b as the "one interaction with depth" in free exploration. Cost: a written spec in the skill's form (name, trigger, phases, phone, reduced motion, first 3 s). Guided-tour tickets 01 and 02 build most of it.

### Q3. Must a NASA or drawn tag be in sight on every number?

Moves Design (layout 5.5, detail 5.5) and Content (copy: "Repetition of tags wears"). This is a sharpening of principle 3, not a change of its meaning.

- **a. In sight on every number** (today). Cost: about half a point of Design **(reading)**.
- **b. A quiet mark in sight, the word one tap away.** For example, NASA's numbers in the number face and drawn things in italic, explained once. The NASA and DRAWN words live in the summoned panel and "What is drawn here". Cost: a rule in the art-direction spec, and a test that every number still reaches its source in one tap.
- **c. Tags only in "What is drawn here".** Cost: a visitor who never opens it never learns what is drawn. That breaks "never poses as real".

**Recommendation: b.**

### Q4. Is the phone a first-class showcase?

Moves Usability (mobile 5.0, body copy 5.5) and the separate Mobile Excellence award. Measured: 10 of 13 visible tap targets under 44 px; 571 of 612 visible characters at 12 px or smaller; six name pills piled over the centre ([m-01](../research/2026-12-08-awwwards-audit/shots/m-01-today.png)).

- **a. Keep the text: "Desktop is the showcase; phones get a lighter scene".** Cost: holds the mobile row near 6.5 **(reading)**.
- **b. Same experience, lighter rendering.** Every beat and the signature moment, designed at 390 px. "Lighter" means no bloom, fewer stars, a pixel-ratio cap of 1.5, never less to see. Cost: every beat designed twice, and testing on a real phone.
- **c. Phone first.** Design at 390 px, then scale up. Cost: the most work, and a risk to the large desktop frames.

**Recommendation: b.** The tour spec already does this. The Vision's words are behind it.

### Q5. How long is the experience, and what replaces "sees in ten seconds"?

Moves navigation (5.5) and how soon the signature is found. A juror spends 60 to 120 seconds.

- **a. Keep "ten seconds", met by beat 1's words.** Cost: none, but the text and the build disagree.
- **b. "Knows in ten seconds, in words beside a large Earth; the tour shows it in about a minute; Skip is always there."** Cost: a Vision edit, and a length budget for the whole tour.
- **c. Shorten the tour so the signature lands in the first 10 seconds** (for example a 3-second first step and a shorter pull-back). Cost: it reopens the user's 12-second pull-back ("yes to all three reversals", 2026-12-07) and the 5-second first step (21:18).

**Recommendation: b.** Time the tour end to end once tickets 01 to 05 land. Consider c only then.

### Q6. Which performance budgets does the app hold, and on what device?

Moves Usability (30%): load 4.5, 60 fps 5.0 (not measured: no GPU on the audit machine). The skill: Usability is "the only criterion a juror can measure objectively".

- **a. The skill's budgets as written.** LCP under 1.5 s, JS under 250 KB, 60 fps on a mid-range Android. Cost: JS is 414 KB today; meeting it may mean cutting 3D code.
- **b. The skill's budgets for the page shell, plus Scene budgets of our own.** "Earth drawn" in about 3 s on a throttled phone (today 10.4 s), 60 fps for 60 s on one named real phone, CLS under 0.05. Cost: a real phone to test on, an Earth poster image, a WebP or AVIF texture, a budget check in the workflow.
- **c. No budgets; fix what each audit finds.** Cost: the audit predicts Usability about 6.4 after its fixes, and no further.

**Recommendation: b.** The audit's own point: LCP here measures overlay text, so "Earth drawn" is the honest number.

### Q7. May new packages be added for motion or shaders?

Moves craft and imagery indirectly; costs Usability through JS weight.

- **a. No.** three, react-three-fiber, drei and hand-written shaders only. Bloom already works this way. Cost: more hand work.
- **b. Case by case.** A ticket shows the frame it needs, the user says yes, and it fits the JS budget from Q6. This is `NEOAPP.md`'s rule today, written into the Vision. Cost: a question to the user each time.
- **c. Agree a set now** (for example GSAP for the overlay, a post-processing library). Cost: JS weight, and GSAP would be a second motion system beside the 3D frame loop, which `NEOAPP.md` warns against.

**Recommendation: b.** None of the audit's top fixes needs a new package.

### Q8. Who is the 8.5 for, and does it go into the Vision?

Moves no row directly. It decides who wins when the Vision and a jury's taste differ, and so frames Q1 to Q7.

- **a. A yardstick only.** The predicted score steers the design; nothing is submitted; the Vision wins every conflict (the audit's stance). Cost: one Vision line naming the goal and how it is measured.
- **b. A yardstick now, a submission later** if a re-audit predicts 7.5 or more. The skill says submit only with a self-score of 7.0 or more, after 2 to 4 weeks live. Cost: a public URL (the app was "not deployed anywhere", 2026-12-06), a thumbnail, and "A failed submission is public record".
- **c. Jury first.** The Vision gives way where a jury rewards what it rules out. Cost: pressure on the calm tone and true numbers. The audit found nothing that needs this.

**Recommendation: b.** On the measure **(reading)**: today it is one agent's prediction. Each re-audit could be done by a different model, or by two auditors whose scores are compared, since a real jury drops its outliers.

## 5. What I would not change, and why

These make the concept hold with all motion removed. The audit's test passed on them: "'Today's rocks, at true scale, from NASA's feed, with every number marked NASA or drawn' survives with all animation removed".

- **True proportion as the default (principle 2).** It is the idea. The audit scored it "a real risk, taken for the visitor's understanding". The user loves it (2026-12-06). The empty frame is a craft problem, not a concept problem.
- **NASA or drawn, always findable (principle 3's meaning).** It is why the numbers can be trusted. Q3 changes how loud the tag is, never whether it is there.
- **The calm tone (principle 4).** The copy's "calm, exact voice" scored 7.0, the app's best Content row. Calm suits the quiet register Q1 recommends.
- **The day drives the scene.** It is what makes a return visit different, and what a baked video could never be (`NEOAPP.md` conflict 4).
- **The scene always loads (principle 7's first sentence).** The stored day, the no-WebGL list and the accessible list are Usability points already earned (Lighthouse accessibility 100).
- **The Not doing list.** It keeps the app small enough to finish. An 8.5 is won by "having no juror find a reason to mark you down", which favours a small thing done all the way.

## For the grilling agent

Settled since the Vision; do not ask again:

- The app opens as a guided tour of five beats; scroll steps it; Skip always; a refresh restarts it (the user, 2026-12-07, about 20:57, 21:06 and 21:10 EST).
- A 12-second pull-back, a still camera for the light run, Earth in frame at a rock: "yes to all three reversals" (2026-12-07, about 20:58 EST).
- Name pills hidden until hover, summoned information, controls in one dim line (2026-12-07, about 20:27 EST).
- Beat 1 shows what NEOs are and the day's names and sizes; the first step comes by itself after about 5 s; the light beat uses the labelled compressed view on far days: "assumptions are fine, go with your recs" (2026-12-07, about 21:18 EST).
- "earth wins, go with your rec." over a sunlit rock (2026-12-07, 23:11 EST).
- The art-direction spec comes "after tour" (2026-12-08, about 01:25 EST).
- "8.5 should be our goal" (2026-12-08, about 01:30 EST).
- Today only, and invented approach directions, for now (2026-12-06).

Suggested order: Q8 first (it is quick and frames the rest), then Q1 to Q7. Lines a Vision edit would touch: "What this is" (audience, ten seconds), principles 1, 3 and 7, and "Not doing" (educational library). A goal line and a sound line would be new.

## Sources

- `docs/VISION.md`, `GLOSSARY.md`.
- `docs/research/2026-12-08-awwwards-audit/findings.md` and the shots it cites (d-02, d-03, d-06, d-11, d-15, m-01 opened for this brief).
- `.agents/skills/awwwards/NEOAPP.md`; the skill's `01-scoring.md`, `02-concept.md`, `03-typography.md`, `05-motion.md`, `10-interactions.md`, `11-performance.md`, `13-responsive.md`, `16-submission.md`.
- `docs/agents/wiki/awwwards-audit-2026-12-08.md`, `guided-tour-2026-12-07.md`, `hud-at-the-right-moment-2026-12-07.md`, `scale-and-wow-factor.md`, `project-background.md`, `scene-rebuild-decisions.md`; `docs/agents/handoffs/2026-12-08b-chief-of-staff.md` (the 01:31 EST line).
- `docs/plans/guided-tour/spec.md`.
- `package.json` and `src/components/Scene/EffectsLayer.tsx` (what is installed; how bloom is built).
