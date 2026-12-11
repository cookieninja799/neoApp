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

**Status:** done (2026-12-11, on branch workflow-tooling-31, not merged)

- [x] Tests first, seen failing: a fixture of real `vm_stat` output (or `memory_pressure` output) from the Mac parses to the available GiB the reclaimable pages give, not the free pages alone; output with a missing field returns null and the reader falls back as today.
- [x] On `darwin` the snapshot uses the new reading; on Linux it still uses `MemAvailable`.
- [x] On ai-server, `./wf dispatch … --dry-run` (or the capacity line dispatch prints) shows an available figure near the system's own free percentage, with the output pasted in the ticket's Comments.
- [x] `./wf check` passes on the branch.

## Comments

**Builder, 2026-12-11 (Claude Opus 5.5, ai-server).**

Built: `parseMemoryPressureAvailableGiB` in `.agents/workflow/capacity-check.ts`, a pure parser of `memory_pressure -Q` text: the "System-wide memory free percentage" times the byte total in the output's own header line, null when either line is missing. `readSystemCapacitySnapshot` now picks the reading by platform (injectable `platform`, default `process.platform`): `darwin` runs `/usr/bin/memory_pressure -Q` behind an injectable `readMemoryPressure`, everything else reads `/proc/meminfo` `MemAvailable` as before; a null reading on either falls back to `os.freemem()`. On Linux the memory_pressure reader is never called (tested). The existing snapshot tests now pass `platform: 'linux'`, so they test the meminfo path on any machine; no assertion was loosened.

Decided without the user: `memory_pressure` over `vm_stat`. Both were captured here at the same moment. `memory_pressure -Q` said 94% free (the same figure as `sysctl kern.memorystatus_level`); `vm_stat` free + inactive + purgeable + speculative came to 3,042,581 pages × 16 KiB = 46.4 GiB (72%). The box asks for a figure near the system's own free percentage, and only `memory_pressure` gives that, by construction; it is also one integer and two lines to parse. The cost is 1% granularity (0.64 GiB on this machine), well inside the 1.5 GiB margin. The kit's copy (`.agents/skills/workflow-setup/kit/workflow/capacity-check.ts`) is left as shipped: an upstream skill stays as shipped.

Seen failing first: with a stub parser returning null, 2 of the new tests failed (the 94% fixture parse, and "on darwin reads memory_pressure, not /proc/meminfo", which read meminfo); the missing-field and fallback tests passed against the stub, as they should.

Fixtures, captured on ai-server 2026-12-11:

```
$ memory_pressure -Q
The system has 68719476736 (4194304 pages with a page size of 16384).
System-wide memory free percentage: 94%

$ vm_stat   (first lines)
Mach Virtual Memory Statistics: (page size of 16384 bytes)
Pages free:                                  2118092.
Pages active:                                 901980.
Pages inactive:                               907778.
Pages speculative:                             10546.
Pages throttled:                                   0.
Pages wired down:                             136012.
Pages purgeable:                                6165.
```

Live box: `./wf dispatch … --dry-run` does not run the capacity check, so a one-off call of the snapshot function on ai-server, next to the system's own figure:

```
$ node -e "import('./.agents/workflow/capacity-check.ts').then(m=>{const s=m.readSystemCapacitySnapshot();console.log(JSON.stringify(s));console.log('os.freemem GiB', (require('os').freemem()/2**30).toFixed(2));console.log(JSON.stringify(m.decideCapacity(s)))})"
{"availableMemGiB":60.16,"totalMemGiB":64,"loadAvg1m":0.9814453125,"cpuCount":15,"activeAgents":0,"estimatedPerAgentGiB":1.5}
os.freemem GiB 32.60
{"action":"start"}

$ memory_pressure -Q
The system has 68719476736 (4194304 pages with a page size of 16384).
System-wide memory free percentage: 94%
```

60.16 GiB is 94% of 64 GiB. The old reading would have been `os.freemem()`, 32.60 GiB at that moment (about 2 GiB on the morning the bug was seen).

`./wf check`: plans, agents, typecheck, lint and test pass; build fails with Turbopack unable to resolve `next` from the worktree, the known worktree failure on this Mac, the same on master. `./wf selftest`: capacity-check 19/19; the failures are the known ones (context-size.test.ts ×2, h2h-judge.test.ts), and `./wf baseline -- ./wf selftest` on master fails the same tests (plus push.test.ts in its temp checkout).

Removes: the `--force` grant on ai-server ends when this lands; moving that entry of `docs/agents/permissions.md` to the history is the chief of staff's, not done here.
