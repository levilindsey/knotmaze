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
under Done report.

# K1643 stage 6: build the gap windows in the worker

Performance, with exact bars. No look changes. Continue on branch `k1643-s4` in its worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s4`. Read first, there: the Handoff of
`docs/design/K1643_s5_brief.md` and `.claude/probes/K1643s4/notes.md` (Stage 5 at the end).

## Known (stage 5, 15e2c696e, not landed)

- The channel is exact and the overlays' reads are fresh (chanGaps() in gf_app.ts). L passes every bar
  (installs +42 %, main busy +1.6 to +4.4 points).
- A fails one bar: in the drag main busy is 12.4 points above master's (bar 5). The cost is main's gap-window
  build, `GfGapTable.values`: 19.5 of the 22.7 ms an install on A.

## This stage

1. Build the gap windows in the worker beside the channel's samples and transfer them with the snapshot, so
   main only installs. Exact: the tables digest and `test/render/gf_gap_digest.test.ts` at 0 differing
   floats, worker-built against main-built at the same frozen state; `phw=0` and a worker that cannot start
   keep today's main-thread build.
2. Whatever main's overlays read from that pass (under windows, chainCuts, slot cuts, binding points, emergent,
   marker and explore windows) still equals the posted path's: `uw_stale.mjs` 0, stage 4's exactness checks
   0 diffs and 0 px.
3. **Done:** 1 and 2; in the drag on A and L, in balanced order A B B A against master (the K1657 harness
   read +3.6 % for its second slot, master against master: run a master-master control too): installs a second
   up at least 20 %, substeps a second within 1 % of master, main busy % not above master's by more than 5
   points; D unchanged; `npm test`, `npm run build` green. If a bar is not reachable, report the measured
   split and stop: do not trade it away.
4. If time is left after Done: move chanGaps() into ribbon_renderer.ts as update()'s second half (K1658's
   first leftover). Nothing else.what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. Existing worktree (see above),
branch `k1643-s4`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s4/`. No other agent runs now; gf_look.ts changed on master (K1657, 22f7aff0a): first `git merge origin/master` into the branch (plain merge is fine here: neither side holds the old history) and re-run stage 4's exactness checks. Keep your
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


