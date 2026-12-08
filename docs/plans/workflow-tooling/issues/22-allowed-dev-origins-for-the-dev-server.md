# 22: `allowedDevOrigins` in `next.config.mjs`, so the dev server can be opened from another machine by address

Parent spec: [../spec.md](../spec.md). Found in the twenty-fourth chief-of-staff session (2026-12-08; handoff `docs/agents/handoffs/2026-12-08f-chief-of-staff.md`, "Rules new this session" and to-do 4).

## What to build

What was seen: `next dev` ran on the main PC and was opened from omarchy by the Tailscale address (`http://100.71.53.36:3000`). The page loaded and then hung on "Loading the 3D Scene". Next.js 16 blocks its dev resources for a host not in `allowedDevOrigins`; the log line was "Blocked cross-origin request to Next.js dev resource /_next/hmr". `ssh -N -L 3000:localhost:3000 pc` and `http://localhost:3000` got past it without a config change. The user did not confirm the scene rendered through the forward.

Wanted, for triage to shape: `next.config.mjs` lists the hosts the dev server may be opened from, so a visitor on another machine can open it by address.

- Open question (user): (2026-12-08, from the twenty-fourth session) Do you want to open the dev server from another computer by its address (for example your laptop to the main PC), or is going through the `ssh` forward and `http://localhost:3000` fine? If by address, which addresses may it allow (for example only the main PC's Tailscale address)? Recommended: keep the forward and add no config, since the list is a security setting that opens the dev server to any host on it. (`allowedDevOrigins`) It was offered to you and not answered.

**Blocked by:** None.

**Stops at:** None.

**Where:** local (desktop-2o35kmv). Seen only on the main PC.

**Removes:** Nothing.

**Size:** S.

**Status:** needs-info

- [ ] Triage: the user answers the open question above.
- [ ] Tests first, seen failing: <if config is added, a test that the config lists exactly the allowed hosts>.
- [ ] Opened from another machine by address, the scene renders (the user confirms).
- [ ] `./wf check` passes.

## Comments

- 2026-12-08 (filed by an agent for the twenty-seventh chief-of-staff session, from handoff 2026-12-08f): written as an open question, not answered. Status is `needs-info` because of the question line. Not run by the filer.
