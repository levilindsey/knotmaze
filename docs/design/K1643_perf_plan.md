# K1643: where rp=gf's time goes, and the plan of approach

Stage 1 of K1643 (brief: `docs/design/K1643_s1_brief.md`). Analysis only: no `src/` change lands from it.
Levi, 2026-11-30: "proceed to identifying and trying to improve perf. Do take the time for a proper analysis
and plan of approach."

Status: stage 1 done (2026-11-30, batches 1-6, 01:00-02:57). The plan's next step is stage 2's brief (below,
"The first three stages"). Two picks wait on Levi (flow at rest, the pulses while asleep).

## Method

- Build: master 2a0bb5907 (`vite build`, minified) served by `vite preview` on 5810. CPU profiles were taken
  from the minified build too: its self-time names come from the source map when they can be read, else they
  are read against `builds/nomin` (the same commit built with `--minify false`). The memo counters come from
  `builds/inh`: the same commit plus `expose_inherit.patch` (two lines putting gf_inherit's caches on the
  page's and the gf worker's globals). It is a probe build only; the patch was reverted before any commit.
- Desktop only: real-time headed Chrome, hardware GPU (`--use-angle=d3d11`), off-screen window, viewport
  1600x900 CSS px at dsf 1.5 (2400x1350 device px), every run under `scripts/perf_lock.ps1`. Phone numbers
  are quoted from the existing records, never re-measured (the brief).
- Links (each with `&rp=gf&gfh=1&snd=none`; `snd=none` keeps the song's plucks out of the rest numbers, and one
  run with the song on measures what they cost):
  - D, the default daily design: today's daily (#50, 2026-11-30) as an ordinary link, `?196lh5l`. It is the
    same design as the bare URL, with no saved attempt or daily HUD, so a run cannot resume another's attempt.
  - A, A_4: `?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1` (cap16.ps1).
  - L, Levi's `?3.FCBQ1H6L4-6NPbeg8HHN09w`.
- The probe: `.claude/probes/K1643/k1643.mjs` (one Chrome per run), batches `run.ps1` with `b*.txt`.
  Everything is recorded in the page and read once at the end of a window (K174: polling over CDP raises
  p95):
  - every rAF callback's main-thread ms by frame (requestAnimationFrame wrapped before the app loads);
  - the frame interval from rAF timestamps;
  - GPU time: gf's own timed pass (`__knotGf.gpuMs`), plus a TIME_ELAPSED query from the frame's first draw
    call to the end of the rAF callback for everything else (Pixi, the composite), paused around gf's query;
  - main-thread busy % from CDP `Performance.getMetrics` TaskDuration deltas;
  - the physics worker's step time (`__knotPerf().physMs` deltas) and gf's per-build stats arrays;
  - CPU profiles (CDP Profiler, 250 us) of main and every worker, in runs with `PROF=1` only (timings come
    from runs without it);
  - long tasks (PerformanceObserver) and paint entries; texture and renderbuffer bytes (the WebGL calls
    wrapped); JS heap per target (`Runtime.getHeapUsage` after a GC).
- Floor first: link A twice on one build, back to back, before any A/B; the switch-off experiments then
  alternate with the baseline (A B A B).

## Machine load (every number below carries it)

Tonight the desktop was shared: K1635's three capture Chromes and K1538's one held about 13-14 of the 24
logical cores between their turns at the lock (the lock serialises timings, not their idle Chromes), and one
run of this probe takes about 8 more (GPU process about 5, renderer about 3). Every desktop number here is
"under load": ratios between interleaved arms hold, absolute fps reads low.

## Cold first loads (batch 1, 2026-11-30 01:00-01:30, under load)

| run | renderer | FCP | today's first frame | gf switch-in | long tasks (n, total, longest) | main busy |
|---|---|---|---|---|---|---|
| smoke, A | today's only | 1020 ms | 966 ms | - | 54, 41.8 s, **36.5 s** | 99 % |
| coldA | rp=gf | 1736 ms | 1785 ms | **none by 249 s** | 1608, 232.7 s, 31.9 s | 96 % |
| coldD | rp=gf | 1288 ms | 1270 ms | **none by 246 s** | 3175, 229.5 s, 0.5 s | 96 % |

- Today's renderer on A, cold: one 36.5 s task at 16.8 s (smoke) and one 31.9 s task at 33.9 s (coldA), both
  `RenderTargetSystem.render -> bind -> Wo` (Pixi's program compile): the first draw of a cold Pixi program
  blocks main for half a minute on link A. The page shows nothing new for that long.
- gf's compile worker had not linked one program in four minutes on either cold profile (`compileWorker:
  "compiling"`, compileReady 0). The records: a cold switch-in at 115-178 s on a quiet desktop (K1604 s13:
  178 s), so under tonight's load it is past 4 min.
- Before the switch-in the page runs both renderers: D fell asleep at 25.0 s, yet the loop kept ticking at
  15.6 fps with main 96 % busy for the remaining 220 s (3850 frames, 3176 of them a full ribbon update, at 58 ms
  a frame). The profile of that wait: gf's gap table on main (`GfGapTable.values` and its closest-point
  search, about 28 %), today's ribbon update (sampleAt, splines, fans, fillets, 30 %+), each frame. On A, gf rebuilt
  its tables 96 times in a 10 s window with nothing on screen from them (gf main 44 ms p50 a build).
- The physics worker on A: 960-984 ms busy a second, but only 25-27 substeps a second against 120: the sim runs
  at about 0.2x real time under this load, which is K1639's "A never sleeps" (its records: sim 5.0 s in 59.8 s
  of wall). 82-84 % of the worker's self time is one function, `applySegmentCollision` (forces.ts:219, the
  capsule narrow-phase); `applyRepulsion` is 6.5 %.

## The one-page table

Desktop, under load, warm profile, master 2a0bb5907 minified (`out/b1b`, two A runs averaged; D and L one run
each, their spread in b3). "Installs" are gf builds shown a second: what moves on screen under gf, whatever the
frame rate. "Main per install" is main's ms per installed build, the gap window (`gwMs`) in brackets. The physics
column is the worker's busy ms a second, substeps a second and the sim's speed against real time (120 substeps a
second = 1.0x). GPU is ms a second, gf's timed pass p50 in brackets. "Main split" comes from the CPU profiles
(`out/b2`, nomin build): the gap window's share (`gwSnap` inclusive) and today's spline sampling's
(`sampleOpenSpline` + `evalSegment` self) of main's wall time.

| scenario | link | fps | frame p50 / p95 ms | main busy | main split: gap window, splines | installs /s | main per install (gw) ms | physics ms/s, substeps/s (x real) | GPU ms/s (gf pass) |
|---|---|---|---|---|---|---|---|---|---|
| settle | A | 26.3 | 36.0 / 54.0 | 99.8 % | 62 %, 15 % (rest's profile) | 26.2 | 23.4 (22.0) | 994, 42.6 (0.36x), never asleep | 502 (20.1) |
| settle | D, L | - | - | - | - | - | - | asleep before gf's switch-in (9.2 s, 8.3 s) | - |
| rest | A | 27.4 | 36.0 / 53.5 | 99.7 % | 62 %, 15 % | 27.4 | 23.4 (22.0) | 993, 43.2 (0.36x), never asleep | 555 (20.8) |
| rest | D | 28.9 | 35.9 / 53.6 | 100 % | 51 %, 19 % | 29.0 (flow) | 17.5 (16.0) | 0, asleep | 462 (17.0) |
| rest | L | 55.9 | 18.0 / 18.1 | 9.2 % | 0, 25 % of 8 % | 0 (31.6 passes) | - | 0, asleep | 420 (13.2) |
| drag | A | 54.7 | 18.0 / 18.1 | 59 % | 53 %, 9 % | 15.1 | 21.6 (20.2) | 992, 44.3 (0.37x) | 514 (6.4) |
| drag | D | 53.6 | 18.0 / 18.6 | 60 % | 45 %, 13 % | 16.6 | 15.8 (14.3) | 963, 79.5 (0.66x) | 288 (4.1) |
| drag | L | 51.2 | 18.0 / 35.9 | 57 % | 40 %, 15 % | 14.6 | 18.5 (16.3) | 971, 94.5 (0.79x) | 348 (3.3) |
| rest, **the song on** (b4 sD, b6) | D | 19.2 | 53.7 / 71.8 | 99.7 % | 28 ms gf + 32 ms app a frame (b6; 29 + 14 with `snd=none`) | 19.2 (flow) | gf worker build 32.9 (23.8) | 0, asleep | 172 (4.6) |
| gameplay: 12 moves (b4) | D | 21.4 | 52.5 / 54.7 | 93 % | - | 21.3 (flow; GEOM from the walk) | gw 23.0 | 0, asleep | - |
| gameplay | L | 56 asleep (21-31 on moves 1-3, still settling) | 18.2-18.6 (p95) | 31-34 % | - | 0 | - | 0, asleep | - |
| gameplay | A | 16.1 | 54.1 / 72.5 | 93 % | - | 15.8 | gw 37.1 (load suspected: batch 5's xK2) | awake (2a0bb5907) | - |
| rest on merged master (m38, b4 kA) | A | 55.9 asleep after a 21.8 s settle | 18.0 / 18.1 | 12 % | - | 0 | - | 0, asleep (K1638/K1639) | 322 (6.7) |

Memory (b4, after a forced GC, load -> 2 minutes of scripted drags): main heap 28.9-29.5 -> 32.4-35.0 MB (+3.0-5.5,
one sample each, not a leak verdict); the 11 workers 10-13 MB, flat; GPU textures 94-95 MB, flat; renderbuffers
128 MB at the 2400x1350 canvas. Finish: the confetti's first frame took 50 ms of GPU on D (once).

The display cadence in the probe's off-screen window is 18.0 ms (55.5 fps), the ceiling of every fps here.

| load (warm) | first frame | gf switch-in | long tasks: n, total, longest | (cold, fresh profile) |
|---|---|---|---|---|
| A (am=instant) | 0.70 s | 1.90 s | 14, 1.6 s, 0.28 s | no switch-in by 249 s; today's renderer alone blocks main 31.9-36.5 s in one Pixi compile |
| D (the intro) | 0.44 s | 9.2 s (after the intro) | 51, 3.4 s, 0.29 s | no switch-in by 246 s; 15.6 fps, main 96 % busy throughout |
| L (the intro) | 0.41 s | 8.3 s | 24, 1.8 s, 0.27 s | - |

Workers (profiles): the physics worker 97-100 % busy in every drag and A's rest, `applySegmentCollision` 64-86 % of
it; the gf worker 39-40 % busy in the drags and 68-69 % at rest on A and D (0 on L asleep); the 8 slice workers 5-13 %
each; the compile worker 1-3 %. gf_inherit's memos hit 0 % (below).

Phone (Pixel 11, from the records only; link `b.FMKB4DIQ`, builds of 2026-11-14, before the gap window moved onto
main's install path with K1423 on 2026-11-16):

| scenario | today's look | rp=gf | rp=gf + snapshot channel | record |
|---|---|---|---|---|
| intro (settle) | 17.8-23.7 fps, sim/wall 0.63-0.80 | 12-13 installs/s, sim/wall 0.54-0.72 | 43-47 installs/s at depth 2 | K1369 s1, s4 |
| drag | 16.6-17.6 fps, sim/wall 0.32-0.41 | 9-14 installs/s (frame p50 33.3 ms redraws a stale picture), sim/wall 0.18-0.20 | 22.8-27.9 installs/s, sim/wall 0.51-0.84 | K1369 s1, s4 |
| gf worker build | - | 16-19 ms at 3379 MHz, 23-28 ms when the mid cores sit at 2.0-2.9 GHz | same | K1369 s4 |

Never measured on the phone: a cold or warm first load on today's build, rest asleep, memory, gameplay, and
anything after K1423 (main's gap window per install).

## Switch-off A/B (batch 3, 02:18-02:26, A B A B under the lock)

Same build (2a0bb5907 min), warm profile, 10 s rest then the scripted drag (250 pointer moves, about 17 s), two
runs per arm interleaved (bA oA fA cA bD zD qA, twice). Per arm: the two runs, run 1 / run 2. "Installs" = gf
builds shown a second; today's renderer shows new geometry on every frame it draws, so its fps is its motion rate.

| arm | rest fps | rest main busy | rest builds /s | drag fps | drag installs /s | drag main busy | drag substeps /s | gw p50 ms (rest; drag) |
|---|---|---|---|---|---|---|---|---|
| bA: A, rp=gf | 21.4 / 26.6 | 100 / 100 % | 20.9 / 26.6 | 53.1 / 54.6 | 13.9 / 14.7 | 58.6 / 57.0 % | 42.8 / 44.3 | 25.1, 21.5; 20.7, 19.9 |
| oA: A, today's renderer | 37.1 / 41.8 | 100 / 99.8 % | - | 39.7 / 41.5 (= its motion) | - | 99.8 / 99.8 % | 45.4 / 46.4 | - |
| fA: A, gf frozen (no builds) | 55.9 / 55.9 | 44.1 / 41.5 % | 0 | 55.8 / 55.6 | 0 (frozen picture) | 41.6 / 40.3 % | 45.8 / 46.5 | - |
| cA: A, gf + snapshot channel | 29.7 / 31.5 | 99.5 / 98.7 % | 28.7 / 30.1 | 52.3 / 54.1 | **24.6 / 26.2** | 83.6 / 84.8 % | 42.5 / 43.1 | 25.2, 24.0; 25.4, 24.3 |
| qA: A, quarter view (0.81 Mpx) | 26.2 / 26.5 | 100 / 99.5 % | 26.1 / 26.5 | 54.6 / 54.3 | 14.6 / 14.9 | 57.5 / 57.9 % | 44.2 / 44.1 | 21.9, 21.8; 20.1, 20.1 |
| bD: D (flow 0.3), asleep at rest | 29.7 / 33.4 | 99.8 / 99.9 % | 29.7 / 33.5 | 54.4 / 55.2 | 16.6 / 18.4 | 60.7 / 56.1 % | 83.2 / 86.3 | 15.9, 14.8; 14.5, 13.5 |
| zD: D with fw=0 | **56.0 / 55.8** | **8.5 / 8.9 %** | 0 | 48.9 / 46.6 | 14.6 / 14.3 | 58.1 / 58.4 % | 75.3 / 76.2 | -; 18.8, 21.5 |

GPU (gf's timed pass p50, ms; GPU ms a second): bA rest 6.6 / 20.3 (198 / 519 ms/s), drag 6.4 / 6.4; fA rest 9.6 /
8.4 (696 / 694); cA rest 18.4 / 19.5; qA rest 11.7 / 11.7 (305 / 309), drag 3.0 / 3.0 (310 / 309); bD rest 16.5 /
16.7 (478 / 563); zD rest 18.2 / 14.4 (512 / 472); today's renderer (oA) 16.2-16.8 ms a frame (586-662 ms/s).

Readings:
- **On the desktop gf moves the picture at about a third of today's renderer's rate in the drag**: 14-15 installs a
  second against today's 40-42 frames, on A, at the same physics rate (43-46 substeps a second in both). gf's fps
  (53-55) is redraws of a stale picture. At rest on A (never asleep) gf shows 21-27 new pictures a second against
  today's 37-42.
- **The snapshot channel already buys +75 % in the drag** (14.3 -> 25.4 installs a second on A, the physics rate
  unchanged, `chan` open for the whole drag until the closing pluck: 405 channel builds). Main then sits at 84 %
  busy, and 24-25 ms of gap window per install x 25 installs is 620 ms a second: with the channel on, the gap window
  on main is the next wall. The channel closes for flow > 0, so it cannot help the default design (D) as shipped.
- **Freezing gf's builds frees 56-58 % of main on A** (100 -> 41-44 % at rest and 57-59 -> 40-42 % in the drag:
  builds plus installs). What is left (about 6 ms a frame at 56 fps) is the base loop: the mirror, today's spline
  sampling feeding gf, Pixi's composite.
- **Flow is all of D's rest cost**: with fw=0, D at rest runs 56 fps at 8.5-8.9 % main and 0 builds, against 30-33
  fps, 100 % main and 30-34 builds a second with the default flow. In the drag fw=0 was not faster (14.5 against
  17.5 installs a second, gap window 19-22 against 14-16 ms, both pairs): not explained, and not a flow cost.
- **What keeps gf drawing while asleep is the pulses.** zD at rest drew 310 / 305 passes in 10 s with no build;
  `PAINT_AMBIENT` ("the pulses, the fog's wobble", loop_flags.ts) was set on every one of them and was the only flag
  on 245 / 248. Each such frame is a full gf pass (14-18 ms of GPU p50, 470-510 ms a second).
- **Fill is real but not the desktop's bound**: a quarter of the pixels cut gf's pass 20.3 -> 11.7 ms at rest and
  6.4 -> 3.0 in the drag, and changed neither fps nor installs.
- **gf's pass time is not a cost measure on this desktop (inferred, not tested)**: per pass it falls as the pass
  rate rises (13-21 ms at 21-31 passes a second at rest, 8-10 ms at 56 frozen, 3-6 ms in the drag at 52-55), and GPU
  ms a second stays 300-700 throughout. That is the pattern of a GPU clocking down when lightly loaded (the RX 6800
  XT has no clock counter here to read); the other agents' Chromes share the GPU too. Per-pass GPU numbers below
  are for ranking fill against fixed cost only, never for a budget.

## Gameplay and memory (batch 4, 02:41-02:50, under the lock)

Same build (2a0bb5907 min), warm profile, `&snd=none`, phases in the order load, mem, game. `game`: 12 moves, each the
fewest-moves choice through `__knotTurnMove`, waiting for the head to arrive, started straight after the memory
phase's drags (no wait for sleep); then 4 s of the finish (D solves on move 12; on A and L the probe throws the
confetti with `__knotConfettiBurst`).
`mem`: heap after a forced GC per target (CDP `Runtime.getHeapUsage`), and the GPU's texture and renderbuffer bytes,
after the load and again after 2 minutes of scripted drags. `gameplay` rows: frame interval (rAF to rAF) p50 / p95 /
max, the app's own ms a frame, gf builds per frame, main's gap window p50. `gametable.mjs out/b4` prints them.

| run | moves: fps | interval p50 / p95 / max ms | app ms a frame (main busy) | builds / frames | gap window p50 | finish: fps, interval p95 / max | GPU other max |
|---|---|---|---|---|---|---|---|
| D (daily design, flow on), asleep | 21.4 | 52.5 / 54.7 / 107 | 43.4 (93 %; CDP 99.5 %) | 325 / 326 | 23.0 ms | 22.0, 54.7 / 73.5 | 50 ms (confetti's first frame) |
| L, moves 1-3 (still settling after the drags) | 21.4-30.7 | 70.6-72.1 (p95) | main 88-106 % | 32 / about 50 | 27.2 ms | - | - |
| L, moves 4-12 (asleep, no flow) | 55.9-56.7 | 18.2-18.6 (p95) | main 31-34 % | 0 | - | 56.3, 18.3 / 18.8 | 24 ms |
| A (never asleep) | 16.1 | 54.1 / 72.5 / 108 | 58.1 (93 %; CDP 99.3 %) | 201 / 203 | 37.1 ms | 15.9, 72.1 / 90.0 | 20 ms |

| run | main heap after load -> after 2 min of drags | workers' heaps (11 together) | GPU textures | renderbuffers |
|---|---|---|---|---|
| D | 29.5 -> 35.0 MB | 11.3 -> 10.7 MB | 93.9 MB (27) -> 93.9 (27) | 128 MB (2400 x 1350 canvas) |
| L | 29.4 -> 32.4 MB | 10.2 -> 12.8 MB | 94.7 MB (27) -> 94.7 (27) | 128 MB |
| A | 28.9 -> 34.4 MB | 10.5 -> 10.7 MB | 95.4 MB (25) -> 95.2 (25) | 128 MB |

Reading:
- **Under gf the walk costs nothing; what decides gameplay's frame rate is whether gf rebuilds.** L asleep with no
  flow walks at 56 fps with main a third busy and 0 builds. The daily (D, flow on) walks at 21 fps although its knot
  is asleep: the flow rebuilds every frame (FLOW on 326 / 326) and main pays its gap window and install on each.
  A, which never sleeps, walks at 16 fps (physics awake, 32 substeps a second, a build every frame). So the daily's
  gameplay is lever 4 (flow) and then lever 1 (the gap window); A's is lever 3 and lever 1.
- The head moves at the frame rate: p95 54.7 ms on D's 12 moves, 72.5 on A's, 18.6 on L's once asleep.
- The gap window costs about 1.5x its rest and drag figure in this phase on all three (D 23 against 14-16, L 27
  against 16-18, A 37 against 20-25). Not explained, not tested: the knot's state after 2 minutes of drags and the
  gameplay camera are the candidates.
- The finish holds the moves' rate (22, 56 and 16 fps). The confetti's first frame took 50 ms of GPU on D (20-24
  on A and L): a one-off, probably its program's first use (not tested). A 50 ms hitch at the win is worth one
  look (lever 10, below).
- Memory, after a GC: main's heap grew 3.0-5.5 MB over 2 minutes of drags on all three, the workers did not grow
  (10-13 MB for all eleven together), GPU memory is flat (about 95 MB of textures plus 128 MB of renderbuffers at
  this 2400 x 1350 canvas). One sample a link: not a leak verdict; a 10-minute series would be.
- Today's renderer on the same moves was not measured in this batch.

### The song at rest, L's rest flags, A on merged master (batch 4, 02:49-02:50)

| run | fps | interval p50 / p95 | main busy (rAF ms p50) | builds / frames | gf worker build p50, post to install p50 | gap window p50 | flags (frames set; pushes) | GPU ms/s (gf pass p50) |
|---|---|---|---|---|---|---|---|---|
| sD: D at rest, **the song on** (no `snd=none`) | 19.2 | 53.7 / 71.8 | 99.7 % (47.6) | 193 / 193 | 32.9, 58.2 ms | 16.5 | FLOW, AUDIO, PAINT_AMBIENT 193; GEOM 193 (220); OVERLAY 185; plucks 2 | 172 (4.6) |
| D at rest, `snd=none` (iD, b2) | 32.3 | 35.7 / 36.1 | 99.8 % (28.7) | 323 / 324 | 23.8, 34.9 ms | 15.1 | - | 546 (16.9) |
| rL: L at rest, asleep | 54.5 | 18.0 / 18.1 | 16.4 % | 11 / 295 | - | 16.8 | PAINT_AMBIENT 295 (sole on 243); GEOM 46 (47); FX 17; CAMERA 9 | 183 (3.4) |
| kA settle: A on merged master (m38) | 18.7 | 53.7 / 71.9 | 99.8 % | 401 / 409 | 40.7, 61.5 ms | 30.6 | PHYS 406; GEOM 402 (460) | 227 (6.9) |
| kA rest, **asleep** | 55.9 | 18.0 / 18.1 | 12.0 % | 0 / 296 | - | - | PAINT_AMBIENT 296 (sole on 259); GEOM 37 | 322 (6.7) |
| kA drag | 41.4 | 18.0 / 53.6 | 62.7 % | 170 / 726 | 46.0, 49.1 ms | 34.2 | PHYS 720; INPUT 253; GEOM 401 (480) | 326 (6.4) |

Reading:
- **The player's daily at rest plays the song, and the song costs a further third of D's rest rate: 19 fps
  against 29-33 with `snd=none`.** `soundMode` defaults to music, whose plucks play with no gesture (probes.md,
  K1524), so the bare URL's rest is sD, not the `snd=none` rows above it. Every frame is a whole gf build (flow
  as before), and on top of that main spends 47.6 ms a frame in its rAF against 28.7: about 19 ms a frame outside
  gf's install (main's install 18.4 against 16.6 ms, the gap window unchanged at 16.5). Not profiled: the
  candidates are the pluck overlay (`pluck_overlay.ts`, OVERLAY on 185 frames) and what the GEOM pushes run on
  main. The gf worker's build also grows, 32.9 against 23.8 ms. A pluck also shuts the snapshot channel (lever 2).
  Batch 6 profiled it: today's renderer's full update runs during every live pluck under gf (lever 11, below).
- **L asleep: the pulses alone keep gf drawing** (PAINT_AMBIENT the only flag on 243 of 295 frames; the GEOM
  pushes on 46 are the 11 builds). Lever 5's mechanism, on L as on zD.
- **A sleeps on merged master** (K1638 and K1639 landed at 7535b5236 after batches 1-3, which measured 2a0bb5907,
  where A never slept). Its settle takes 21.8 s at 18.7 fps, then its rest is L's (56 fps, main 12 %, 0 builds,
  the pulses only). So the one-page table's "rest A" row is, on master, the first 22 s of A's settle; the
  never-asleep rows in batch 4's gameplay (A walks at 16 fps) describe 2a0bb5907 only.
- **A's drag read slower on m38 on every count** (41 fps, 33 substeps a second, 9.7 installs a second, gap window
  34 ms, against 54-55, 42-44, 14-15 and 20 on 2a0bb5907 in batches 1b-3). K1638 changed only
  `particle_system.ts` (113 lines), and the gap window is main's render code, untouched: a slower gap window too
  points at the hour's machine load (other agents' work outside the lock) rather than at the build. Batch 5 (02:53-
  02:55, A on 2a0bb5907 and on m38, A B A B, load, 10 s rest, drag) says it is the load, not the build:

  | run | rest: fps, substeps/s, gf worker build p50, gap window p50 | drag: fps, main busy, substeps/s, installs/s, gap window p50 |
  |---|---|---|
  | xM1 (2a0bb5907) | 25.2, 42.3, 29.6, 22.0 | 54.4, 57.2 %, 44.0, 14.2, 20.4 |
  | xK1 (m38) | 25.5, 42.4, 28.8, 21.9 | 54.4, 57.7 %, 43.8, 14.4, 20.4 |
  | xM2 (2a0bb5907) | 25.9, 42.5, 28.8, 22.1 | 53.3, 58.3 %, 43.4, 14.1, 20.7 |
  | xK2 (m38) | 20.4, 36.2, 36.4, 25.3 | 44.6, 61.9 %, 36.9, 11.9, 22.3 |

  xK1 matches both 2a0bb5907 runs within 1-2 % on every count; xK2, like kA, is 15-25 % slower on every thread at
  once (the physics worker, the gf worker and main's gap window), the signature of something else taking cores
  during that run. K1638 does not change what an awake A costs. Batch 4's gameplay gap window (1.5x) may be the same
  outside load; it was not re-run.
- **The GPU's timer read 2.5-4x lower in this batch for the same work**: L asleep 3.4 ms a gf pass and 183 ms a
  second, against 13.2-13.5 and 417-430 in batches 1b and 2 on the same build, link and canvas; fps the same (54.5
  against 55.9-56.0). The timer measures GPU wall time, which moves with the GPU's clocks and with other contexts'
  work during the query (other agents' capture Chromes). GPU ms here compare only within one batch; lever 5's
  "420-510 ms a second" is the loaded hour's read, 183 the quiet one's.

## Ranked levers

Ranked by what they buy on the motion Levi sees (the drag and the settle, then the rest), against their risk and
size. Every number is desktop under load unless it says phone. The motion rate under gf is installs a second, not
fps (batch 3: 54 fps of redraws carry 14-15 new pictures a second on A, where today's renderer draws 40-42).

### 1. The gap window: make it cheap, exactly (S to M, Muse)

- **Measured slice.** Every install on main runs `gwShow(gwSnap())`: `GfGapTable.values` (gf_look.ts:851) and its
  march (`gapWindow` 573, `dAt` 593, `gapPointAt` 557). `gwMs` p50: 20-25 ms a build on A, 14-16 on D, 16-18 on L,
  about 90 % of main's ms per install. In the profiles it is the largest thing on main everywhere gf builds:
  `gwSnap` inclusive 62 % of main's busy time on A's rest, 51 % on D's (flow), 40-53 % in the three drags, 20-28 %
  during the loads. Inside it (A's rest, `subtree.cjs`): `values` 92 % (`dAt` self 47 %, `values` self 18 %,
  `gapWindow` 10 %, `gapPointAt` 6 %, `march` 3 %), `gfInheritGw` 4 %. It is also what is left on main once the snapshot channel is on
  (cA: 84 % busy, 24-25 ms x 25 installs a second = 620 ms a second of gap window).
- **Why it bounds the motion.** At depth 1 (any gesture) the cycle is post, worker build and transfer (`lat` p50
  29-34 ms), install on main (21-22 ms on A, 90 % of it the gap window), then the next frame posts: about 66 ms,
  which is the measured 14-15 installs a second on A. With the channel the worker no longer waits for main's post,
  and main's gap window is the wall (above).
- **Cause.** `dAt` (one march step) projects the march point onto every over segment of the crossing's window
  (`nO` points at about 0.1 ctrl over `2 x GAP_OVER_RANGE`), and twice more for the two borders when `wantB`, and
  the march runs one `dAt` per 0.07 ctrl until the under clears: O(steps x nO) per crossing side, every install.
  It allocates a `{ d, sin }` per call. `values` has an O(crossings^2) neighbour loop.
- **Lever.** (b) first, exact: per crossing, bound chunks of the over window by AABBs once (the over points are
  computed once per crossing already), and skip a chunk whose AABB lower bound is not below the best so far, for the
  centre and each border; keep the first-index tie rule (`<`); return through a scratch, not an object; index the
  neighbour loop by chain. Same minimum, same index, same table: bit-identical by construction. (a) second: post the
  table from the worker beside `ptNext`. That puts it on the worker's critical path at depth 1 (builds there are 25-
  32 ms), so it only pays after (b), or on one of the slice workers (5-13 % busy).
- **Expected gain.** Inferred from the profile split, not measured: `dAt` is 47 % of the gap window, most of it the
  segment loop, so pruning 80 % of the segments takes the gap window about 40 % down (22 -> about 13 ms on A); the
  `values` self time (18 %) and the point lookups stay. That shortens A's drag cycle 66 -> about 57 ms (15 -> about
  17.5 installs a second) without the channel, and with the channel lifts main's ceiling from about 37 to about 57 installs a
  second (27.5 ms an install on main, 25 of it the gap window), above the gf worker's own (25-27 ms a build there:
  about 38 a second), which then binds. (a) then takes the rest off main. The stage
  measures the prunable share first (a counter in a probe build) and stops to report if it is under 50 %.
- **Risk.** Looks none, determinism none: the table must be bit-identical (it feeds only the renderer).
- **Numeric test.** A digest of `GfGapTable.values` before and after on frozen states of A, D, L and a mid-drag
  state (0 differing floats; the K1362 tables digest pattern); 0 px against master at a frozen state; `gwMs` p50 and
  installs a second in A's drag (k1643.mjs, A B A B under the lock).
- **Muse-suitable.** Yes, (b): one function family, an exact digest, a number. (a) needs the posted and the channel
  paths both: a Claude agent.

### 2. The snapshot channel as rp=gf's path (M, Claude)

- **Measured slice.** Batch 3, A: the channel takes the drag from 13.9 / 14.7 to 24.6 / 26.2 installs a second
  (+75 %), the physics rate unchanged (42.5-43.1 against 42.8-44.3 substeps a second), and the rest from 21-27 to
  29-30 builds a second. On the Pixel (K1369 s4): 22.8-27.9 installs a second in the drag against 9-14 posted, and
  sim/wall .51-.84 against .18-.20, because main stops sampling splines on the core the physics needs.
- **What stops it today.** It is opt-in (`__knotGfOpts.chan`). K1390: during a reveal it builds every crossing while
  main's path gates them (GATE_LEAD), unverified outside `am=instant`. It closes for a live pluck, splineBend and
  flow > 0, and the default design has flow 0.3, so on the daily it never opens (lever 4 opens it there).
- **Lever.** Close K1390 (gate diagData as the gap solve does; the exactness check during an intro), then make the
  channel rp=gf's path when it can be open, with the posted path for plucks and bend. After lever 1 the install on
  main is small, so the channel's rate is the worker's build rate.
- **Risk.** The channel builds from the newest snapshot, not main's interpolated state: the picture is the same
  physics a frame newer. K1369 s4's exactness check: 0 diffs at am=instant.
- **Numeric test.** K1369 s4's exactness check (tables digest, channel against posted, frozen state) during an
  intro-d and at am=instant; installs a second in A's, D's and L's drag up, substeps a second not down.
- **Muse-suitable.** No: two paths and the reveal's gate. Claude agent.

### 3. The physics narrow-phase: an exact reject before the closest-point solve (S, Muse)

- **Measured slice.** The physics worker is 963-995 ms a second busy in every drag and in A's rest, and runs 43-46
  substeps a second on A (0.37x real time), 75-86 on D, 95 on L. Of its self time `applySegmentCollision`
  (forces.ts:219) is 85.7 % on A's drag, 74.9 % on D's, 64.4 % on L's; `applyRepulsion` 7-22 %. This is the sim
  rate: the knot in slow motion during a drag, and A's long settle. On the phone the drag under gf ran sim/wall
  0.18-0.20 posted (K1369 s1).
- **Cause.** The capsule pass hashes segments into cells of `max(1, 2 minDist)` and tests the 3x3 neighbourhood;
  every candidate pair runs the full segment-segment closest-point solve before the distance test. Every effect of a
  pair needs its 2D distance under `minDist` (or a crossing, distance 0), so a pair whose AABBs are more than `minDist`
  apart on either axis does nothing.
- **Lever.** Reject those pairs on the two AABB axis gaps before the solve (`.claude/probes/K1643/cull.patch`, 14
  lines). Bit-identical by construction: a rejected pair is one the solve drops at its distance test. Later, a
  broad-phase that does not produce them (a finer grid or a sorted sweep); WASM only on what is left.
- **Expected gain (measured, Node, under the lock).** `cull_bench.ts`, 3 rounds A B / B A of 40 steps of 0.1 s from
  the load (12 substeps each), median of round means: A 286.8 -> 213.7 ms a step (C/M 0.745), D 141.9 -> 115.4
  (0.813), L 108.7 -> 90.6 (0.833); positions bit-identical on all three (hashes b1ed0f76, 26a3dde2, 4bb909bf), and
  83.5-85.9 % of the candidate pairs rejected before the solve. A's master rate here (0.35x real time) matches the
  browser's 43 substeps a second, so on A, where the physics is 100 % busy, the drag and the settle should run 1.34x
  faster (43 -> about 58 substeps a second), D 1.23x, L 1.20x. Rejecting 84 % of the solves buys only a quarter of
  the step: most of the collision pass's time is the candidate enumeration itself (the cell walk, the pair loop,
  the per-pair loads), which is the next lever after this one (a broad-phase that does not emit them: L, its own
  measurement first).
- **Risk.** Looks none; determinism none if positions stay bit-identical (the bench hashes every link's positions
  after 40 frames, and `byte_identity.test.ts`'s goldens are the test in `src/`).
- **Numeric test.** `test/physics/byte_identity.test.ts`, the K87 and K108 pins green unchanged; `cull_bench.ts`
  C/M under the lock; substeps a second in A's and D's drag (k1643.mjs) up by the same factor, A B A B.
- **Muse-suitable.** Yes: one function, a numeric bar, no look.

### 4. Flow at rest under gf (S to M, looks)

- **Measured slice.** Batch 3: the default design D asleep at rest runs 30-33 fps, main 100 % busy, 30-34 whole gf
  builds a second, all of it flow: with fw=0 the same rest is 56 fps, 8.5-8.9 % main, 0 builds. Flow is also what
  keeps the channel (lever 2) shut on the daily. Today's renderer pays flow at half rate (the 2026-10-10 audit's
  lever 2); gf pays a whole build plus a gap window per flow frame.
- **Lever.** Flow in gf's pass (a displacement in the shader, the audit's "full fix"), which also opens the channel
  on D; or rebuild for flow at a capped rate (the half rate today's renderer uses, or lower).
- **Risk.** The shader flow changes how flow looks; the rate cap is a smoothness change. Both are Levi's call.
- **Numeric test.** D at rest: builds a second and main busy % against fw=0 (target: within 10 points of fw=0).
- **Muse-suitable.** The rate cap, yes (a number, then a look check by Levi); the shader flow is a look: Claude.

### 5. The pulses draw whole gf passes while asleep (M, looks)

- **Measured slice.** L asleep and D with fw=0: 0 builds, yet 305-316 passes in 10 s at 13-18 ms of GPU p50, 420-510
  ms of GPU a second, every frame. On zD, `PAINT_AMBIENT` (the pulses, the fog's wobble) was set on every one of
  those frames and was the only flag on 245 / 248 of them; on L (b4's `rL`) the only flag on 243 / 295, and on A
  asleep on master (`kA`) on 259 / 296. The GPU's read moves with the hour: 183 ms a second on L in batch 4 against
  417-430 in batches 1b-2, same build and canvas (above). Main is only 8-16 % busy,
  so on the desktop this is GPU and power, not frame time; on the phone the GPU is the weak part (PowerVR, no timer:
  never measured).
- **Lever.** Draw only what the pulse changes: a scissored or overlay redraw of the pulse's region over the kept
  gf target, or the pulses at a capped rate.
- **Risk.** A missed input freezes a changing look: the pulses, the fog's wobble and the home fade must be covered.
- **Numeric test.** L at rest asleep: GPU ms a second down (target under 100), fps unchanged; 0 px against master
  at fixed pulse clocks.
- **Muse-suitable.** The test harness yes; the redraw region is a look: Claude.

### 6. The wait before gf's first program (S, Muse)

- **Measured slice.** Before the switch-in the page runs both renderers: cold D asleep ran 18.1 fps with main 99.9 %
  busy, 182 gf builds in 10 s and 0 passes (`cD2`); coldD's four-minute wait was 15.6 fps at 96 %. On the phone the
  cold switch-in is minutes (K1456, K1468), so this is the whole first visit.
- **Lever.** Don't build (or build at a low rate) while gf has no program to draw with: today's renderer draws
  meanwhile and those builds are thrown away.
- **Numeric test.** A cold profile's main busy % and fps before the switch-in; the switch-in not later.

### 7. The cold compile (L, owned elsewhere)

K1456 and K1468: gf's first composite on a fresh profile at 84-178 s on a quiet desktop, one D3DCompile of 70-90 s;
tonight none within 4 minutes under load, and today's renderer alone blocked main 31.9-36.5 s in one Pixi program
compile on A. Not re-attacked here: K1468's stage 3 owns it.

### 8. Fill (phone only, measure first)

Batch 3's quarter view cut gf's pass 20.3 -> 11.7 ms at rest and 6.4 -> 3.0 in the drag (fill is about half the
pass at 2400x1350) and changed neither fps nor installs: not the desktop's bound. The phone (1.24 Mpx, PowerVR, no
timer extension) needs a frame-time method before this can be ranked.

### 9. Today's spline sampling on main (in lever 2)

`sampleOpenSpline` + `evalSegment` are 9-19 % of main at rest and 9-15 % in the drags (renderer.update feeding gf).
The channel removes it; the hypot -> sqrt micro-lever (below) is not exact.

### 10. The win's first confetti frame (S, measure first)

Batch 4: the confetti's first frame took 50 ms of GPU on D and 20-24 ms on A and L (every later frame under 1 ms on D).
Probably its programs' first use. If a trace confirms a compile, warm the confetti's programs at load (or in the
compile worker's batch); test: the finish's GPU max under 5 ms and its interval max under 2 frames, warm profile.

### 11. The song's plucks at rest: the full CPU update during a pluck (S to M, Claude)

- **Measured slice.** Batch 4's `sD`: the daily's design at rest with the song (the default sound mode) runs 19.2
  fps against 29-33 with `snd=none`; main spends 47.6 ms a frame in its rAF against 28.7, about 19 ms of it outside
  gf's install, and the gf worker's build grows from 23.8 to 32.9 ms. Every visitor's rest on the daily is this row.
- **Attribution (batch 6, `pS`: the same rest profiled on the nomin build, 02:56, under the lock).** Main's rAF
  work per frame, against `pD` (b2, the same rest with `snd=none`, same build): the gf bundle 28.1 against 29.1
  ms a frame (unchanged: gap window and install), the app bundle 32.2 against 14.0 ms a frame. The new 18 ms are
  today's ribbon renderer's full update, called from `flowRender` -> `update`: `extrudeRibbon` (2.9 ms a frame,
  the base fill's extrude), the full crossing-gap solve `computeGapSlot` with `sampleAt`, `polyDist`,
  `gapChunkBounds`, `marchUnder` (about 8.5 ms a frame), and more spline sampling (`sampleOpenSpline` 7.6 against
  5.8 ms). The pluck overlay itself (`tickPlucks` -> `layout` -> `roundCollapse`) is about 0.5 ms a frame.
  **Cause, read in the code:** under rp=gf the renderer's update runs lean (K1369 s3: the under march alone, no
  base-fill extrude; `ribbon_renderer.ts:487-504`), except while a pluck is live (`leanNow = lean &&
  plucks.activeCount === 0`, line 1866: "so a pluck looks as it does without lean"; a fading pluck counts). The
  song keeps a pluck live almost always, so on the daily under gf every frame pays the full CPU gap solve and
  extrude of the renderer gf replaced.
- **Lever.** Keep the update lean during a pluck, running the full solve only for what a pluck's look reads under
  gf (its chain's footprint and windows, if anything), or once when the pluck starts. Expected gain, inferred
  from the profile: up to 12-18 ms a frame of main on the daily's rest with the song (19 fps toward its
  `snd=none` 29-33), and the same on every frame a tap's pluck lives. A pluck also shuts the channel (lever 2):
  drawing a pluck as gf's own displacement would keep it open, a look change.
- **Risk.** A plucked thread's look under gf (K1538 just changed its outline's colour).
- **Numeric test.** D at rest with the song: rAF ms p50 and fps against `snd=none` (target: within 5 ms a frame).
- **Muse-suitable.** No: what a pluck's look reads under gf is a look question (a same-state pluck A/B at pinned
  clocks, 0 px, is the bar). Claude agent.

## Checked and ruled out

- **The whole-build memo (K1633's caches) as a perf lever.** Hit rates 0 % everywhere (inh build): A's rest
  main.gw 27232 misses, gf_worker rows 53928 misses, 0 hits; D asleep with flow 2580 / 62646 misses; every drag 0
  hits. Every rebuild follows moved geometry, so a whole-build cache never hits on these links.
- **Colouring the Gauss-Seidel solver.** Unchanged since the 2026-10-10 audit: it changes the iteration order and
  so every position (K108's determinism, the golden dailies).

## The 2026-10-10 audit's levers, under gf

- (1) The sleep fix: still the first lever on A. A_4 never slept on 2a0bb5907 (43 substeps a second, gf rebuilding
  27 times a second at rest); K1638/K1639 (7535b5236, merged after these runs) make it sleep: batch 4's `kA`, on
  that build, slept after a 21.8 s settle and then rested at 56 fps with main 12 % busy. Done; what is left on A is
  the settle and the drag (levers 1-3).
- (2) Flow at rest: holds, and costs more under gf (lever 4): half-rate on today's renderer, every frame a whole gf
  build plus a gap window under gf. It also keeps the snapshot channel shut on the default design: the channel
  closes for flow > 0 (K1369 s4), and the daily's `flowStrength` is 0.3.
- (3) Worker + SAB: done as K7's physics worker. WASM narrow-phase: comes after lever 3, on what the exact reject
  leaves.
- Never colour the Gauss-Seidel solver: holds.
- Micro, hypot to sqrt in sampleAt/evalSegment: today's spline sampling is 9-19 % of main at rest; `Math.hypot`
  is still in `spline_generator.ts` (31-33, 362, 397, 471, 509) and `sampling.ts:75`, and in gf_look's gap march
  (597, 619, 1210). Not exact (hypot and sqrt differ in the last bit), so it moves pixels by rounding only; it
  belongs inside lever 1(b) or 9, under their digest test, not as its own stage.

## The first three stages

Each is one stage, one area, exact or with a numeric bar, run under `scripts/perf_lock.ps1` with
`.claude/probes/K1643/k1643.mjs` (A B A B, floor first). The first two are bit-identical by construction and
Muse-suitable; the third is a Claude agent's. Flow at rest (lever 4) and the pulses (lever 5) change looks and wait on
Levi's pick (below).

**Stage 2 of K1643: the physics narrow-phase's exact reject (Muse, `src/physics/forces.ts` only).** In
`applySegmentCollision` (forces.ts:219), before the segment-segment closest-point solve, reject a candidate pair whose
two segments' AABBs are more than `minDist` apart on x or on y: every effect of a pair needs its 2D distance under
`minDist`, so such a pair does nothing, and skipping it changes no position. Start from
`.claude/probes/K1643/cull.patch` (14 lines; it carries counters behind `globalThis.__k43cull`, which the landed code
drops). Tests: `npm test` green with `test/physics/byte_identity.test.ts`, the K87 and K108 pins and the golden
dailies unchanged (no re-freeze: a re-freeze means the reject is not exact, stop and report);
`node scripts/run_node.mjs .claude/probes/K1643/cull_bench.ts <master> <yours> 3 40` under the lock prints C/M per
link and "bit-identical" for A, D and L (s1 measured C/M 0.745 / 0.813 / 0.833; the counters stay out of the timed
build); then k1643.mjs drags on A and D, A B A B: substeps a second on A at least 1.25x master's (s1's bench: 1.34x). Done = those green and the numbers in the commit. Two hours.

**Stage 3 of K1643: the gap window, exactly cheaper (Muse, `src/render/gpu_field/gf_look.ts` gap code only;
after K1635's lane leaves the file).** `GfGapTable.values` (gf_look.ts:851) spends 47 % of its time in `dAt` (593),
which projects each march point onto every over segment of the crossing's window. First measure: a counter in a
probe build (never landed) for the share of `dAt`'s segment visits whose chunk AABB (8 segments) has a lower bound not
below the final best, for the centre and, when `wantB`, both borders; if under 50 % on A, D and L, stop and report.
Otherwise: per crossing, chunk the over window's points once into AABBs; in `dAt` skip a chunk whose lower bound is
not below the best so far for every point it serves, keeping index order and the strict `<` (the first index wins
ties); return through a scratch instead of a `{ d, sin }` per call. Tests: a new digest test of `GfGapTable.values`
on states of A, D, L (frozen settled positions from the K1362 digest's fixtures or a recorded snapshot) and a mid-drag
state: 0 differing floats against the unchanged function kept in the test; 0 px at a frozen state against master
(`cap16.ps1`); `gwMs` p50 down by at least a third on A, and installs a second in A's drag up (k1643.mjs, A B A B).

**Stage 4 of K1643: the snapshot channel as rp=gf's path (Claude agent, `src/render/gpu_field/gf_app.ts` and the
channel's worker code; after stage 3).** Close K1390 first: gate the channel's diagData by the reveal as main's gap
solve does (GATE_LEAD), then K1369 s4's exactness check (tables digest, channel against posted, frozen state) during
an intro-d as well as at am=instant: 0 diffs. Then make the channel rp=gf's default whenever it can be open, the posted
path kept for a live pluck, splineBend and flow > 0, with `__knotGfOpts.chan = false` as the off switch. Numbers:
installs a second in the drag on A, D and L, A B A B against master (batch 3 measured 14.3 -> 25.4 on A), substeps a
second not down, main busy % in the drag; the default design D still runs the posted path while its flow is on (say
so in the report: lever 4 is what opens it there). Phone: one ABBA on the Pixel through `scripts/phone.ps1` if Levi
has it free, else the desktop numbers and the ledger item.

**Alongside, on another file (Claude agent, `src/render/ribbon_renderer.ts` and the crossing-gap façade): lever 11,
lean during a pluck.** Found last (batch 6), so it is not one of the three, but it is the cheapest win on the daily
as players load it (the song on): under rp=gf a live pluck turns the renderer's lean update off, and main pays
today's full gap solve and base-fill extrude, about 18 ms a frame (19 fps against 29-33 with `snd=none`). First
read what a pluck's look reads under gf (gf_app.ts and the pluck overlay's footprint and windows), then keep the
update lean during a pluck and solve fully only what that reads. Bar: a same-state pluck A/B at pinned clocks
(K83 recipe, `&phw=0`), 0 px against master under rp=gf, and rest fps with the song on (`sD` row) up, A B A B;
under today's renderer (no rp=gf) nothing changes (lean is off there). It can run beside stage 2 (different files).

## Waiting on Levi

- **Flow at rest under gf** (lever 4): the daily's flow costs D's whole rest (30-33 fps and 100 % main against 56 fps
  and 9 % with fw=0) and keeps the channel shut on it. Pick: flow drawn in gf's pass (looks change; opens the channel
  on the daily), a capped flow rebuild rate (smoothness change), or keep it.
- **The pulses while asleep** (lever 5): 420-510 ms a second of GPU at rest for the pulses alone. Pick: redraw only
  the pulse's region (no look change intended, M), cap the pulse rate (a look change), or keep it until the phone's
  GPU cost is measured.

## Evidence

`.claude/probes/K1643/` (tools tracked; `out/`, `builds/`, `prof/` untracked).

## Re-measure, 2026-12-01

Stage 12. **No row is worse than 11-30 in fps, frame time or main busy.** Four other columns read worse:
- A's drag, gf worker build p50 40.4 ms (11-30: 26.9). Cause, observed: the snapshot channel (59f844199, default)
  builds in the gf worker alone; its 8 slice workers sat 0.8 % busy in `pA`. Installs a second are up (16.8 vs
  15.1). L's drag (34.2 vs 30.5) has the channel open for every install too.
- A's drag, main per install 23.7 ms (21.6), gap window 20.8 (20.2). Today A sleeps (K1638), so the drag starts from
  a settled knot. On 11-30 A never slept. Right after the load, today's build reads gw 13.3 ms (h5). Inferred, not
  tested: a settled knot costs more for each gap window, as it costs more for each substep (below).
- The GPU pass, asleep A 18.1 ms at 29 passes a second (11-30's `kA`: 6.7). Today's asleep A in gameplay reads 6.9
  ms at 56 passes a second. Inferred, not tested: on a quiet desktop the GPU clocks down at a low duty.
- The GPU pass on the song, 15.7 ms (4.6). It equals today's D rest (15.1), and 11-30's D rest read 17.0, so 11-30's
  song reading is the odd one. Its cause is not known.

Stand: master b711eef19's src, minified (stamp `ea833326b+`, src diff empty), warm profile, desktop. The table ran
A D L B twice, interleaved (h2); the song twice plus gameplay on D, L and A (h3). The profiles were on the nomin build
(h4). **Today's desktop was quiet** (CPU 2-3 % before each hold); 11-30's batches ran **under load** (13-14 of 24
cores), so each gain below mixes src and load. 11-30's values are re-read from its outputs (`b1b`, `b4`) with
today's tool (`sum12.mjs`); its gameplay D main busy reads 99.5 % there, not the 93 % printed above. Cells read
today [11-30]. B is `b.FMKB4DIQ&am=instant`, new on the desktop.

| scenario | link | fps | frame p50 / p95 | main busy | rAF p50 / p95 | gf worker build | main per install (gw) | pass (GPU ms/s) | substeps/s (x real) | installs/s |
|---|---|---|---|---|---|---|---|---|---|---|
| settle | A | 55.3 [26.3] | 18.0 / 18.5 [36.0 / 54.0] | 65 [99.8] | 9.4 / 22.1 [35.5 / 41.2] | 27.6 [28.7] | 16.1 (13.7) [23.5 (22.0)] | 6.3 (621) [20.1 (502)] | 80.8 (0.67x), sleeps [42.6, never] | 27.1 [26.2] |
| rest, asleep | A | 55.5 [27.4 awake] | 18.0 / 18.4 [36.0 / 53.5] | 8.0 [99.7] | 0.4 / 6.0 [34.1 / 38.8] | - [26.9] | - [23.4 (22.1)] | 18.1 (532) [20.8 (555)] | 0 [43.2] | 0 [27.4] |
| rest, asleep | L | 55.4 [55.9] | 18.0 / 18.5 [18.0 / 18.1] | 9.1 [9.2] | 0.6 / 6.0 [0.6 / 5.9] | - | - | 13.1 (409) [13.2 (420)] | 0 | 0.1 [0] |
| rest, asleep | B | 55.5 | 18.0 / 18.5 | 8.3 | 0.5 / 6.0 | - | - | 14.6 (459) | 0 | 0 |
| rest, flow | D | 44.3 [28.9] | 18.0 / 36.1 [35.9 / 53.6] | 96.2 [100] | 22.1 / 27.1 [31.4 / 38.0] | 23.4 [27.0] | 11.3 (9.6) [17.5 (16.0)] | 15.1 (580) [17.0 (462)] | 0 | 37.3 [29.0] |
| drag | A | 55.0 [54.7] | 18.0 / 18.6 [18.0 / 18.1] | 55.0 [58.7] | 0.8 / 28.8 [0.8 / 30.8] | **40.4** [26.9] | 23.7 (20.8) [21.6 (20.2)] | 6.3 (536) [6.4 (514)] | 69.5 (0.58x) [44.3 (0.37x)] | 16.8 [15.1] |
| drag | D | 55.3 [53.6] | 18.0 / 18.4 [18.0 / 18.6] | 47.8 [60.3] | 0.9 / 19.6 [1.1 / 29.4] | 23.3 [27.6] | 9.9 (8.5) [15.8 (14.3)] | 4.0 (416) [4.1 (288)] | 118 (0.98x) [79.5 (0.66x)] | 18.9 [16.6] |
| drag | L | 55.0 [51.2] | 18.0 / 18.5 [18.0 / 35.9] | 44.3 [56.9] | 0.9 / 19.1 [1.1 / 34.6] | 34.2 [30.5] | 14.2 (10.6) [18.5 (16.3)] | 4.8 (434) [3.3 (348)] | 118 (0.98x) [94.5 (0.79x)] | 18.1 [14.6] |
| drag | B | 55.3 | 18.0 / 18.5 | 46.6 | 0.8 / 20.6 | 34.8 | 16.8 (13.6) | 4.0 (445) | 118 (0.98x) | 18.0 |
| rest, the song | D | 37.9 [19.2] | 18.4 / 36.5 [53.7 / 71.8] | 98.2 [99.7] | 24.9 / 36.5 [47.6 / 63.7] | 24.0 [32.9] | 10.7 (9.1) [18.4 (16.5)] | 15.7 (569) [4.6 (172)] | 0 | 34.5 [19.2] |
| gameplay, 12 moves | D | 32.7 [21.4] | 36.0 / 36.8 [52.5 / 54.7] | 98.7 [99.5] | 29.7 / 38.0 [43.2 / 54.4] | 29.6 [34.5] | 15.3 (13.4) [24.9 (23.0)] | 16.5 (501) [14.1 (314)] | 0 | 29.1 [21.3] |
| gameplay | A | 54.5 [16.1] | 18.0 / 18.6 [54.1 / 72.5] | 31.1 [99.3] | 1.4 / 26.7 [57.1 / 72.1] | 40.5 [46.2] | 23.8 (20.6) [39.3 (37.1)] | 6.6 (663) [7.2 (188)] | 18.0, sleeps [31.9] | 5.7 [15.9] |
| gameplay | L | 55.5 [49.1] | 18.0 / 18.4 [18.0 / 53.0] | 16.2 [46.4] | 1.2 / 6.9 [2.6 / 47.8] | - | - | 11.8 (635) [3.3 (337)] | 0 | 0 [3.3] |

Warm loads, today [11-30]. First frame: A 0.6 [0.70] s, D 0.4 [0.44], L 0.4 [0.41], B 0.5. gf switch-in: A 1.6
[1.90] s, D 9.0 [9.2], L 8.3 [8.3], B 1.5. Long tasks (n, total, longest): A 6.5, 1.0 s, 0.2 s [14, 1.6 s, 0.28 s];
D 10, 1.1 s, 0.3 s [51, 3.4 s, 0.29 s]; L 5, 0.7 s, 0.3 s [24, 1.8 s, 0.27 s]; B 5.5, 0.8 s, 0.2 s. The cold load
was not re-timed. One observation from warming, not a timing: D alone on a fresh profile switched in at 81.8 s,
while ten cold pages at once in one Chrome compiled nothing in 300 s. D's win: the frame callback took 30.1 and 29.7
ms (K1650: 31.4), and the win's GPU 0.9 and 0.4 ms [50].

**Done since 11-30:**
- Lever 6 (12e5f6702).
- Lever 10 (9f807fdfb, 378ada5a5): the win's GPU fell from 50 ms to under 1 ms.
- Lever 11 (b1d989e88). Its test holds: the song's rAF p50 is 24.9 ms against 22.1 with `snd=none`.
- A sleeps (K1638), and the collision passes landed (stages 2, 8, 9).

**Open question: A's drag substeps against stage 9.**
- Today's table stand reads 68.8 and 70.3 substeps a second: the load, a settle to sleep, 10 s of rest, then the drag.
- Stage 9's stand reads 86.7 and 87.2 on today's build (h5): the drag right after the load, the knot awake. Stage 9
  recorded 84.9 and 86.2.
- So the gap is the stand. Observed: on the same build, the stand alone moves the drag from 69.5 to 87.0 substeps a
  second.
- Why a settled knot costs more each substep is inferred, not tested: it is tighter, with more contacts near each
  other.
- An A-drag test must name its stand.

### The three worst rows: where the frame goes

All three are D with the flow on. Each flow frame installs one gf build, so main runs the build's gap window
(`gwSnap`) and then `flowRender`'s lean `renderer.update`. The gf worker builds at 22-24 ms. The figures are from the
nomin profiles (`out\h4`), in ms a frame. "incl" counts the time spent in callees.

| row (min fps) | main ms/f (busy) | gap window per install | `flowRender` -> `renderer.update` | rest of main | gf worker |
|---|---|---|---|---|---|
| gameplay D, `pgD` to the win, 638 frames (32.7) | 27.9 (97 %) | `gwSnap` 10.3 (`install` 11.0): `dAt` 4.1 self, `values` 3.9 self, `gapPointAt` 1.2, `march` 0.5 | 8.6: `sampleOpenSpline` 6.6 incl (4.2 self), `evalSegment` 2.5, `updateGaps` 0.8 | `rebuild` 3.1, (program) 1.9, GC 0.7, `setLook` upload 0.5 | 76 %, 22.1 ms/f: `pooledBuild` 3.7, `gfInheritRows`/`nearO`/`scan`/`seg` 3.6, `pinReach` 1.6, GC 1.2, `mergeGfChunkBins` 1.0; slices 19 % |
| the song, `pS` (37.9) | 31.4 (98 %) | `gwSnap` 10.4: `dAt` 4.4, `values` 3.1, `gapPointAt` 1.2, `march` 0.6 | 10.8: `sampleOpenSpline` 7.1 incl (4.4 self), `evalSegment` 2.8, `updateGaps` 3.0, `pulseTree` 0.5 | `rebuild` 2.5, `autoAudioTick` 1.0, K1653's site test 0.9, GC 0.7, (program) 2.0 | 73 %, 23.7 ms/f, same functions; slices 18-20 % |
| rest, flow, `pD` (44.3) | 24.2 (95 %) | `gwSnap` 9.3 (`install` 9.9) | 8.3: `sampleOpenSpline` 6.1 incl (3.7 self) | `rebuild` 2.2, (program) 1.7, GC 0.7 | 77 % |

The next row is A's drag, the one row where the physics runs short of real time (`pA`, channel open).
- The physics worker is 98 % busy at 17.9 ms/f: `applySegmentCollision` 13.2 ms/f (73 %), `applyRepulsion` 2.0 ms/f
  (11 %).
- Main takes 9.6 ms/f, of which `gwSnap` is 5.6.
- The gf worker takes 15.3 ms/f, with the slices idle.

D's win frame, profiled at 41.2 ms on the nomin build:
- `install` 12.2 plus `rebuild` 4.0: the ordinary flow install every D frame pays. This is the "gf field 14-16 ms"
  K1650 named.
- `flowRender` 10.0.
- `showFabricWin` 4.5: `throwConfetti` 2.25, `fitModeBadge`'s `getBoundingClientRect` 1.1, the banner 0.6.
- On the min build the win frame takes 30 ms against D's steady 22-23, so the win itself adds about 7 ms, once.

### What is left, ranked

| # | what | measured slice (today) | lever | numeric test | size | exact or a look |
|---|---|---|---|---|---|---|
| 1 | Flow at rest under gf (lever 4; Waiting on Levi) | All three worst rows: 32.7-44.3 fps at 96-99 % main, against 55.5 fps at 8-9 % on the asleep rows. A flow frame costs 9.3-10.4 (gap window) + 8.3-10.8 (lean update) + 2.2-3.1 (rebuild) ms of main, plus a 22-24 ms gf build. fw=0 was not re-run today; the asleep rows stand in (inferred). | Flow in gf's pass (which also lets the channel open on D), or flow builds at a capped rate. | D at rest: builds a second and main busy within 10 points of fw=0 | S (cap) to M (shader) | **A look.** With a cap, Levi would see the flow's sway step at the capped rate (for example 15 new pictures a second instead of 37). With shader flow, the sway moves in the shader, and the gaps and outlines must be checked against it. |
| 2 | The gap window on install (lever 1) | `gwSnap` takes 9.3-10.4 ms/f on the D flow rows (33-39 % of main) and 5.6 of 9.6 ms/f on A's drag (58 %). Per install, gw p50 is 8.5 (D drag), 10.6 (L), 13.6 (B) and 20.8 ms (A drag). Inside it: `dAt` 4.1-4.4 self, `values` 3.1-3.9 self, `gapPointAt` 1.2. | Cheaper `dAt` and `values` with the same results. | gw p50 per install halved on A drag and D rest; 0 px on a same-state A/B; the gap window's tests unchanged | S to M | Exact |
| 3 | Spline sampling on main (lever 9) | `sampleOpenSpline` takes 6.1-7.1 ms/f incl (22-25 % of main) on the three worst rows, 1.6 on D's drag and about 0 on A's drag (the channel's builds sample in the gf worker). While D's flow keeps the channel shut, the channel does not remove it. | The same samples for less: no repeated work per sample, the same float order. hypot to sqrt is not exact. | D rest rAF p50 and the function's ms/f down; byte_identity and 0 px | M | Exact only if bit-identical |
| 4 | Physics narrow-phase (lever 3; K1669 folds in) | A's drag runs at 69.5 substeps a second (0.58x) settled and 87.0 (0.73x) right after load; the worker is 98 % busy, `applySegmentCollision` 73 %, `applyRepulsion` 11 %. D, L and B drags run at 118 (0.98x). K1669's leftovers are 1-2 % of the step each (stage 9's estimate), 0.2-0.35 ms/f. | A cheaper exact narrow-phase on dense contacts | A's drag on the table's stand toward 120 substeps a second; byte_identity, K87, K108 and the golden dailies unchanged | M | Exact |
| 5 | The channel's builds without slices (lever 2 follow-up) | A's drag build p50 is 40.4 ms (26.9 with slices on 11-30); L 34.2, B 34.8; slices 0.8 % busy. s5 measured all 8 slices beside main's install and found the gap window ~45 % slower (`chanPool`, off). | Fewer slices for the channel (2-4), or retry `chanPool` once row 2 (lever 1) has cut main's gap window | A drag work p50 under 27 ms, installs a second up, gw p50 not worse | S (flag exists) to M | Exact |
| 6 | Pulses while asleep (lever 5; Waiting on Levi) | Asleep rows: GPU 409-532 ms/s at a pass of 13-18 ms, main 8-9 %. Desktop frame time is unaffected; the phone is not measured. | As lever 5 | As lever 5 | M | A look (or none, if only the region is redrawn) |
| 7 | K1653, the song note's site test | 0.90 ms/f, 2.9 % of main on the song at rest | As K1653 | Its ms/f down; the song's notes unchanged | S | Exact. Low. |
| 8 | D's win | About 7 ms once: `throwConfetti` 2.25, badge fit layout 1.1. The 14-16 ms "gf field" is rows 1 and 2, not the win. | Fit the badge at idle | Win frame callback under 25 ms on min | S | Exact. Drop or low. |
| 9 | K1676, per-rebuild stats arrays | No frame-time slice. Main heap growth in gameplay does not follow installs: D +4.4 MB over 529 installs, L +3.3 MB over 0, A +1.3 MB over 52 (inferred: the arrays are not most of it). | As K1676 | Heap after GC flat across a 2-minute drag | S | Exact. Low, memory only. |
| - | Not re-measured: the cold compile (lever 7) and the phone (lever 8) | The warming observation above. | - | - | - | - |

Order: with flow kept as it is, 2 then 3 are the largest exact slices on every D frame, and 4 is the only row short of
real time. If Levi picks flow in gf's pass (1), most of 2 and 3 on D's flow frames goes with it, and 5 starts to matter on D too.

Evidence: `.claude/probes/K1643s12/` (`notes.md`, `chain.ps1`, `sum12.mjs`, `prof12.cjs`, `incl12.cjs`; outputs in
`out/h2`-`out/h5`, untracked).
