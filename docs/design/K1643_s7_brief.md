# K1643 stage 7: the stage 5 channel again, now that the gap-window build is a third cheaper

Performance, with exact bars. No look changes. Continue on branch `k1643-s4` in its worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s4`. Read first, there: the `## Handoff` of
`docs/design/K1643_s5_brief.md` and of `docs/design/K1643_s6_brief.md`, and `.claude/probes/K1643s4/notes.md`
(Stage 5 and Stage 6 at the end).

## Known

- Stage 5 (81bc1df2b, not landed): the snapshot channel as rp=gf's default is exact and passed every bar but
  one: on A the drag's main busy % was 12.4 points above master's (bar 5), because main's gap-window build
  (`GfGapTable.values`, 19.5 of 22.7 ms an install) ran at the channel's higher install rate.
- Stage 6 (68bc85cab, 805c724d4, not landed): baking the windows in the gf worker is exact but serial there:
  installs -24 % L / -35 % A, substeps -4 % / -13 %. `__knotGfOpts.chanGw=false` is the stage 5 path.
- K1654 (b883b505f, on master since 2026-12-01): `values` is a third cheaper, bit-identical (gwMs p50 on A_4
  21.4 -> 14.8 ms). It changes master's numbers too, so every comparison here is against the new master.

## This stage

1. `git merge origin/master` into the branch (it holds b883b505f; gf_look.ts will conflict with stage 6's
   `gfGapCrossingsHash`: keep both). Make the stage 5 path the default: `chanGw` off unless asked for. Keep
   stage 6's worker bake behind its switch only if it costs the default path nothing (bundle size included:
   the gf worker went 131 -> 283 KB once it imported gf_look; if the switch keeps that import, take the worker
   bake out of the landing candidate and leave it on a side commit you name in the report).
2. Re-run stage 5's bars on that candidate against the new master.
3. **Done:** stage 4's and 5's exactness checks still 0 diffs and 0 px (chan_exact, cap_s4, uw_stale 0,
   gf_gap_digest unchanged); in the drag on A and L, balanced order (A B B A) against master with a
   master-master control: installs a second up at least 20 %, substeps a second within 1 % of master, main busy
   % not above master's by more than 5 points; D unchanged; `phw=0` and a worker that cannot start still take
   the posted path; `npm test`, `npm run build` green. If the busy bar still fails, report the measured split
   (installs x ms an install, the rest) and stop: do not trade it away, and do not cap the install rate.
4. Only if Done holds with time left: move `chanGaps()` out of gf_app.ts into ribbon_renderer.ts beside
   `update()` so the two cannot drift (K1658's first leftover), with the same checks after.

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. Existing worktree (see above),
branch `k1643-s4`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s4/`. No other agent runs now (a plain merge of origin/master is fine here: neither side holds the old history). Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s4/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

## Handoff

Stage 7, 2026-12-01 04:31-05:23, agent on branch `k1643-s4` (worktree `.claude/worktrees/k1643-s4`). Ready to
land: yes. Done held at 05:02 on the candidate 391fb09c8, and task 4 (bf81a631c) passed the same checks after.
Full record: `.claude/probes/K1643s4/notes.md`, "Stage 7".

- **Task 1.** origin/master (6280b77d0, holding K1654) merged in c6b3d9d44. Candidate 391fb09c8: stage 5's
  channel as rp=gf's default; gf_worker.ts and gf_look.ts are master's again (stage 6's chanGw, gwTake and
  gfGapCrossingsHash out), so the gf worker bundle is byte-identical to master's (131.12 kB). Stage 6's worker
  bake is kept on local branch `k1643-s6-gw` at c6b3d9d44 (stage 6 merged with K1654), not in the candidate.
- **Tasks 2 and 3, against master 6280b77d0** (A B B A, master-master control, perf lock; out/t7):
  installs L +33 %, A +32 %; substeps L +0.1 %, A +1.5 % (+0.7 % past the control's slot bias, upward); main
  busy L -2.4, A +1.4 points; D flat. chan_exact A_4 / L / intro exact, uw_stale 0 of 56, cap_s4 channel vs
  main-path 0 px (A_4, L), gf_gap_digest test unchanged and green; phw=0 and a blocked worker take the posted
  path (s7_fallback.mjs pass). npm test and npm run build green.
- **Task 4** (bf81a631c, K1658's first leftover): chanGaps() left gf_app.ts. ribbon_renderer.ts: update()'s
  head moved verbatim into private `updateHead(main)`, its crossing pass into private `updateGaps()`, and the
  new public `chanUpdate()` runs updateHead(false), updateGaps() and the lean bookkeeping; update() calls them in
  the old order. gf_app.ts's channel install calls `r.chanUpdate()`; ChanGapsHost, chanGaps, GATE_CTRL_EPS and
  their imports are gone. Same checks after on a preview of bf81a631c: all exact, 0 px, fallback pass, timings
  as the candidate's (L +35 %, A +31 % installs; substeps flat / +1.4 %; busy -2.9 / +1.2), npm test and build
  green (ad40332cb records them).
- **Landing.** Net diff against master: gf_app.ts (50 lines), ribbon_renderer.ts (79), the s4 and s6 briefs
  and probe tools. The branch holds stage 5/6 commits whose src changes 391fb09c8 reverts; a squash merge keeps
  master's history clean. No old history (d39e363fe is not an ancestor), so a plain merge is also safe.
- **Left.** K1658's other leftovers were not in this stage's scope. Stage 6's worker bake stays parked on `k1643-s6-gw`.
  All servers (5850, 5851, 5853) and probe Chromes are stopped.


