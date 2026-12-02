# K1643 stage 12: the table again on today's master, and what is worth doing next

Measurement and analysis only: **no src/ change lands from this stage.** The plan
(`docs/design/K1643_perf_plan.md`) was measured on 2026-11-30 before eleven stages of fixes. Read it first
(method, the one-page table, the ranked levers, "Checked and ruled out"), then `.claude/probes/K1643/` (k1643.mjs
and its notes are yours to reuse).

## Landed since the plan (all on master, 40835e878)

Gap window cheaper (cff03d480, b883b505f); the snapshot channel as gf's default path (59f844199); the collision
pass and repulsion (393598ea9, 70deaa622, 0fc842ce0: A's drag 58.6 -> about 85 substeps a second); a live pluck
keeps the lean update (b1d989e88); the wait before gf's first program (12e5f6702); the cold compile's first
cut (dafe3437e: in-app cold switch 114-171 s -> 81-98 s); the win frame (9f807fdfb, 378ada5a5: callback D 56.5
-> 31.4 ms, T 48.0 -> 23.3 ms). Measured and dropped: a WASM collision pass, skin pair lists, the worker bake,
five more shader loop cuts. Waiting on Levi (looks, do not attack): lever 4 (flow at rest under gf) and
lever 5 (pulses redraw whole passes while asleep).

## This stage

1. Re-run the plan's one-page table on master, same links (A, L, D, b.FMKB4DIQ and the daily's design with
   the song), same rows (asleep, flow at rest, mid-drag, the song at rest, a move, warm load), under the perf
   lock, A B A B where the plan did: fps, main busy %, main's rAF ms, gf worker build ms, pass ms (GPU),
   substeps a second, installs a second. Put the 11-30 number beside each.
2. For the three worst rows now, attribute the frame (CPU profile on the nomin build as the plan's batch 6
   did; the gf worker too): the top functions with ms a frame, and what calls them.
3. Rank what is left as the plan ranked levers: measured slice, lever, numeric test, size (S/M/L), whether
   it is exact or changes a look (a look goes to Levi: say what he would see). Include the known small
   ones with your measured slice for each so they can be ordered or dropped: K1653 (the song note's site
   test), K1669 (collision leftovers), K1676 (per-rebuild stats arrays), D's win callback (gf field 14-16
   ms), today's spline sampling on main (plan lever 9).
4. **Done:** a new section `## Re-measure, 2026-12-01` appended to `docs/design/K1643_perf_plan.md` on your
   branch (the table, the attributions, the ranked list, at most two pages), tools in
   `.claude/probes/K1643s12/`. No fix. If a row got WORSE than 11-30 beyond the load's spread, say so first.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s12` (`git worktree add -b k1643-s12 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s12/`. No other agent runs now. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s12/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

## Handoff

2026-12-01 15:13. Done holds: the plan's `## Re-measure, 2026-12-01` (dd7757c05) has the table, the three worst
rows' attributions and the ranked list. The tools and `notes.md` are in `.claude/probes/K1643s12/`; the outputs are in
`out/h1`-`out/h5` (untracked). No src change.
- No row is worse than 11-30 in fps, frame time or main busy. A's drag gf build reads 40.4 ms against 26.9 because
  the channel builds without slices (observed).
- The three worst rows are all D with the flow on. The ranked list: flow at rest (a look, waiting on Levi), the gap
  window (exact), spline sampling on main, the narrow-phase on a settled A, the channel's builds without slices.
  Then K1653, D's win and K1676, all low.
- Open: on one build, A's drag is 69.5 substeps a second from a settled knot and 87.0 right after the load (h5). Why
  is inferred, not tested.
- The servers on 5850-5851 are stopped. No Chrome or node of this stage runs. The perf lock is released.
- Next: the top exact lever (the gap window, plan lever 1) as its own stage, or Levi's pick on flow at rest.


