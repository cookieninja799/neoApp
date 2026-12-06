# 16: Addition 4: Interactive size comparison stage ("Stand next to it")

Parent spec: [../spec.md](../spec.md). Addition 4 in [../amped.md](../amped.md); stories 13 (the landmark half) and 38.

## What to build

"Compare size" in the NEO panel opens a 2D SVG stage (no second WebGL context) placing the NEO's deterministic outline (tagged `drawn`) beside a real-world landmark chosen for its size bracket (city bus about 12 m, blue whale about 30 m, football pitch about 105 m, Eiffel Tower about 330 m, Mount Everest about 8,849 m), with a toggle between NASA's minimum and maximum diameter estimates (tagged `NASA`). Neutral landmarks only: no craters, no city destruction. Under reduced motion the toggle snaps with no transition.

If this ticket is dropped, story 13's "visual size comparison" half is unmet: the panel still states the diameter range in metres and kilometres.

Spec sections: Slice 5 ("Interactive size comparison stage"), Slice 6 (on phones and reduced motion), Stories 13, 38, Principles 3, 4, 6.

**Blocked by:** 11, 12.

**Stops at:** None.

**Where:** local.

**Removes:** Nothing.

**One-way door:** no. Can be dropped alone.

**Builder fit:** narrow for the selector, broad for the SVG art. Standard row or above.

**Size:** M.

**Status:** ready-for-agent

- [ ] Tests first: a pure bracket selector maps any positive diameter to a valid landmark and a finite scale ratio, tested at each bracket boundary and for tiny and huge values; seen failing before it exists.
- [ ] Runtime check, screenshots: the stage at a small, a medium and a large NEO; min/max toggle changes the outline's size; phone sheet width; reduced motion snaps.
- [ ] Landmark lengths are cited in the module's comment with a source.
- [ ] `./wf check` passes.

## Comments
