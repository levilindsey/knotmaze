# K1680 stage 1: the snapshot channel's builds get slices back

Performance, exact (0 px, the same build output). Files: gf's worker and its slice pool under
`src/render/gpu_field/` (the channel path, `chanPool`). Stay out of `src/render/gpu_field/gf_look.ts`'s
`gapWindow` and `src/geometry/`. Read first: `docs/design/K1643_perf_plan.md` section "Re-measure,
2026-12-01" (item 5), then the handoffs of K1643 stages 4, 5, 6 and 7 (`docs/design/K1643_s4_brief.md` to
`_s7_brief.md`): what the channel is, why its builds run in the gf worker alone, and what stage 5's
`chanPool` and stage 6's worker bake cost.

## Known (observed, stage 12 unless marked)

- With the channel (default since 59f844199) A's drag build p50 is 40.4 ms against 26.9 with slices; the 8
  slice workers sit 0.8 % busy; L's drag 34.2 against 30.5. Installs a second still rose (16.8 vs 15.1).
- Stage 5: all 8 slices beside main's install made main's gap window about 45 % slower (they compete with
  main for cores). Since then the gap window is 21 % cheaper on A's drag (182a1a6a4) and the physics worker
  is 98 % busy in A's drag: cores are contended, so count them.
- A-drag numbers name their stand: settled knot then drag (the table's), not right after the load.

## This stage

1. Measure A's and L's drag with the channel's build split over 0, 2, 3, 4 and 8 slices (A B B A under the
   lock, the settled stand): build p50, installs a second, main's gap window p50, substeps a second, fps,
   main busy. Where is the build's time (profile the gf worker), and does it split evenly?
2. Pick by installs a second and substeps a second together (a faster build that slows the physics or
   main's window is no gain). Make it the default if one setting wins on A and L and does not lose on D.
3. **Done:** installs a second on A's drag up at least 10 % with substeps a second and main's gap window
   within noise, the same build output (bit-identical tables on a capture, 0 px on A, L and D with
   `.claude/probes/K1650/exact.mjs`; L may show the known 1-level crossing of K1682: report it apart),
   `npm test` and `npm run build` green: land-ready. No setting wins: say so with the table, land nothing.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1680-s1` (`git worktree add -b k1680-s1 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1680/`. One other agent runs on other files: share the perf lock. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5853 to 5856; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1680/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.



## Handoff (2026-12-02, stage done)

Verdict: land-ready, with A's gain AT the bar rather than past it (+10.0 % over 4+4 runs; +10.4 % in the sweep,
+9.9 % in the master-vs-branch batch). Change: `gf_worker.ts` `Req`/`ChanOpen`/`Chan` `pool` take `boolean | number`
and `run()` caps the slices (`n = min(ready, POOL_MAX, cap)`); `gf_app.ts` `CHAN_SLICES = 4` feeds `chanOpen`'s
`pool` (`GfOpts.chanPool` overrides); `gf_build.test.ts` checks pooled = cold at 4 and 8 slices too. Branch
`k1680-s1`; evidence and tables in `.claude/probes/K1680/notes.md` (out/ untracked).

Numbers (observed, table stand, desktop 12 cores / 24 logical, master 2bc4dc994 vs branch, A B B A under the lock):
| stand | build p50 ms | installs/s | gw p50 ms | substeps/s | fps | main busy % |
| A master / branch | 40.6 / 35.5 | 17.2 / 18.9 | 18.1 / 18.1 | 69.3 / 69.0 | 54.9 / 54.8 | 52.0 / 56.9 |
| L master / branch | 34.7 / 29.1 | 18.5 / 22.5 | 11.1 / 11.0 | 118 / 118 | 55.0 / 55.0 | 46.8 / 56.0 |
Sweep over 0, 2, 3, 4, 8 slices (same build, `chanPool`): A installs 17.3, 18.3, 18.9, 19.1, 19.4 with gw 17.4, 17.1,
17.3, 17.6, 18.1 (8 moves gw +0.7 ms); L 18.6, 20.6, 22.5, 22.7, 21.8 (gw 11.1 .. 11.4 at 8). D never opens the
channel (flow): 0 vs 4 level (installs 20.0 / 19.7, gw 8.4 / 8.3). Main's busy per install is level (A 3.02 ->
3.01, L 2.53 -> 2.49 % per install/s): it rises with installs, not per install.

Profile (A's drag, pA0 vs pA4): the gf worker 81 % -> 63 % busy; slices 1-4 at 14.5-16.2 % each (split within
12 %); 5-8 idle. Still serial in the gf worker: `gfKeysFor` -> `gfInheritRows` -> `nearO`/`scan`/`seg` (~30 % of
its busy, ~9 ms a build), `assembleGfTables`' `pinReach`, the coordinator's raw vertices, the channel's sampling.
That serial part is why A's channel build stays ~35 ms against stage 12's 26.9 posted.

Exact: 0 px on D, A, L (K1650 exact.mjs; phw=0, and A, L with phw on), tables bit-identical channel (pool 4) vs
posted (pool 8) on A and L at rest, mid-drag and at the freeze. K1682's 1-level crossing on L is not a difference
(0 px against master). `npm test` and `npm run build` green.

Left: (1) the Pixel is not measured: hc 8 gives POOL_MAX 5, so the phone's channel gets 4 slices beside the
physics worker, which K1369 s3 saw lose sim/wall to a busy gf worker; (2) `gfInheritRows`' nearO scan is the
next serial lever on the channel build (not split by the pool).
