Model: Gemini 4 Hydrogen (Medium) | Axis: Standards

no findings

Notes on brief checks:
- **American spelling (`docs/agents/standards.md`)**: All new/updated product text in `src/lib/derived-lines.ts`, `src/components/AccessibleNeoList.tsx`, `src/components/NeoPanel.tsx`, and `src/lib/terms.ts` uses American spelling.
- **Formatter tests failing first**: `src/lib/derived-lines.test.ts` imports `@/lib/derived-lines` and asserts exact formatted outputs (`formatDerivedLines`, `formatFarDayLead`, `FAR_DAY_LUNAR_DISTANCES`), so it would have failed first (both before `src/lib/derived-lines.ts` existed and against any stub).
- **File ownership**: Changes are confined to `AccessibleNeoList.tsx`/`.test.tsx`, `NeoPanel.tsx`/`.test.tsx`, `src/lib/derived-lines.ts`/`.test.ts`, `src/lib/terms.ts`/`.test.ts`, plus the ticket and `spec.md` status table. No Scene component, `SceneLoader.tsx`, `space.ts`, `track.ts`, or `copy.ts` was modified.
- **NASA links (`src/lib/terms.ts`)**: Both `url` (`science.nasa.gov`) and `secondaryUrl` (`ssd.jpl.nasa.gov`) use `https:` on `nasa.gov`.
- **Panel term trigger (`src/components/NeoPanel.tsx`)**: The `TermTrigger` and `TermNote` for `lightTravelTime` sit inside the line list (`<dl>`) and implement the ticket's requirement to explain `light travel time` where it appears with the primary and secondary NASA links.

DONE standards-review rv-cs11-std: no findings on connected-system-11
