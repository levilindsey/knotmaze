# K1648 stage 1: a live pluck keeps the renderer's lean update under rp=gf

Performance, with an exact bar. No look changes: 0 px.

## Known (`docs/design/K1643_perf_plan.md`, lever 11, measured in batches 4 and 6; tools `.claude/probes/K1643/`)

- The daily's design at rest with the song on (the default sound mode; every visitor's rest) runs 19.2 fps
  against 29-33 with `snd=none`. Main spends 47.6 ms a frame in its rAF against 28.7.
- The extra 18 ms are today's ribbon renderer's full update, called from `flowRender` -> `update`:
  `extrudeRibbon` (2.9 ms), the full crossing-gap solve `computeGapSlot` with `sampleAt`, `polyDist`,
  `gapChunkBounds`, `marchUnder` (about 8.5 ms), more spline sampling. The pluck overlay itself is 0.5 ms.
- Read in the code, not yet tested by a switch: under rp=gf the renderer's update runs lean (K1369 s3), and a
  live pluck turns lean off (`src/render/ribbon_renderer.ts` near line 1866).
- K1538 (fa145296c, tonight) changed `pluck_overlay.ts` (`uPluckGf`, `gfLook`) and `gf_app.ts` attach/detach:
  start from today's master. K1647 (the plucked thread is not hidden under gf) is a separate, open look
  question: do not change what is drawn.

## This stage

1. Confirm the cause by a switch: force lean on during a pluck in a probe build and measure the `sD` row
   (k1643.mjs; A B A B under the perf lock, floor first).
2. Read what a pluck's look reads from the renderer under gf (gf_app.ts, the pluck overlay's footprint,
   collapse and windows). Keep the update lean during a pluck and compute only what that reads.
3. **Done:** a same-state pluck A/B at pinned clocks (K1538's recipe: `.claude/probes/K1538/pluckshot.mjs`,
   `&phw=0`, two threads of link A and one of A_4, two phases, plus rest and after the pluck ends): 0 px
   against master under rp=gf, floor first (master against master 0 px); today's renderer (no rp=gf) 0 px
   against master on the same shots; rest fps with the song on (`sD`) up and main's rAF ms down, A B A B, with
   the numbers; `npm test`, `npm run build` green. If a 0 px lean pluck is not reachable in one stage, report
   the cause and the smallest part of the full update a pluck needs.

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1648-s1`,
branch `k1648-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1648/`. Another agent (K1635,
the soft fade) edits `src/render/gpu_field/gf_look.ts`: stay out of that file, keep your diff narrow and say
which functions you changed. Read code through the shell in line ranges; the Read tool only just before an
Edit, and for images. Real-time Chrome only (never `--virtual-time-budget`); every timing under the perf lock
(`scripts/perf_lock.ps1`; never delete another owner's; a Muse run and K1635 also take it, so do pixel work
first and timings in few, short batches); ports 5830 to 5834; refuse a busy port and check the listener is
your build; throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers
and Chromes before you stop. **Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that
holds a `node_modules` junction: stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at
every milestone, the first within 30 minutes, and after any compaction (`git add -f` for probe tools, never
their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on
sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. Order of value: the switch test, the 0 px lean pluck, the numbers. On stopping: commit
WIP, append `## Handoff (stage 1)` here, commit, and report as under Done report.

## Handoff (stage 1)

Done holds; ready to land (branch `k1648-s1`, agent worktree `.claude/worktrees/k1648-s1`).

- Cause (switch test): before K1648 any live pluck turned the whole update full, and the song keeps a pluck
  live almost always, so main paid the full gap solve and extrude every frame. A probe build that kept lean
  during a pluck (`__knotGfOpts.pluckLean`) took sD rest from 23.3-23.6 to 27.0-27.4 fps (rAF 40.1-40.7 to
  34.1-34.7 ms), but left the pluck reading stale footprints and gap ids.
- Change: `RibbonRenderer.update` keeps `leanNow = this.lean` and lists the live plucks' chains in `leanFull`
  (`PluckOverlay.activeChains`); the `RibbonRenderer.computeGapSlot` facade solves in full every slot whose
  over or under pass is on a plucked chain (after `leanFlushChain` of its under chain) and keeps the rest lean.
  `gf_app.ts`'s lean comment says so; `test/render/lean_mode.test.ts` has two new cases. gf_look.ts untouched.
- Pixels (`.claude/probes/K1648/pluckshot.mjs`, K1538's recipe, `&phw=0`, link A c0k10 + c3k6, A_4 c1k8,
  phases 0.08 and 0.35, rest, end, over-layer shots, plus shots after a flow move with the flow on): every pair
  0 px: master/master, fix/master under rp=gf, fix/master on today's renderer. The move changes 447,762 px.
- Data (the pixels cannot see a stale footprint; `DATACHECK`, `dc*.txt`): after a lean update the pluck's reads
  (nodes, gap ids, windows) differ from a full solve's in the switch build (A chain 3: 29 of 37 nodes; A_4
  chain 1: 16 of 19; ids and windows too) and are equal in the fix.
- Timing (`ab.txt`, sD `196lh5l&rp=gf&gfh=1`, rest, warm profile, under the perf lock): floor 23.9/24.1 fps;
  master 23.8/24.2/23.8 fps, rAF 39.7/39.2/39.7 ms; fix 27.3/28.1/28.1 fps, rAF 34.4/33.3/33.2 ms (+15%,
  -5.8 ms). Without rp=gf: 55.9 against 56.0 fps.
- Tests: `npm test` 3252 passed / 8 skipped; `npm run build` green.
- Left: auto_audio's `siteResolver` -> `pluckSiteTester` -> `leanFresh` still runs one full update per song
  note while the last update was lean (every chain's footprints, for a site test on one chain); narrowing it to
  the tested chain's slots is the next lever. One data-check rerun of the fix on link A hung after "gf up"
  twice (killed); its equal result is from the earlier run of the same sequence.