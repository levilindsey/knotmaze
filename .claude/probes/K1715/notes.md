# K1715 diagnosis notes (claude agent, started 2026-12-07 07:35 PT)

Brief: `docs/design/K1715_diag_brief.md`. Worktree `.claude/worktrees/k1715-diag`, branch `k1715-diag` from
origin/master 5b3355acb. Ports 5975-5979.

## Tools (this folder)
- `glspy.js`: WebGL2 spy injected before the app: CPU shadow of every TEXTURE_2D uploaded from typed arrays
  (texImage2D / texStorage2D / texSubImage2D), upload count, last frame / sim time; program sources;
  `__k1715.dump()` hashes the shadows and reads every program's uniforms.
- `shots.mjs <base> <outDir> <rounds>`: lighton stills.mjs recipe (fw=0 phw=0, aligned freeze at SIMT 20,
  PinClocks(100), bit-still view, 3 gf redraws) on A_4 rp=gf; per round a NEW profile: load c<i> cold, load w<i>
  warm (same browser). Each shot also dumps gf tables/gw hashes, gf stats scalars, renderer clocks and the spy;
  then `__knotGf.rebuild()` + redraws and a second shot `_rb`.
- `cmp.mjs <dir> <A> <B>`: pixels + every dumped input that differs.
- `run.ps1`: build (once) to `$env:TEMP\k1715-prev`, serve on 5975, run shots, stop server. Run via perf_lock.

## Log
- 07:40 perf lock taken ("claude K1715 diag"); `run.ps1 -Out r1 -Rounds 3` (build 9e3a0c92c, port 5975).
- Round 1 (observed): c1 vs w1 2458 px, max 7, hist {1:2454,3:2,4:1,7:1}, bbox 784,118-2413,1689; physics hash
  264ab6b7 both. Cold gfWait 130.7 s (preSim 6.86, lag 28.0 s), warm 2.6 s (preSim 0.15, lag 1.2 s). Lost 0 both.
- Ruled out (observed): a stale gf table. `__knotGf.rebuild()` from the frozen state: c1 vs c1_rb 0 px, w1 vs
  w1_rb 0 px, c1_rb vs w1 2458 px; `__knotGf.tables` hashes equal (only the `ms` timing object differs).
- Differences seen (observed): `__knotView().x` 412.32765112162855 (c1) vs 412.3274541525571 (w1), Δ 1.97e-4 CSS
  px (y, s equal, pan 0); gf uniform uMap -19.118587493896484 vs -19.11857795715332; mazeRight 1210.2042659 vs
  1210.2241431; flowTime 58.94 vs 0.67 (fw=0); tex 2048x39 RGBA32F hash differs (up 3 vs 53); tex 25x512 differs
  (up 1166 vs 588); two programs only in warm.
- Inference to test: the fit camera rests at a history-dependent x. updateCamera eases fitCur toward fitTarget
  and snaps when within CONVERGED_PX 0.01, but frame_loop runs updateCamera only while Flag.CAMERA is set, and
  converged() (camera.ts ~631) drops CAMERA once |target - cur| * zoom < 0.01 px, before the snap: the camera
  stops up to 0.01 px off target, wherever its ease happened to be.
- Rounds 2-3 (observed): cold loads agree, warm loads agree: c1 vs c2 0 px, c1 vs c3 0 px, w1 vs w2 0 px, w1 vs w3
  0 px; every c_i vs w_j 2458 px with the same histogram and bbox. view.x is bit-equal within a class (cold
  412.32765112162855 x3, warm 412.3274541525571 x3). flowTime differs within each class (cold 58.94 / 70.72 /
  55.74, warm 0.674 / 0.663 / 0.668) at 0 px: ruled out at fw=0. c3 vs c3_rb 0 px (rebuild again no effect).
  Cold-vs-cold input diffs: no texture differs; only uKPaint / uKPulse of program 5eed9600 (today's renderer's
  paint, not drawn under gf). Cold vs warm: tex 2048x39 (up 3 vs 53-59, the warm hash also differs between w1
  and w3) and 25x512, two programs only in warm, uMap (from view.x), plus today's renderer's stale transforms.
- 07:55 `run.ps1 -Out dbg -Rounds 2 -Port 5976 -Root $env:TEMP\k1715-prevdbg -Env "SNAP=1 RB=0"`: a build of
  the working tree with `camdebug.patch` applied (stamp `3c9a0bc36+`; `__k1715cam.get()` = fitCur, the stored
  fitTarget, a FRESH target, fitRight, converged(), and the last updateCamera's frame and sim time; `.snap()`
  sets fitCur to a fresh target and applyView()). Patch reverted from src right after the build.
  Round 1's second load was cold too (gfWait 122.5 s; why the cache missed is not known), so both loads are cold.
  Observed on both: cur.x 412.32765112162855, stored tgt.x 412.33797776910365 (0.0103 px from cur), fresh x
  412.3274541525571 (= the warm loads' view.x, 1.97e-4 px from cur), converged() true, last updateCamera at
  frame 302, sim 2.858 s: the camera never ran again while the physics went from 2.86 s to 20 s.
  After `.snap()`: cur = fresh = 412.3274541525571; d_c1 vs r1_c1 0 px (the debug build draws as the plain
  one), d_c1_snap vs r1_w1 0 px, d_w1_snap vs r1_w1 0 px, d_c1 vs d_c1_snap 2458 px (the whole cold/warm diff, on
  one page, from the camera alone). d_c1_snap vs r1_w1 inputs: view and uMap equal; tex 2048x39 and 25x512
  still differ, programs be06ef0e / d1a28682 still only in warm: ruled out as pixel terms.
- Debug round 2 (observed): c2 cold (gfWait 104.0 s) is the same as c1: cur 412.32765112162855, stored tgt
  412.33797776910365, fresh 412.3274541525571, last updateCamera frame 302 at sim 2.858; snap -> fresh. w2 truly
  warm (gfWait 2.3 s, preSim 0.13): cur = stored = fresh = 412.3274541525571, fitRight 36.996446990966795, last
  updateCamera frame 102 at sim 20.0167 (the freeze time): the warm camera was still tracking at the freeze and
  landed on the frozen state's target.
- Mechanism (code, camera.ts): updateCamera recomputes fitTarget every 3rd frame (line 508) and snaps (K6-2,
  ~519-533) against that STORED target; converged() (~631) tests a FRESH target. With the knot still moving at
  sim 2.86 on the cold path (slow cold settle), the stored target was 0.0103 px from cur (no snap) while the
  fresh one was 2e-4 px from it (converged): CAMERA dropped and the frame loop never ran updateCamera again.
  The probe's stepping from preSim 6.86 to 20 moved the fit target by under 0.01 px, so converged() stayed true.
  Warm: the knot reaches sim 20 live, the camera tracks it and lands on target(20) at the freeze.
- Inferred, not tested: fixing only the snap (test it against a fresh target) still rests within 0.01 px of
  the target the camera last saw, so a target that later drifts by less than 0.01 px (here 2e-4 px from sim
  2.86 to 20) still leaves cold and warm apart. Exact agreement needs the camera to land on the CURRENT target
  whenever converged() passes (e.g. converged() copies the fresh target into fitTarget and fitCur when it is
  within the thresholds but not equal, then applyView()). Player-visible effect: none (2e-4 CSS px).
- Capture rule under test (`RESIZE=1`, plain build 9e3a0c92c, run `rs`): after the freeze, dispatch a window
  `resize` event: panel_wiring's listener calls fitToScreen() (fitCur = a fresh computeFitTarget()) and pushes
  GEOM | CAMERA; no hook, works on any build.
- 08:08-08:16 `run.ps1 -Out rs -Rounds 2 -Port 5977 -Dist $env:TEMP\k1715-prev\worktree-9e3a0c92c -Env
  "RESIZE=1 RB=0"` under the perf lock (observed): c1 cold 119.4 s, w1 warm 2.3 s, c2 cold 109.1 s, w2 warm
  2.5 s; view.x 412.3274541525571 on all four, mazeRight 1210.2241430699387 on all four. Pixels: c1 vs w1 0,
  c2 vs w2 0, c1 vs c2 0, w1 vs w2 0, c1 vs w2 0; rs_w1 vs r1_w1 (no resize) 0 (the resize changes nothing on a
  warm load); rs_c1 vs r1_c1 2458 px (the same diff). The capture rule closes the cold/warm diff: DONE.
