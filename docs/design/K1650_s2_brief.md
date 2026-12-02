# K1650 stage 2: the win confetti's first frame, and main's heap over ten minutes

Performance, exact looks. `src/render/confetti.ts`, `src/render/confetti_model.ts` and their caller only for
part 1; part 2 is measurement only. Read first: lever 10 and the memory note in
`docs/design/K1643_perf_plan.md`, `.claude/probes/K1650/notes.md`, and `.claude/probes/K1643/k1643.mjs`.

## Known (observed, from K1643's plan)

- The finish confetti's first frame costs about 50 ms on the desktop (one long frame at the win).
- Main's heap grew 3.0-5.5 MB over 2-minute samples; nobody has run a longer series, so whether it is a
  leak or garbage awaiting collection is not known.

## This stage

1. **Confetti.** Measure first (a CPU profile of the win frame on link D and on today's daily design, under
   the lock, five wins each): what the 50 ms is (texture creation, ParticleContainer setup, the model's
   first fill, shader compile). Then remove it without changing a pixel of the confetti or its timing:
   build what can be built ahead (at idle after the maze is ready, or at load) so the win frame only starts
   it. Reduced motion still shows none; `test/render/confetti_model.test.ts` stays green untouched.
   Bar: the win's longest frame at most 20 ms on both links (or the measured floor, with what it is), the
   confetti's first drawn frame pixel-identical to master's at a pinned seed and clock, no added cost to
   load-to-first-frame beyond 2 ms (measure it).
2. **Heap.** One 10-minute series each on A at rest asleep, A with flow at rest (awake), and D in a scripted
   slow drag loop: main's and each worker's JS heap every 30 s after a forced GC
   (`HeapProfiler.collectGarbage`), plus GPU texture and buffer counts if the renderer exposes them. Report
   the slope with and without GC. If a slope remains after GC: two heap snapshots a few minutes apart and
   the retained types that grew; name the owner. Do not fix a leak here: report it.
3. **Done:** part 1 land-ready (`npm test`, `npm run build` green) with its before and after table; part
   2's three series as a table and a verdict (leak, or no leak).
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1650-s2` (`git worktree add -b k1650-s2 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1650s2/`. One other agent runs now on other files: share the perf lock, and expect its timings to hold it for minutes. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1650s2/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.



## Handoff (2026-12-01 11:08, claude agent; Done holds, stopped at 1 h 12 min)

Part 1 is ready to land (`src/render/confetti.ts`, `src/main.ts` in 0e5474b83; `npm test` 256 files / 3261 tests
and `npm run build` green on it); part 2 found no leak. Evidence and tools: `.claude/probes/K1650s2/notes.md`.

- CAUSE: the win frame paid the confetti's first use: pixi building four ParticleContainers' buffers, VAOs and
  generated update code, the paper texture's first upload, and cold JIT of burst/sync (confetti 7.5-9.9 ms of the
  frame in profiles). Most of the frame is not confetti: the mode badge's `fit()` forced layout (26-30 ms, first
  text shaping), D's gf field (14-16 ms) and the renderer update (7-12 ms).
- CHANGE: `ConfettiLayer.warm()` runs at idle once the load leaves "loading" (main.ts `warmConfetti` via
  `warmup.afterWave1` + requestIdleCallback): a burst on a private LCG (Math.random untouched), every slot reset
  invisible, all four containers rendered until pixi has built them (geometry and buffers pinned against pixi's
  GC), then emptied. `burst()` ends a warm in progress; confetti off or reduced motion warms nothing. Functions:
  confetti.ts `ConfettiLayer.warm`, `warmEnd`, `active`, `burst`, `clear`, `tick`, the layers' `warmAttach` /
  `warmRest`, helpers `resetSlot`, `warmAttach`, `warmBuilt`, `warmRest`, `warmRand`; main.ts `idleThen`,
  `warmConfetti`.
- PIXELS: master vs branch 0 px at the burst's frames 1, 30 and 90 (footprints 1534, 66671, 134784 px), master vs
  master and branch vs branch 0 px.
- WIN FRAME (five wins each, median/max): D 65.4/86.6 -> 57.6/77.1 ms, T 53.6/69.7 -> 50.4/61.3; confetti inside
  it 9.9 -> 2.3 ms (D), 7.5 -> 2.6 (T); no createVertexArray, 12 fewer bufferData, 1 fewer texImage2D; still so
  after a 120 s settle. The 20 ms bar is NOT met: the floor is the badge's forced layout plus, on D, gf and the
  renderer, and D's ordinary frames are already ~24 ms (T ~17.5). Load first draw: D 379 -> 368, T 360.0 -> 359.9
  ms (the warm cannot run before the first draw).
- HEAP: post-GC main slopes 0.08-0.32 MB/min, workers flat, GPU textures constant, no context loss; the growth is
  unbounded per-pass telemetry arrays (gf_app.ts:1289/1291 `cpuPassMs`, `px`, `showAt`; gf_pass.ts:980-981
  `gpuMs`, `emptyMs`) plus the probe's own recorder.
- NEXT: land 0e5474b83's src change (cherry-pick onto master if it moved); file the ledger items in the report
  (badge forced layout, D's gf/spline on the win frame, telemetry arrays, the 513 s renderbuffer step, the cold
  first burst when confetti is turned on after load).
