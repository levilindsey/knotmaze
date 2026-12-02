# K1643 s12 notes (re-measure the table, attribute, rank)

Brief: docs/design/K1643_s12_brief.md. Branch k1643-s12 from origin/master b711eef19; worktree
.claude/worktrees/k1643-s12 (node_modules = junction to the main checkout's: `.Delete()` it before any removal).

## Tools (this folder)
- serve.ps1 [-Build] | -Stop: builds the worktree (min -> %TEMP%\k1643s12p\min on 5850, --minify false -> nomin on 5851).
- run.ps1: s1's batch runner on k1643s12.mjs (= ../K1643/k1643.mjs + PROF=1 also profiles the game phase).
- chain.ps1: build, then holds h1 (warm prof\warm), h2 (t12a table), h3 (t12g song + gameplay), h4 (t12p profiles +
  K1650s3/win.mjs wins on D), each its own perf_lock.ps1 hold. Outputs out\<hold>\ (never committed).
- Analysis: ../K1643/table.mjs, gametable.mjs, subtree.cjs, callers.cjs, topself.cjs, byfile.cjs.

## Stands (named changes from 11-30)
- Table: b1b's stands with SETTLE_S=60 as a cap (the settle ends at the first sleep; A sleeps since K1638/K1639).
- B = `b.FMKB4DIQ&am=instant&rp=gf&gfh=1&snd=none` (K1369's link with am=instant), new on desktop.
- Song and gameplay: b4's stands verbatim. Profiles add pgD played to the win (GAME_MOVES=200).

- sum12.mjs <dir>...: the table's columns per run and the mean per link; prof12.cjs <dir> <run> [phase]: top self
  functions per profiled target as ms a frame with their caller chain; incl12.cjs <cpuprofile> <frames> <fn,...>.

## Established
- Build stamp ea833326b+ (the "+" = probe files untracked at build time; `git diff b711eef19 -- src` empty).
- Warming (14:37-14:46, quiet desktop, not a timing): ten cold pages at once in one Chrome compiled nothing in
  300 s (every page still "compiling"); D alone switched in at 81.8 s; then the other nine links (both origins)
  switched in at 3.5-25.6 s from the profile's cache. Inferred: the GPU process compiles one program at a time, so
  parallel cold pages queue behind each other; the cache is shared across origins. chain.ps1's h1 now warms D alone
  first.
- h2 (14:46-14:51, out\h2, 8 runs, 0 failed) and h3 (14:52-15:00, out\h3, 5 runs, 0 failed): quiet desktop (CPU 2-3 %
  before), NOT under load; 11-30's b1b and b4 WERE (13-14 of 24 cores). `node sum12.mjs out\h2` / `out\h3` and the same
  on `..\..\..\..\k1643-s1\.claude\probes\K1643\out\b1b` / `b4` give both columns.
- Src since 11-30's table (b711eef19 vs the s1 build): 12e5f6702 (gf idle until it has a program), 70deaa622 + 0fc842ce0
  (collision pass, stages 8-9), 59f844199 (the snapshot channel, default), 9f807fdfb + 378ada5a5 (K1650 win frame),
  dafe3437e (K1673 link).
- A drag's gf worker build 40.4 ms (11-30: 26.9): the channel's builds run in the gf worker alone, without the 8 slice
  workers (s4 notes "BLOCKER 2"; s4's wprof: channel gfBuild 43.1 ms a build on A). chan stats: chanGatherMs on all
  246 installs of tA1's drag (open throughout), state at the window's end "closed (pluck, flow or bend)" (the release).
- Main heap growth in gameplay (gametable mem, after GC): gD +4.4 MB with 529 installs, gL +3.3 MB with 0 installs, gA
  +1.3 MB with 52: the growth does not follow installs, so K1676's per-rebuild arrays are not most of it (inferred).
- GPU pass ms on asleep A: tA rest 18.1 at 29 passes/s, gA finish 6.9 at 56 passes/s, 11-30 kA 6.7 at 29.5 (under
  load). Inferred, not tested: the GPU clocks down at a low duty on a quiet desktop (11-30's load kept it up). fps at
  the ceiling either way.
- h4 (15:00-15:05, out\h4, quiet): profiles pS (song rest), pD (rest + drag), pgD (gameplay to the win, 638 frames),
  pA (drag), pgA; winD1/winD2 (min) + winDp (nomin, profiled). `node prof12.cjs out\h4 <run> <phase> 14` and
  `node incl12.cjs <profile> <frames> gwSnap,flowRender,sampleOpenSpline,...` (outputs out\*.txt).
  - The three worst rows (song D 37.9, gameplay D 32.7, rest D 44.3 fps) are all D with the flow on: per frame one
    gf build, main's gap window per install (gwSnap 9.3-10.4 ms/f: dAt 4.1-4.4 self, values 3.1-3.9 self, gapPointAt
    1.2) and flowRender's lean update (8.3-10.8 ms/f: sampleOpenSpline 6.1-7.1 incl, evalSegment 2.5-2.8). The gf
    worker is 73-77 % busy at 22-24 ms/f.
  - pA drag (channel open): main 9.6 ms/f, gwSnap 5.6 of it; gf worker 15.3 ms/f with the slices 0.8 % busy; the
    physics worker 98 %, applySegmentCollision 13.2 ms/f (73 %), applyRepulsion 2.0 (11 %).
  - D's win: frame callback 30.1 / 29.7 ms (min), next frames 22-23 ms (D's flow frame), so the win adds ~7 ms once;
    GPU at the win 0.9 / 0.4 ms (11-30: 50 ms). winDp's 41.2 ms frame (nomin): install 12.2 + rebuild 4.0 (the
    ordinary flow install), flowRender 10.0, showFabricWin 4.5 (throwConfetti 2.25, fitModeBadge layout 1.1).
  - K1653's site test 0.90 ms/f (2.9 % of main) on the song rest.
- Levers done since 11-30 (src): 6 (12e5f6702), 10 (9f807fdfb, 378ada5a5), 11 (b1d989e88; its test holds: song rAF
  p50 24.9 vs snd=none 22.1).
- h5 (15:07, out\h5, quiet; t12c.txt): A's drag on stage 9's stand (PHASES=load,drag: the drag right after the load,
  awake, no settle or rest) twice: 86.7 / 87.2 substeps/s (stage 9: 84.9 / 86.2), work 28.4, gw 13.3, installs 23.3,
  main 54.8 %. The table's stand (settle to sleep, 10 s rest, then the drag) reads 68.8 / 70.3, work 40.4, gw 20.8,
  installs 16.8. So the gap to stage 9 is the stand (observed). Why the settled knot costs more a substep and a
  build is inferred, not tested (a settled knot is tighter: more contacts and crossings near each other).
