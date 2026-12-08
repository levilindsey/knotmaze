# K1718 notes (claude agent, branch k1718-cam, worktree .claude/worktrees/k1718-cam)

Started 2026-12-07 08:18:47.

## Step 1 (08:20-08:23)
- src/app/camera.ts converged(), fit branch: when the test passes and fitCur or the stored fitTarget is not
  bit-equal to the fresh target, computeFitTarget() (the real one: fitTarget + fitRight), fitCur = fitTarget,
  applyView(). Returns the same boolean as before, so no frame changes; at rest nothing is written.
- test/app/camera_rest.test.ts: drives createCamera in Node on a fake ring of particles the way frame_loop does
  (updateCamera only while the last poll said not converged). Passes with the fix; on master's camera.ts 2 of 3
  fail (settle: fitCur.x 637.29838 vs a fresh fit's 637.30159; a 2e-4 px shift of a resting knot: not followed).
- K1715 tools brought over from k1715-diag 35a1a2654 (git checkout of .claude/probes/K1715).

## Checks (08:23-08:28)
- npm test: 265 files passed, 2 skipped; 3318 tests passed, 9 skipped (157.8 s). npm run build: green.
- Previews: $env:TEMP\k1718-prev\f11abe0fa (master), worktree-<sha> (branch).

## Step 2 tools
- shots.mjs (K1715's + links L, S4; SEQ env = the loads of each round's browser in order; RB off by
  default), run.ps1 (port 5985, root $env:TEMP\k1718-prev, -Dist serves another build), pair.mjs (view
  bit-equality, hash, sim, gfWait, then px; REFUSED across two views unless ANYVIEW=1).

## Step 3 (08:28-08:31)
- .claude/probes/view_gate.mjs viewGate(a, b): null when __knotView() x/y/s are bit-equal, else the reason.
- K1139 lighton/stills.mjs: PAIR line says REFUSED (no px) across two views. K1482 cap.mjs: records each
  load's view (sites json, views.json) and prints the gf-vs-today verdict. K1544 repro.mjs: each load vs
  load 1 (log + viewVsLoad1 in the json); analyze.py gives no px numbers for a pair whose views differ.
- probes.md: one VIEW GATE line after the K1544 lines.

## Step 2 (08:42-09:07, under the perf lock; waited 08:27-08:42 on K1456 s1b's lock)
Recipe: shots.mjs, 1600x900 DSF 2, phw=0 fw=0 rp=gf gfh=1, freeze at sim 20.0167, clocks pinned, view still.
Each round a NEW profile: A_4 cold (gf compile), then A_4, L, S4 warm in the same browser. No resize.
- Branch (worktree-01134ff55), 2 rounds: A_4 cold vs warm 0 px both rounds (gfWait 119.6 / 89.6 s cold,
  1.9 s warm), views bit-equal x 412.3274541525571 y 61.79675291997904 s 21.56684638155116. Across rounds:
  c1 vs c2, w1 vs w2, L w1 vs w2, S4 w1 vs w2 all 0 px, views bit-equal.
- Master (f11abe0fa), 1 round: A_4 cold vs warm 2,458 px max 7 (bbox 784,118-2413,1689), x
  412.32765112162855 vs 412.3274541525571 (K1715 reproduced; pair.mjs ANYVIEW=1).
- Branch warm vs master warm: A_4 0 px, L (hash 81a10242, x 406.10928969565566) 0 px, S4 (hash 1901408c,
  x 414.6361254203686) 0 px, views bit-equal. Branch cold vs master warm on A_4: 0 px. The fix moves no
  pixel against master on a warm load.
- Cleanup: servers stopped, no Chrome left, $env:TEMP\k1718-prev and k1718-prof removed (no junctions in them).
