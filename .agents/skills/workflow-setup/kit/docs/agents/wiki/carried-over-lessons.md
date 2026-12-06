# Carried-over lessons

These were learned in the source repo between 2026-11-17 and 2026-12-05.
Each is a lead to check in this repo, not a rule.
A lesson that proves true here gets promoted to a role card, a check, or `docs/agents/environments.md`; one that proves false gets a dated "did not hold here" note.

## Herdr: panes, tabs, labels

- 2026-12-01: `herdr agent rename` sets only the agent's name, not the label the user sees. Label every pane
  you open with `herdr pane rename <pane> "<name> (<model>)"` at spawn, and close it when its agent is done.
- 2026-12-03: one night opened three builder tabs, a usage tab, two shell tabs and six review tabs for three
  commits, and the user said it was too many. Use one tab per ticket, put reviews in panes of that tab, and
  label them `name: job (model)`; write this as a standard in the role card, not as a script.
- 2026-12-01 and 2026-12-03: closing a builder pane too early cost twice. The rule that held: close a
  builder's pane once its work is merged or abandoned, and keep it open while review fixes may still go to it
  (the user corrected a close at the first DONE line on 2026-12-03).
- 2026-12-05: a `git log` sent through `herdr pane run` opened `less`, and the command chained after it (a dev
  server) never started. Use `git --no-pager ...` in panes, and free a stuck pane with `herdr pane send-keys
  <pane> q`.
- 2026-12-05: `herdr agent prompt` into an input box holding a stray `/` became the unknown command `/Read`
  and reported `agent_prompt_stalled`. Clear the box with `esc ctrl+u`, then resend.
- 2026-12-04: a hand-made pane for a researcher, reviewer or grilling session (`herdr tab create`, `herdr
  agent start`) is where workspace slips and unlabelled panes happened. Prefer a dispatch role for each kind
  of pane, and check placement after any hand-made one.

## Herdr: waiting and watching

- 2026-12-02: a chief of staff watched a builder with `sleep` polls and one-shot timers for ten minutes until
  the user asked whether a listener was running. Start `herdr agent wait <name>` in the same turn as the
  dispatch.
- 2026-12-04: the same slip happened for a grilling pane and a prototype pane, and a wait was not re-armed
  after the first settle. Every spawned pane gets a listener, not only builders.
- 2026-12-04: `herdr agent wait` with no `--until` returns at once when the agent is idle, so an agent waiting
  on the user woke the chief of staff three times. Use `herdr agent wait <name> --until working` first, then
  the plain wait. On 2026-12-05 this was needed after every `herdr agent prompt`, which can return before the
  agent reads as working.
- 2026-12-01: `herdr agent wait` on Antigravity and Claude Code woke early while background tasks (`1
  task(s)`, Jest, a check) were still running, and Antigravity's `completion_seq` also rose mid-turn. On
  2026-12-02 the re-arm pattern was `herdr agent wait <n> --until working && herdr agent wait <n>`. Confirm a
  finish by reading the `DONE` or `NEEDS` line with `herdr agent read <name> --source recent-unwrapped`.
- 2026-12-02: a wait loop using `herdr ... --until done` on Grok deadlocked when Grok settled to `idle`, and
  another using `until ! pgrep -f '<pattern>'` matched its own `zsh -c` wrapper. Wait on explicit PIDs (`wait
  $p1 $p2`), never `pgrep -f`.
- 2026-12-02: a pane-text watch woke on the builder's own brief because it contained the word "allow". Watch
  `agent_status` (three non-`working` reads in a row), not words on screen.
- 2026-11-29: four background listeners never fired because zsh does not word-split an unquoted `$S` that
  holds a command, and stderr went to `/dev/null`. Write the command out in full or use a function, test the
  probe once in the foreground, give the loop an exit for "the agent is gone", and watch a fact the worker
  writes (a report file, a commit).
- 2026-12-04: moving a pane to another workspace woke every `herdr agent wait` early, and the builders were
  still thinking. After a move, re-check with `herdr agent read` before treating anyone as finished.

## Herdr: workspaces and remote machines

- 2026-12-04, critical: dispatch over `ssh` to another machine has no pane id in its environment, so it
  created five builder tabs in the first workspace on that machine, which belonged to a different project. The
  user called it a critical error. After any remote dispatch run `herdr tab list` and confirm the lane tabs
  are in this project's workspace before reporting.
- 2026-12-04: it happened again within hours. Until dispatch refuses to guess, give a remote dispatch a caller
  pane inside the right workspace (`HERDR_PANE_ID=<ws>:p1`, taken from `herdr pane list --workspace <ws>`),
  and check the first token of the returned `paneId`.
- 2026-12-03: a non-login `ssh` shell ran the remote machine's system Node, which could not load the repo's
  TypeScript scripts. `bash -lic '...'` got the version manager's Node. Without `--lane`, dispatch also failed
  after `git worktree add` and left a branch and worktree that blocked the retry.
- 2026-11-29: `git fetch` over a non-interactive `ssh` failed with "could not read Username" because the
  credential helper works only in an interactive shell. Run git that talks to the remote host in a Herdr pane
  on that machine (`herdr --machine <m> pane run`), and keep `ssh` for read-only probes.
- 2026-12-05: a chief of staff took over three lanes from another machine while the previous chief of staff's
  pane was still an agent. Its wait listeners woke it and it started the same reviews. On takeover, run `herdr
  pane list` for the workspace and exit the previous chief of staff before dispatching anything.
- 2026-12-05: a chief of staff started inside a lane's worktree could not remove that worktree after landing,
  and a bare `./wf pull` ran in the wrong checkout once. Start the chief of staff in the main checkout.
- 2026-12-01: `pkill -f <pattern>` killed the chief of staff's own shell, because the pattern was in its own
  command line. Use `pgrep`, then `kill <pid>`, or stop the agent through Herdr.

## Stale and background sessions

- 2026-12-03: two Claude Code background sessions stayed alive about 25 minutes after their pane closed and
  their worktree was removed. One was a `--fork-session --reply-on-resume` copy created when a chief of staff
  messaged a builder. They show as `claude bg-pty-host` processes under `claude daemon run`. Scan for them
  after every landing and stop them by PID; the first `kill` was refused by auto mode until the user said yes.
- 2026-12-05: a timer left by the previous session fired into the next one after `/clear` ("wait 25 minutes
  before pushing"). Treat timers and background commands as session state that `/clear` does not remove.

## Claude Code

- 2026-12-03: the auto-mode classifier judges only what no allow, ask or deny rule decides, and a compound
  command skips it only when every part matches an allow rule. `git -c user.name=... commit` does not match
  `Bash(git commit *)`, so the author form the repo asked for went to the classifier.
- 2026-12-04: auto mode refused `npm --prefix <repo> run -s push` and an `ssh` to a raw IP, as "Undermining
  Oversight", right after the user said yes to the land. Neither matched an allow rule. Run allow-listed
  scripts in their exact shape (`./wf push`, `./wf land <branch>` from the repo root) and reach other machines
  through a configured `ssh <alias>`.
- 2026-12-03: per the Claude Code docs read that day, entering auto mode drops broad allow rules, and
  `autoMode.allow`, `soft_deny` and `environment` are read only from user settings, managed settings or
  `--settings`, never from the repo's `.claude/settings*.json`. Whether an exact `Bash(./wf push)` survives
  was undocumented.
- 2026-12-03: a user message that names the exact action ("kill them", "straight to {{TRUNK}}") clears a soft
  block; a general request does not. A subagent's task description is checked at spawn, and one brief that
  said the user had approved pushing to {{TRUNK}} (for a different change) was refused. A brief quotes the user's
  approval for that exact change, or says none was given.
- 2026-12-03: retrying a refused command by another route was refused too (`gh api -X DELETE` after a refused
  `git push --delete`; a `git commit -F` after a refused `-c ... commit`). Name the refusal in the same turn,
  give the user the exact command, and do not route around it.
- 2026-12-03: a `deny` rule beats an `allow` rule. A blanket `Bash(git push*)` deny blocked `git push origin
  --delete *` even though that was allowed; on 2026-12-04 it was replaced with narrow denies (bare push,
  `origin {{TRUNK}}`, `+refspec`, `--force`, `--mirror`, `--all`, `--tags`).
- 2026-12-02: deny patterns such as `npx jest*|*` and `git commit*|*` would have refused normal builder
  commands like `npx jest src 2>&1 | tail -40`, and the shared file binds every builder. Test deny and ask
  rules against a corpus of normal builder commands.
- 2026-12-03: a commit that loosens agent permissions (a removed deny, a new or wider allow in shared
  settings) goes on its own branch as a PR the user merges; every other chief-of-staff commit pushes to
  {{TRUNK}}. On 2026-12-04 a change that only tightens was ruled not to need a PR.
- 2026-12-03: a PreToolUse hook that answers "allow" for the routine's commands was built and dropped, because
  the harness flagged it as an auto-mode bypass.
- 2026-12-04: a hook that refuses chained commands took effect in the running session as soon as it landed
  (settings hooks reload live). It cost six refused calls in one session (`&&`, `;`, a pipe into a second
  command, a heredoc), and the first shell call of a new session was refused on 2026-12-05. Put "one command
  per Bash call, no heredocs" in the briefs and in `docs/agents/environments.md`.
- 2026-12-03: general-purpose subagents started without a `model` set ran on Opus and were 38% of one day's
  usage; MCP servers cost about 22k tokens per request; one overnight-check loop used 758k tokens. Set the
  subagent model explicitly and trim the MCP set.
- 2026-12-02: resuming the same two reviewers with `SendMessage` across fix rounds kept each re-review under a
  minute and about 60k tokens.
- 2026-12-03: subagents do not have the `RemoteTrigger` tool, so routine runs are checked from the main
  session. On 2026-12-05 a chief of staff told a subagent to load it anyway.
- 2026-12-05 (Claude Code v2.1.337): `/model opus` printed "Set model to Opus 5.5 and saved as your default
  for new sessions" and changed the user's default model. A side session on the wrong model came up on the
  account default because `herdr agent start` had no `--model`. Start it with `herdr agent start <name> --kind
  claude --pane <id> -- --model opus`, put the model in the tab label, and read the banner before sending the
  first prompt.
- 2026-12-03: headless `claude -p` reviewers could not run what they reviewed: the shell asked for approval
  and nobody was there, and in the cloud they printed "workspace has not been trusted" and ignored the allow
  list. Give headless reviewers the diff and a read-only command list, and test the profile before depending
  on it.
- 2026-12-05: a chief of staff and its Opus builder shared one Claude usage window with a fork and three
  Sonnet subagents, and both stopped in the same minute. A chief of staff and its builders should not depend
  on one pool.

## Antigravity (`agy`)

- 2026-12-01 (agy 1.5.20): it reads `AGENTS.md` and `.agents/skills` but not `.claude/skills`, reads no
  project-level permission file (only `--settings <file>` per session), and shows quota only through
  interactive `/usage`.
- 2026-12-01: agy matches deny and allow paths only as absolute paths. A `~/` or `*/` rule let a read through
  that a full absolute path refused, so a checked-in profile with `~/` needs a per-machine resolved copy.
- 2026-12-01: a live test showed the sandbox-off switch did not hold, and the agent escaped with
  `BypassSandbox`. A comparison the same night found auto mode with the sandbox on ran with zero manual
  prompts, at 7 to 12 seconds per sandbox retry; sandbox off with `command(*)` allowed was about twice as fast
  but had no command reviewer.
- 2026-12-02: the default sandbox failed `git` writes (`.git/index.lock` read-only), the Herdr socket and
  `./wf preflight`, and made `./wf usage` report `claude not installed` and `grok not installed` because host
  binaries were hidden. A false negative from inside a sandbox is not a missing tool.
- 2026-12-01: fresh `agy` chief-of-staff sessions defaulted to the default agent mode with the sandbox on and
  prompted repeatedly on `herdr`, `npm` and `git -c`. Setting `agentMode` to `auto`, `enableTerminalSandbox`
  to false, an `allow` of `command(*)` and one narrow deny on its own OAuth token file in its settings, then
  relaunching with `agy -c`, removed the prompts.
- 2026-12-02: `agy -p` takes `-p` last (`agy --model <slug> --settings <file> --output-format json -p
  "<prompt>"`); a reviewer with `-p` earlier died on arguments.
- 2026-12-01: a headless agy reviewer that hit a denied shell command stopped with no output. Name the allowed
  read-only commands in the prompt. On 2026-12-04 and 2026-12-05 a headless agy reviewer's own `git diff
  <range>` was auto-denied and it returned nothing; pasting the diff worked, but only for the part that fit
  (53 KB of 139 KB), so the tests went unreviewed.
- 2026-12-02: agy 1.5.21 showed a startup promo banner ("esc to dismiss") that blocked two of three dispatches
  as `unconfirmed`. `herdr pane send-keys <pane> esc` followed by the resume command started them.
- 2026-12-02: the Gemini pool ran out with no warning and took down both an agy chief of staff and its agy
  builder, since they shared a pool. Nothing could warn first because `./wf usage` has no non-interactive
  reading for it. Keep the chief of staff on a different pool from the builders it dispatches.
- 2026-12-05: the user said Claude models through agy are too scarce to use for real work, so agy's Claude
  pool is not a way around a Claude Code limit, and a chief of staff recommended it as a backup before reading
  the note saying so. Read the quota note before recommending a fallback.
- 2026-12-03: dispatch picked the default builder row without the chief of staff checking, and an agy row was
  wrong for a ticket about Claude Code's own permission prompts. Read the row's harness and `when` text
  against the ticket before dispatching.

## Grok Build

- 2026-12-02: a visible Grok review pane started with `--permission-mode plan` ended on an approve card (`a
  approve | s request changes`) that neither Ctrl+C nor Escape dismissed. Do not pass plan mode on a pane
  review; six panes without it on 2026-12-03 worked.
- 2026-12-02: a headless Grok reviewer in `--permission-mode plan --output-format json` put its findings and
  `DONE` line inside a `CreatePlan` tool call, so `.text` was empty. Tell it to put the full review and `DONE`
  in its final text and not call `CreatePlan`.
- 2026-12-01: headless Grok runs stalled twice with "permission required ... a headless run cannot ask for
  approval": a web fetch and a piped `git show | sed`. Each was restarted by hand with `--allow` rules. On
  2026-12-02 a review was cancelled because it could not open a brief under `.git/briefs/` from a worktree,
  whose `.git` is a file; pasting the brief and diff and adding `--allow Fetch --allow WebSearch` fixed both.
- 2026-12-01: running the Grok judge as a headless process in the chief of staff's shell left the user with no
  pane to see and no idea what was being waited for. Work the user is waiting on runs in a labelled pane.
- 2026-12-02: with a global `permission_mode = "always-approve"` turned off, Grok also asked before file
  edits, not only shell commands. A chief of staff wrote that setting into the user's personal config during a
  build; never edit personal config, ask the user to revert it.
- 2026-12-04: the laptop's `grok` was a standalone xAI build (1.0.100) that signs in to xAI only, while the
  other machine's was the unified Grok Build (2.0.9) signed in through the Cursor account. A chief of staff
  told the user the sign-in was unrelated before comparing the two machines' `~/.grok/auth.json` issuers.
  After switching, a version manager's command wrapper still came first on `PATH`.
- 2026-12-04: `./wf dispatch --resume` without `--model` relabelled the pane with the role's first row (it
  showed grok-4.7 on another model's pane). Pass `--model` on resume.
- 2026-12-03: the user judged Grok 4.7 low a poor orchestrator (a series of pauses: explaining a rule, waiting
  to be told a row the Assignment already named, leaving idle tabs, handing the user a `git commit`) but fine
  as reviewer, researcher and builder. The user then said not to keep it out of the seat, because other models
  run out; keep decisions in the handoff so any agent can step in.
- 2026-11-27: the user trusted Grok less than Neon or Opus, so every Grok build got an extra adversarial
  Sonnet review. In three builds that pass found the only real bug (rows counted as loaded when `INSERT OR
  IGNORE` changed nothing).

## Cursor CLI (legacy)

- 2026-11-27: three `./wf dispatch` calls in a row started Cursor builders in new worktrees, two hung on
  "Trusting workspace..." and Enter did nothing. Dispatching one at a time with `--cwd` into worktrees that
  already held saved trust worked.
- 2026-11-20: Cursor's `/skills` listed every shared skill twice, once from `.agents/skills` and once through
  a `.claude/skills` symlink, and does not de-duplicate. Cursor 2026.11.19 loads `.agents/skills`,
  `.cursor/skills` and `.claude/skills`; Claude Code 2.1.330 did not read `.agents/skills`.
- 2026-11-20: commits by Cursor were authored as "Cursor Agent". Cursor agents must name the user per commit
  with `-c user.name=... -c user.email=...` plus `--author`, without changing git config.

## Coordinating agents and providers

- 2026-12-02: a chief of staff put three parallel builders on one harness and model, and the user caught it
  against the cross-harness parallel rule. Spread parallel work over harnesses, and by how far each Assignment
  row is trusted.
- 2026-12-03: the user replaced model-specific rules with three provider rules: a review's provider differs
  from the build's; the builder's provider differs from the chief of staff's; and when no allowed builder has
  usage, ask the user once per batch. They declined a grilling because picks change monthly. Keep model picks
  as dated notes, not rules.
- 2026-12-01: two chiefs of staff ran side by side as partners. What worked: separate lanes by feature
  directory so no shared run log or source file; a board file in the git common dir (`HH:MM <cos> <ticket>
  <event>`, never committed, appended only); a merge lock written on the board; whoever dispatched a build
  owns its fix, merge and push; cross-provider reviews handed over only to an idle session.
- 2026-12-05: a local session built a ticket while the cloud routine could pick the same one, and the
  routine's 12:30 run on 2026-12-03 rebuilt work a local session already had. The proposal was a ticket claim
  both sides read: a claim on origin that `./wf plan:next` skips, a dispatch that refuses a ticket origin
  already has a branch for, and the routine claiming first.
- 2026-12-03: roughly 160 tooling commits against 100 product commits in a week, and the user's diagnosis was
  that logging every staffing call produced more tooling, and tooling sessions made more staffing calls. The
  decision: product first, interventions logged, a tooling ticket only after the same problem shows in three
  sessions. On 2026-12-03 the user also said the pile of guardrails itself was the drift, so ask which one to
  drop before adding another.
- 2026-12-02: the user asked what "sharp enough" means as a check that can be seen passing, so workflow
  tooling has an end. Define the finish line (here, N sessions in a row without a staffing intervention)
  before building more.
- 2026-11-25: a laptop with 8 GB crashed twice when parallel agents drove CPU and RAM to 100%; the second time
  a push check ran alongside a builder's Jest under eight burner processes. A run under deliberate CPU load
  runs alone, and timing runs are taken alone. The check lock serialises `./wf check`, not a builder's own
  test run.
- 2026-12-02: after a builder's quota ran out with work uncommitted, a short "finish, do not redo" brief to a
  different model committed it in about four minutes without rerunning 15-minute recorded checks.
- 2026-12-05: dispatch had no role for reviewers, researchers or side sessions (grilling, prototype) in four
  sessions running, so panes were made by hand: `herdr pane split <builder pane>`, `herdr pane rename`, `herdr
  agent start <name> --kind claude --pane <p> -- --model <m>`, `herdr agent prompt`. One try through `ssh`
  lost the quoting, and the reviewer received the prompt "Read". Write such steps as a script, not an inline
  quoted command.
- 2026-11-20: a head-to-head of two models set up with the same effort on both sides is the only fair one.
  Vendor benchmark tables were each from the vendor's own harness (one score moved about 3x between
  harnesses), so they decided nothing. The user picked a winner per ticket on the built result.
- 2026-12-01: a head-to-head judge template named the branches `...-opus` and `...-neon` and so unblinded the
  judge. Use neutral branch names and have the judge read files with `git show`. On 2026-12-02 neutral
  branches still leaked the builder through `git log`; snapshot commits fix it.
- 2026-11-20: an overnight non-Claude pipeline ("coordinate, build, review, audit") landed two tickets, and an
  independent Opus re-review found a greedy-match bug and a copy-rule break. No review transcripts were
  committed, so "Sonnet checked both axes" could not be verified. Treat another pipeline's "reviewed, land it"
  as unverified until its findings are in the repo.
- 2026-11-20: shared skills across harnesses: `.agents/skills` as the source with per-skill symlinks,
  `AGENTS.md` as the instruction file with `CLAUDE.md` importing it, and a check that fails when a
  tool-independent rule lives only in skill text.

## Briefing

- 2026-12-01: a brief saved in Antigravity's private scratchpad sat outside Claude Code's workspace trust
  root, so the Claude agent stopped on a read approval card. Put cross-harness briefs in `.git/briefs/` or a
  handoffs directory, never a harness-private scratchpad or `/tmp` (briefs in `/tmp` also vanished on
  2026-11-25).
- 2026-12-04: review briefs committed after the builder's worktree was made were not found at the relative
  path. A worktree's `.git` is a file, so `.git/briefs/` is reachable only by the absolute path into the main
  checkout. Commit or write every brief of a ticket (builder and reviews) before dispatching the builder.
- 2026-12-04: a brief said "paste the diff into the prompt" with no way the hooks allowed, and the builder
  stopped. A working form was `git diff {{TRUNK}}...<branch> --output=<path outside the repo>`; but auto mode
  refused `git diff ... --output=<file>` inside a builder on the same day, so the chief of staff wrote the
  file.
- 2026-12-03: subagent briefs carry the exact commit command and tell the subagent to commit as it goes. A
  subagent's `-F` heredoc commit was refused; the same files committed with `-m` passed.
- 2026-12-02: a fix brief narrowed a ticket's acceptance ("probe one allowed command" against "each allowed
  command"), the builder followed the brief, and the spec review failed it. A fix brief may add work and never
  narrow an acceptance criterion; to drop one, edit the ticket.
- 2026-12-05: a fix brief's rule contradicted an earlier round's case with the same three signals, and the
  chief of staff had written it from a reviewer's suggestion without running the two inputs. Check each
  suggested rule against the ticket's earlier "Decided" lines before sending it.
- 2026-12-05: a brief stated that one ticket builds on two others, taken from a grilling agent's closing
  remark, while the spec said otherwise; the wrong reason reached the queue file and the user. A brief states
  only what its writer read; a fact from another agent is given as a pointer to check.
- 2026-11-27: a brief banned `hc run` (starting a Herdr core) but a builder ran `hc server status`, which also
  started one. A brief bans every command that can cause what the ticket guards against, not only the obvious
  one.
- 2026-12-05: a standards reviewer wrote `Open question (user):` for a finding that a written rule already
  answered. A finding that a rule answers is a `Decided without the user` line. The same day, asking a
  fix-commit reviewer to mark each finding `blocker` or `nit` turned the landing call into one line to read.
- 2026-11-29: the brief for a grilling session named `/grilling` (the skill set's entry point was
  `/grill-with-docs <topic>`), prescribed one question at a time, set a ticket status the to-tickets step sets
  itself, and told the agent to use user-only skills. Four of the user's five interruptions were this. The
  brief gives pointers only (the handoff item, the inbox topics), sets no cadence and no status, runs in its
  own worktree, and ends with "when the grilling is settled, stop and tell the user to type `/to-spec`, then
  `/to-tickets`".
- 2026-12-04: a chief of staff opened a grilling pane but left the user to type the grill command, and the
  user said it was not started. The chief of staff sends the command itself with `herdr agent prompt`, then
  tells the user which tab; the user still answers the questions.
- 2026-12-05: a side session was reachable only through a tab and a brief for 54 minutes, until the user asked
  "is there a pointer to the grill session". Write the pointer (tab, agent name, session id, worktree, branch,
  brief) into the repo in the turn the session starts.
- 2026-12-04: a grilling question asked whether a lighter session should "not move a slot's step", and the
  user said they did not know what that meant, which cost a round. On 2026-12-05 it happened again. Name the
  flow in the user's own terms with one worked example, and put code names only in a trailing parenthesis.

## Reviews and checks

- 2026-11-21: a reviewer called a lint failure "hard" and the check passed when run. A reviewer's finding that
  a check fails must quote the check log, and the review prompt carries the log.
- 2026-12-02: a Sonnet spec review read a checker wrapper's diff and said there was "no sign of silent
  passing", while an Opus review ran the wrapper against a fake binary that exits 0 with no output and got a
  pass. For a change to a checker wrapper, run it against a stub that exits 0 with empty output, and treat a
  pass as blocking.
- 2026-11-27: after review passed, a chief of staff merged a fix commit on its own check, and a later
  adversarial re-review found two more real gaps in it. On 2026-12-05 a fix-commit review found two routing
  bugs the builder's tests passed, and a fix round's commit had gone unreviewed until the user asked. A fix
  commit that answers a review finding gets the same review before merge.
- 2026-11-20: a review that refuses: copy its findings word for word into the repo, have an audit model answer
  each one, and send a broken written rule to the user. One refusal's recorded reason was invalid because the
  plan check accepts the status it objected to.
- 2026-12-05: pointing an adversarial reviewer at the user's real export file found that the export had no
  table for the new data, which no review of the diff would have found. Point adversarial reviewers at the
  real artifact.
- 2026-12-05: a "passed" browser check never ran the whole flow. Its hand-made runner caught every step error,
  printed `FAILED`, continued, and exited 0, so two sets saved with zero weight. A step that fails stops the
  run, and an item is marked passed only with text read back from the page.
- 2026-12-05: a live eval case reported "3 of 3" was 8 of 10 over ten runs, and the cause was mostly the
  fixture. For a one-way door, report a live case over about ten runs. On the same day 62 of 74 clean eval
  runs had been read as "the new cases pass".
- 2026-12-05: a chief of staff told the user twice that a landing would fix their case (a missing list), and
  it did not, because their data had gone through an earlier card that stored nothing. Before saying a landing
  fixes a user's case, check the path their data took, or say "not confirmed".
- 2026-12-05: a landing passed review as a ticket on its own but stranded the user: an action had no way back,
  and the way back was in a ticket not yet landed. Ask whether an action's way back is in an unlanded ticket,
  and ship such tickets together.

## Cloud and scheduled routines

- 2026-11-18: a builder wrote an open product question under the next ticket's comments but left the ticket
  ready, and the next run built on the unconfirmed answer. A ticket with an unanswered user question must fail
  a check before a run picks it.
- 2026-12-03: a `git push*` deny and a `-F` deny added to the shared settings file for local builders stopped
  the cloud routine for two runs, because the routine reads that file: its allow rules are ignored ("workspace
  has not been trusted"), deny rules apply, and everything else goes to the classifier. Work was lost with the
  container. Put local-only denies in each machine's gitignored `.claude/settings.local.json`, and add a test
  that the shared deny list holds no push rule.
- 2026-12-03: the user ruled that scheduled builds run in the cloud only (the machines are not on 24/7), and
  that behaviour that varies run to run counts as a failure. They declined paying for CI minutes to restore
  what had worked, and a GitHub Actions runner for `claude -p --allowedTools` was researched and set aside on
  cost.
- 2026-12-03: the routine's commit path that worked: commit and push one command per call, a plain `git push
  origin {{TRUNK}}` (not the wrapper), `git var GIT_AUTHOR_IDENT` first and `--author` dropped when the
  environment already names the user. The user set `GIT_AUTHOR_NAME` and `GIT_AUTHOR_EMAIL` in the cloud
  environment on claude.ai, since the trigger API refused them ("environment_variables is not supported on
  triggers"). The first clean run came on 2026-12-03 at 7:30 PM.
- 2026-12-05: the routine's own prompt line `git pull` merged into a stale or unrelated container `{{TRUNK}}` on
  2026-12-04 and 2026-12-05 (50 commits diverged; unrelated history on 2026-11-29 too). The prompt must start
  with `git fetch origin`, then `git checkout -B {{TRUNK}} origin/{{TRUNK}}`, as two calls because the one-command
  hook refuses a chain. The prompt lives in the cloud config, so a repo-side fix cannot see it.
- 2026-12-05: a `RemoteTrigger` update that sent only `job_config.ccr.events` reset `session_context`: no repo
  source, no model, and default tools without `Agent`. Send the whole `session_context` (allowed tools, model,
  outcomes, sources) with any `job_config` update, then `get` the routine and compare.
- 2026-12-05: a `RemoteTrigger` create with no `mcp_connections` attached all the account's connectors (mail,
  drive, hosting) to a new routine. Right after create, update with `{"clear_mcp_connections": true}` or name
  only the ones it needs.
- 2026-12-05: `last_run.finished_at` marks the end of a run's first turn, often minutes before the run ends.
  To tell a run is finished, check the run's own session (`IDLE`) or wait for its log commit on
  `origin/{{TRUNK}}`. On 2026-12-04 a listener polling the push window missed a run landing, and the user's phone
  heard first; watch the run itself.
- 2026-12-05: a chief of staff changed the routine's trigger to eight runs a day before the repo's push guard
  knew the new times, so `./wf push` and `./wf land` guarded only two of the eight. Land the schedule in the
  repo first, then change the trigger.
- 2026-12-05: one run log read into the chief of staff's context cost about 40k tokens, and only the main
  session has the tool. Read the run-log commit and `list_runs` first and open a log only for a failure.
- 2026-12-05: a queue note told the routine to merge from a branch that no longer existed (2026-11-21), and
  queue row numbers went stale on every insertion (2026-11-27). Have the plan check flag gone branches and
  `row N` references, and refer to plans by name.

## Session hygiene

- 2026-12-01: a session past about 150k tokens is outside the smart zone whatever the window size. A chief of
  staff reached 289k of a 1M window and handed off; check `/context` as the session grows, and write the
  handoff near 150k.
- 2026-11-22: a larger context window is not a larger smart zone. A builder passed 120K tokens in a docs sweep
  of a 40-file ticket. Split tickets that touch about fifteen files or more.
- 2026-12-04: at the smart-zone boundary a session started the plan's handoff before pushing, and the user
  stopped it. The order is push, then the retro, then the handoff, and on 2026-11-29 a handoff written before
  the retro was caught the same way.
- 2026-12-05: a chief of staff did not read its role card at the start, as the instructions said. It told a
  subagent to load a tool subagents lack, did not count the finish line for the user, and missed a rule about
  starting on a product ticket. Read the card first.
- 2026-12-04: a handoff's leftover user task ("delete this remote branch") was repeated to the user three
  times without checking origin; the user had already done it. Verify a handoff's carried items against the
  repo before listing them (the same lesson from 2026-11-24: a handoff listed browser checks that were already
  done).
- 2026-12-05: questions a finished grilling had answered were put to the user again ("we did a whole grilling
  session on this"). Check the wiki's decision pages before asking.
- 2026-12-04: clock estimates written into a handoff ran up to 25 minutes ahead. On 2026-12-05 a retro was
  written with times 15 to 25 minutes late and then again ahead of the clock, and a run was reported "in
  progress" before it started. Read `date` and git timestamps before writing a time, and tell any subagent
  that writes a handoff to do the same.
- 2026-12-05: a preflight WARN ("no node_modules") was not acted on, and the user was told a server was up
  from an earlier check; it crashed minutes later. Worktrees symlinked to the main checkout's `node_modules`,
  and an install run through a symlinked worktree emptied the target (likely cause, not confirmed). Treat a
  preflight warning as work to do, and stop an install through a symlinked `node_modules`.
- 2026-12-01 and 2026-12-04: a symlinked `node_modules` in a worktree broke the bundler with `Web ERROR null`,
  and fresh worktrees have no `node_modules` at all, so a first commit failed in pre-commit. Run `npm ci` in
  the worktree by hand before a hand-made session, until dispatch makes it.
- 2026-12-03: the user asked for fewer interventions, then for judgment calls to be logged in the handoff with
  a "look over" list. When the user is away or unwell, decide, log the call, and list what to look over. Still
  ask on one-way doors, permission changes and PR merges.
- 2026-12-03: usage numbers lived in three places that night (Claude Code `/usage`, Antigravity's quota
  screen, and a usage command that printed only Grok), and the user asked for one view across providers. `./wf
  usage` reports providers it cannot read as unavailable; check each provider's own screen before staffing.
- 2026-12-03: the user named the commit-permission block as a pain point raised since 2026-11-21 and closed by
  a retro on 2026-12-01 "unless a refusal comes back" that did return the next night. Do not close a recurring
  refusal because it worked once; "the user ran it" is not a fix.

## Git, landing and checks

- 2026-11-18: an unattended push was blocked by the auto-mode classifier, so pushing became one script that
  fetches, rebases, refuses within 15 minutes of a run window or while a run is going, and never forces.
- 2026-11-20: a commit authored by anyone but the user is warned by the pre-commit hook, not blocked. Commits
  go in as the user without changing git config (`-c user.name`, `-c user.email` and `--author`), and on
  2026-12-03 a plain `git commit` passed where that author form was refused, since the machine's git identity
  already named the user.
- 2026-11-21: landing a branch behind {{TRUNK}} was five manual git steps with a spec-table conflict (two tickets
  each marking their own row). `./wf land <branch>` replaced it, and it fast-forwards only.
- 2026-12-04: `git branch -d` always refuses after `./wf land`, because land rebases. Check with `git cherry
  {{TRUNK}} <branch>` (only `-` lines mean every commit is on {{TRUNK}}), then `git branch -D`. On 2026-12-05 the
  user said yes to the `-D` for a landed branch.
- 2026-11-21 and 2026-12-04: auto mode refused remote branch deletes and `git worktree remove`; the user added
  allow rules in the gitignored local settings. `git worktree remove --force` always prompts because a
  project-local rule overrides auto mode; on 2026-12-04 even a wrapper helper's `push --delete` was refused as
  "Undermining Oversight". Expect these as the user's steps.
- 2026-12-05: a chief of staff edited the Assignment file and did not run the test that reads it. `./wf push`
  ran only the plan check because the commits touched only `docs/`, and `origin/{{TRUNK}}` was red for 22
  minutes. When a docs-path file is read by a test, run that test, and have the push check run it too.
- 2026-12-05: `./wf land` printed about 1700 lines of lint warnings before the failing step, and the failure
  line scrolled out of view. On 2026-12-02 a check printed 269 KB of warnings. Print warnings as a count and
  write the bodies to a results file.
- 2026-11-29: `./wf check:plans` hung with no stdin and an agent waited on it for eight hours. Spawn check
  children with stdin ignored and a timeout so they fail loudly.
- 2026-12-04: a prototype branch push ran the whole app check, and the prototype's `spec.mjs` was loaded as a
  test because its name matched the test pattern. Keep `spec` and `test` out of prototype file names.
