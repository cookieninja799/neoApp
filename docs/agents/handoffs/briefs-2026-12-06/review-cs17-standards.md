You are the Standards review: read your card at docs/agents/roles/standards-review.md.
Review branch connected-system-17 at commit 10333a1, against its base 9498067 (master has moved on; ignore master's newer commits). Ticket: docs/plans/connected-system/issues/17-rocks-light-and-pulse.md (read the branch's copy with `git show connected-system-17:<path>`).
Use the Standards axis of .agents/skills/code-review/SKILL.md, with docs/agents/standards.md as the standards list.
You are in a throwaway review worktree on a branch cut from master, not the builder worktree: read the branch only through git (`git diff 9498067..connected-system-17`, `git show connected-system-17:<path>`), and read docs in place, except the ticket file and anything the branch changed. Edit no source, commit nothing, start no server, run no build. ./wf check passed on this commit (404 tests): do not rerun it.
Also look for:
- Tests asserting something real and no assertion weakened or deleted: list every existing test edited or removed in the diff (rockGeometry.test.ts was rewritten and extended; pulseProfile.test.ts and sceneLights.test.ts are new) and judge each.
- Magic numbers: the light rig intensities and colors, the crater and ridge parameters, the pulse constants (`PULSE_LEADING_SIGMA`, `PULSE_TRAIL_WIDTH`, `PULSE_ALPHA_CAP`): named, commented, pinned by a test where a number matters.
- `any` types, ts-ignore, dead code, unused exports or imports left behind by the removal of the old rock recipe, the thin pulse line and the four light elements in `SceneCanvas.tsx`.
- Per-frame allocation or layout reads added to a render loop (`SceneLights.tsx` blend step, `RockyNeo.tsx` lazy build and `useFrame`, `RulerLayer.tsx` pulse uniforms): new vectors, colors or arrays created each frame, geometry or material rebuilt or not disposed, uniforms recreated.
- Shader code: the logarithmic-depth chunks in the pulse's `ShaderMaterial`, the material and geometry disposed on unmount, no console noise.
- Reduced motion handled in code (no spin, lights cut, no pulse), and no flashing or brightness change over time (docs/VISION.md principle 4).
- American spelling and alarm words in any new or changed user-facing string and in code comments or docs the diff adds.
- File size and cohesion: rockGeometry.ts (+284 lines) and sceneLights.ts (200 lines): does the split between `sceneLights.ts` and `SceneLights.tsx` and between `pulseProfile.ts` and `RulerLayer.tsx` follow the repo's pure-helper-plus-component pattern.
- An `rc.mjs` script and 18 PNG screenshots committed in docs/plans/connected-system/runtime-checks/2026-12-06-ticket-17/: judge whether they belong there by the repo's other runtime-check folders, and whether the size (about 2.4 MB of PNG) is acceptable.
Write your findings in full to docs/agents/handoffs/briefs-2026-12-06/review-cs17-standards-findings.md (in this worktree; Write that one file only, uncommitted; the coordinator copies it out), then end with your done line, exactly one of: `DONE standards-review cs17-std: no findings` or `DONE standards-review cs17-std: <findings, blocking ones first>`.
One shell command per call: a hook may refuse chained commands.
