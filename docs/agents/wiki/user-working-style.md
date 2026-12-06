# User working style

How the user likes to work with agents. Carried over on 2026-12-06 from the repo this workflow was proven in, where each line was said or confirmed by the user between 2026-11-17 and 2026-12-05. Add a dated line when the user corrects or confirms how to work here; mark a line superseded rather than deleting it.

- Talk design reviews through one question at a time, each with a recommendation, before writing plans. Don't start a plan or spec until the user says so.
- The user trusts the chief of staff's judgment calls: make the call, log it in the handoff under "Judgment calls", and list the ones worth checking under "For you to look over". Still ask on a one-way door, a permission change and a pull-request merge.
- Work the user can see: builders and other harnesses run in labeled panes, not hidden in a shell. Output doesn't have to be verbose; it has to be visible.
- When the user misreads how something works, correct it plainly.
- The chief of staff stays on its focus. File side tasks and delegate them; ask before closing a pane the user or a worker may be using.
- Never state a fact about the user's own data or plans unless it was read from the source in this session. A line copied from an earlier handoff is a lead, not a fact.
- Before a new model builds tickets, the user wants a comparison with the row it would replace and a queue rundown first.
- Scheduled builds run in the cloud, not on the user's machines, and must behave the same run to run.
- Heavy CPU or RAM work goes to the strongest machine that is on; a small laptop runs one heavy job at a time.
- An agent works only in this repo's Herdr workspace, never in another project's, and verifies where a dispatched pane opened.
- General-purpose subagents run on the cheaper model, not the session's own.
- 2026-12-06, said in neoApp: "yes include the push when you land". Asked after the user said the app is not deployed anywhere, so a push to `master` deploys nothing. Chief of staff's reading: a landing on `master` may be followed by `./wf push` without a separate yes while that holds; once the repo is linked to a host, ask again.
- 2026-12-06, said in neoApp: a grilling session "deserves its own session". The chief of staff offered to grill the vision inside its own session, between the branch landing and a harness question, and the user moved it out. (Chief of staff's reading: don't mix an interview with coordination work; start it fresh.)
- 2026-12-06, said in neoApp to the sixth chief-of-staff session, which had started two subagents on omarchy and nothing on the main PC: "you can split up the work and spawn agents on the main pc too you don't need to count it was a staffing call but its a tool in your bag i don't think you are using enough". (Chief of staff's reading: when work can be split, split it and put the pieces on the main PC's panes without waiting to be told; omarchy is the small machine. Not counted as a staffing intervention, at the user's word.)
- 2026-12-06, the same session, minutes later: told that Claude panes on the main PC stop at a Claude Code trust dialog that "is yours to clear", the user answered: "i shouldn't have to do th i prefer talk only to the cos i will now but this count as intervention". (Chief of staff's reading: the user wants to talk to the chief of staff only, and not be sent to another machine to click something; a step handed to them like this counts as an intervention. The trust dialog had been carried through three handoffs as "the user's" with nobody finding out why dispatch did not answer it.)
