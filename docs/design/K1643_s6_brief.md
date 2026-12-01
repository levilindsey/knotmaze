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

## Handoff

### Stage 6 (2026-12-01, 02:02-03:15): Done does NOT hold; stopped per the bar rule

Branch `k1643-s4` (worktree `.claude/worktrees/k1643-s4`), origin/master merged at c1acaac75; code in 68bc85cab and
805c724d4; notes, tools and the full numbers in `.claude/probes/K1643s4/notes.md` (Stage 6 at the end). Not landed.

- **Change (design S).** `gf_worker.ts`: `chanGw()` (new) bakes the channel's gap windows after T
  (`writeGeomTable` per chain, `gfJointArcs`, `GfGapTable.values`, `gfInheritGw` reusing T's inherit rows);
  `reply()` calls it before `postMessage` and transfers V. `gf_app.ts`: `gwTake()` (new) installs the worker's V
  when the look numbers (fillHalf, margin, fade, jointClear) match and `gwTab.wins === null`, else `gwSnap()`
  (main's bake, unchanged; also the path for `phw=0`, a worker that cannot start and the posted path).
  `gf_look.ts`: `gfGapCrossingsHash` (probe only). Opts: `__knotGfOpts.chanGw=false` = stage 5,
  `chanGwVerify=true` bakes on main too and counts differing floats.
- **Tasks 1-2 hold.** gw_verify: 0 floats wherever main's crossings equal the bake's (rest, live, frozen mid-drag,
  A and L, dev and minified); a live diff is snapshot skew (main's mirror a snapshot ahead), tested by the
  crossings hash. chan_exact exact (A_4, L, intro), uw_stale 0 of 56, cap_s4 channel vs main 0 px (A_4, L),
  vitest gf_gap_digest 9/9, npm test green at c3152fba0 (256 files, 3261 tests passed, 8 skipped), npm run build green (gf_worker 282.76 kB).
- **Task 3 fails two bars** (t6.txt, A B B A plus master-master controls, slot bias within about 2%):
  installs a second L 13.75 vs master 18.05 (-24%), A 10.05 vs 15.35 (-35%), bar +20%; substeps L -4.2%, A -13%,
  bar 1%. Main busy passes by far (L 21.4 vs 50.0, A 20.7 vs 59.6); D unchanged.
- **Split, measured.** Same build with `chanGw=false` (stage 5): A 23.2 installs/s, substeps 59.6 (master's),
  busy 70.4 (the stage 5 failure); L 26.1, 118.4, 53.6. The worker's bake costs 35.4 ms on A and 18.7 on L,
  against main's 20.8 and 11.2; it sits on the gf worker's serial path, where main's bake overlapped the next
  build (main acks before install). chanPool (T on the slices) leaves A at 12.8 / 52.0. Worker CPU profiles
  (wprof.mjs, unminified): chanGw 29.4 ms a build on A (values 26.3, dAt 12.6 of it), GC 2.0-2.4% of the gf
  worker, the physics worker 100% busy (applySegmentCollision 83%) in both.
- **Arithmetic (inferred from measured cycles):** a serial bake cannot pass even at main's cost: A
  43 + 20.8 ms = 15.6/s (bar 18.4), L 38 + 11.2 = 20.3/s (bar 21.7).
- **Not isolated:** why substeps fall with the bake in a worker (GC ruled out; inferred: CPU contention with the
  physics worker), why the bake is 1.7x slower in the worker than on main, and why the stats' tablesMs rises
  15 ms with chanGw on while the profile shows buildTables +1.4 ms.
- **Next (a new design, not a tune):** bake the windows in PARALLEL with the next T build and keep the CPU off
  the physics worker's core: a dedicated gw worker fed T's inherit rows and the samples (or slices of `values`
  by chain over the pool, design P), with the ack and depth letting it overlap; measure substeps first, since
  chanPool already showed a worker-side bake costs substeps. Before landing any worker bake: split gf_look's
  pure parts so the worker bundle does not pull pixi (131 KB to 283 KB now).
- Task 4 not done (Done does not hold).
