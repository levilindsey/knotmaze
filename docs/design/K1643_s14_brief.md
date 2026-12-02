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



## Handoff

2026-12-01, claude agent (stopped 16:45, inside the 2 h cap). Branch `k1643-s14`, worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s14`; the src change is b6b5f7aab (on base
978dad133), the commits after it are probe tools and notes only. Evidence: `.claude/probes/K1643s14/notes.md`.

Cause: `sampleOpenSpline` evaluated each centripetal Catmull-Rom point through `evalSegment`, which recomputed the
segment's three chord lengths (`Math.hypot`), three knots (`sqrt`) and their differences for every one of the 12
fine points, and allocated fresh fine/cumulative arrays each call; under rp=gf with flow this ran every frame on
every chain (~6.2 ms of flowRender's ~8.6 ms per frame on D at rest).

Change (src/geometry/spline_generator.ts only): `fillSegment` computes the chords, knots and knot differences once
per segment and fills its 12 points with the same operations in the same order (divisions stay divisions,
`Math.hypot` kept so every engine keeps its old bits); the fine and cumulative buffers are reused scratch; ring
wraps compare instead of `%`. `sampleClosedSpline` and `sampleOpenSpline` call it; `evalSegment` is gone.

Done check:
- flowRender ms/frame, D at rest with flow, CPU-profiled nomin builds, A B B A under the perf lock: 8.53 / 4.06 /
  3.84 / 8.62 -> base 8.57 (spread 1 %), branch 3.95 (spread 6 %): -54 %. HOLDS (-30 % asked). Unprofiled min
  builds: rafMs 19.9 -> 15.0 (-24 %), fps 44 -> 53. The song: flowRender 9.86 -> 6.15 (-38 %).
- The samples: same bits on both builds in the browser (FNV-1a over every chain's positions, tangents, totalLength
  and controlArcLengths) on D, A, L under gf and D without it, and on every L load since; Node test
  `test/geometry/spline_exact.test.ts` against the frozen copy `test/geometry/fixtures/spline_pre_s14.ts`.
- 0 px: D and A 0 px at c1, c2, c3, steady. Today's renderer (D, no gf): 0 px except c2 at 91 px, and master
  against master shows c2 at 55 px: floor. L: NOT held on every load. Branch loads differ from master by 1 level
  at one crossing near the finish flag (31-63 px, box about 1117-1137 x 784-816) on 3 of 10 loads, 0 px on 7;
  master loads 0 of 11 against a master reference. The samples hash the same on every one of those loads.
- npm test (258 files, 3275 tests) and npm run build green at b6b5f7aab; src unchanged since.

Open: L's intermittent 1-level difference. Observed: only on branch loads, same samples, branch frames faster
(about 548 held frames before the release against master's 509). Inferred, untested: a frame-timing or
frame-count dependent path in gf (gf code reads performance.now() in gf_app, gf_look, gf_inherit, gf_pass) lands
differently at that crossing's gap when frames are faster; the samples cannot carry it. Next step: on master
alone, slow or speed frames (a busy-wait in rAF, K96's k96_cam.mjs) over 10+ L loads with
`.claude/probes/K1643s14/lrep.ps1 -Alt` (it needs the four servers of `serve.ps1 -Build`); if master varies too,
it is a gf determinism residual, not this change. Stage 13's gap window (182a1a6a4, gf_look.ts) landed after this
base; the files do not overlap, and the combined timing is unmeasured.

Left in flowRender on the branch (D at rest): sampleOpenSpline self ~1.8 ms/frame (the uniform arc-length
resample and the cumulative arc), updateGaps ~0.7 (~2.7 under the song's plucks), fillSegment ~0.37.

Cleaned up: my four preview servers and Chromes stopped, the base worktree removed (junction deleted first). Left on
disk: the builds in `$env:TEMP\k1643s14p` and the throwaway Chrome profiles `$env:TEMP\k1643s14-exact-prof` and
the s14warm profile (`.claude/probes/K1643s12/prof/s14warm` in this worktree, ignored) (all mine, safe to delete; no junctions in the build root).