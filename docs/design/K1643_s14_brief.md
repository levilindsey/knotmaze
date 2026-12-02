# K1643 stage 14: today's spline sampling on main during flow, bit-identical

Performance, exact (byte-identical samples, 0 px). Files: `src/geometry/spline_generator.ts` and the
callers in today's renderer (`src/render/ribbon_renderer.ts` and `src/render/ribbon/`: `flowRender`'s
update, `sampleOpenSpline`, `evalSegment`, `updateGaps`). Stay out of `src/render/gpu_field/` (another
agent). Read first: `docs/design/K1643_perf_plan.md` section "Re-measure, 2026-12-01" (item 3) and the
plan's lever 9, and the 2026-10-10 audit's micro levers in CLAUDE.md (hypot -> sqrt is NOT bit-identical
unless you prove it: `test/core/deterministic_math.test.ts` and K108 say why).

## Known (observed, stage 12, 0a030a6bc)

- On D's flow rows (rp=gf, gfh=1; 32.7-44.3 fps, main 96-99 % busy) `flowRender` is 8.3-10.8 ms a frame:
  `sampleOpenSpline` 6.1-7.1 with callees, `evalSegment` 2.5, `updateGaps` 3.0 on the song row.
- Under rp=gf the renderer's update is lean (K1369 s3; a live pluck keeps it lean since b1d989e88), yet the
  flow keeps the snapshot channel shut on D, so main still samples every chain every frame.

## This stage

1. Profile D at rest with flow and the song at rest (nomin build): what under rp=gf still READS the
   samples main computes each flow frame (list each reader), and how much of the sampling is repeated work
   (same control points, same parameters, per-sample allocations, arc-length tables rebuilt).
2. Exact levers: skip sampling nothing reads under gf's lean path; reuse what did not change; cheaper
   evaluation with the SAME bits (same operation order; a test that compares old and new sample arrays bit
   for bit on real scenes). Today's renderer without rp=gf must stay byte-identical too (the goldens).
3. **Done:** `flowRender`'s ms a frame down at least 30 % on D at rest with flow (A B B A under the lock),
   0 px on A, L and D under rp=gf (`.claude/probes/K1650/exact.mjs`) and today's renderer's pixels unchanged
   on one link, `npm test` and `npm run build` green: land-ready. Less but exact and faster: land-ready
   all the same; report what reads what and what is left.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s14` (`git worktree add -b k1643-s14 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s14/`. One other agent runs on other files: share the perf lock. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5853 to 5856; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s14/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


