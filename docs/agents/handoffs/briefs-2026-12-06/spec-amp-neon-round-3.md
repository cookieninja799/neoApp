Round 3 of the spec job on branch scene-rebuild-amped. Same rules as before: Markdown only, no tickets, no app code, one shell command per call, commit on this branch, do not push or merge.

The user answered the remaining open questions on 2026-12-06. Move each from the spec's open questions into the implementation decisions of the slice it belongs to, as decided, and update the user stories, principles map and testing decisions where an answer touches them.

1. The phone's lighter Scene. Kept: every NEO, the tap for true numbers, the Moon's orbit, the legend, and all eight additions in their phone form. Dropped: glow, most of the starfield, trails, fine geometry on the NEOs. Pixel ratio capped at 1.5.
2. How a Potentially hazardous NEO looks. A thin warm-gold halo ring and a slightly different shape, so it does not rely on colour alone. No red, no pulsing, no warning symbol. Tapping it explains the term in place: it is NASA's classification, based on size and how close the orbit comes to Earth's, and it says nothing about an impact. The daily palettes (addition 5) must stay out of gold so the halo always reads.
3. Miss distance in the panel. Lead with lunar distances, NASA's own figure, tagged "NASA", with kilometres on the line below.
4. How the scrubber starts. Paused at the current UTC time, the Scene gently alive (NEOs drifting, Earth turning), a visible Play button. Nothing auto-advances, with or without reduced motion.
5. The NASA key.
   - The user has rotated it: "the one in our local env is a new one". Record that the key committed at e5fbd1b is no longer the key in use, and drop the rotation step.
   - The variable becomes the server-only `NASA_API_KEY` in slice 2. That ticket renames it in `.env.local`'s expected name in `.agents/workflow/config.json` (preflight) and in the README. This rename was the chief of staff's recommendation and the user has not objected; write it as decided.
   - Hosting: do not state whether the app is deployed; the user has not said. Write it so it holds either way: wherever the app is deployed, `NASA_API_KEY` is set on the host before the first deploy that includes slice 2, and a deploy and a key move are the user's to do.

Then:
- If no open question remains, set the spec's Status to what docs/agents/triage-labels.md and docs/agents/issue-tracker.md prescribe for a spec that is fully decided and not yet broken into tickets. If one remains, leave Status as it is and name it in your report.
- `./wf check:plans` green, then commit.

Report: what changed by section, the Status line, any open question left, the commit hash, and the done line.
