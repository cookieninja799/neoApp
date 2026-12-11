# 31: Dispatch's capacity check reads macOS memory correctly

Parent spec: [../spec.md](../spec.md). Filed 2026-12-11 by the thirty-fifth chief-of-staff session, on the user's "let gt5 land and continue the mac tickets" ([permissions.md](../../../agents/permissions.md), "Guided-tour 05 lands; the Mac goes on with `--force`").

## What to build

On the Mac mini (`ai-server`, 64 GiB), `./wf dispatch` refuses with `capacity` while the machine has plenty of room. `readSystemCapacitySnapshot` in `.agents/workflow/capacity-check.ts` reads Linux `/proc/meminfo` `MemAvailable`, and where that file does not exist it falls back to `os.freemem()`. On macOS `os.freemem()` counts only free pages: on 2026-12-11 it gave about 2 GiB while about 58% of the 64 GiB was free by the system's own count (inactive, purgeable and speculative pages are reclaimable at once). The coordinators there could not start builders, and the user granted `--force` on dispatch on ai-server only until this is fixed.

Recommended: on `darwin`, read `vm_stat` (page size from its header line) and count free + inactive + purgeable + speculative pages as available, or use `memory_pressure`'s "System-wide memory free percentage" times `os.totalmem()`. Keep the parser a pure function on the command's text, as `parseMemAvailableGiB` is for `/proc/meminfo`, with the command run behind an injectable reader so the tests need no Mac. Linux behaviour is unchanged; `os.freemem()` stays the last fallback.

Files: `.agents/workflow/capacity-check.ts`, `.agents/workflow/tests/capacity-check.test.ts`.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (ai-server, so the fix can be seen on a real Mac).

**Removes:** When it lands, the `--force` grant on ai-server ends: the chief of staff moves that entry of `docs/agents/permissions.md` to the history.

**Size:** S. Sonnet may build it ("we can use sonnet for well spec ed smaller tickets").

**Status:** ready-for-agent

- [ ] Tests first, seen failing: a fixture of real `vm_stat` output (or `memory_pressure` output) from the Mac parses to the available GiB the reclaimable pages give, not the free pages alone; output with a missing field returns null and the reader falls back as today.
- [ ] On `darwin` the snapshot uses the new reading; on Linux it still uses `MemAvailable`.
- [ ] On ai-server, `./wf dispatch … --dry-run` (or the capacity line dispatch prints) shows an available figure near the system's own free percentage, with the output pasted in the ticket's Comments.
- [ ] `./wf check` passes on the branch.

## Comments
