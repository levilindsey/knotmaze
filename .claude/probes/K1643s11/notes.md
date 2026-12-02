# K1643 s11 notes (measurement only; nothing lands)

Branch `k1643-s11` from origin/master 7cecb8435. Started 08:23:30, cap 10:23:30.

## Tools
- `gen.mjs <masterForces> <outForces> [default]`: writes the branch's
  `src/physics/forces.ts` = master + a probe-only switch at the top of
  `applySegmentCollision` (read from `globalThis.__k1643s11`, else env
  `K1643S11`, else the default). Schemes:
  - `none`: master, unchanged.
  - `list,k=K,m=M`: a candidate pair list built in master's walk order at
    build positions with the box gap widened by M*minDist, rebuilt every K
    substeps (4K passes); each pass re-tests each pair's boxes exactly on
    current positions, then runs master's solve body verbatim (minus
    afterPush/iBox refresh, which only feed the grid walk's rejects).
  - `skin,m=M[,k=K]`: the same list, rebuilt when any coordinate moved more
    than M*minDist/2 since the build (k=0: no forced rebuild).
  - `grid,k=K`: master's walk with the grid itself kept for K substeps.
- Master copy for A/B: `.claude/probes/K1643s11/master/src` (untracked,
  `git archive origin/master src`).
- `settle.ts <rootM> <rootC> <A,D,L> <maxSim> <scheme...>`: 40 frames +
  on to the sleep gate; drift vs master (40 f and rest), sleep sim time,
  determinism (`x2` suffix), list stats.

## Options (gen.mjs, 08:45)
- `f=1`: the build also applies master's separating-line reject at the widened gap (list ~1/3 shorter on A).
- `c=1`: build cells sized to the widened gap + 2 maxLen (complete); c=0 = master's cells.
- skin with f=1 uses lim = widen/(2 sqrt2) (Euclidean bound), else widen/2 per axis.

## Established (settle.ts, timings unlocked and noisy; drift exact)
- `none` hashes equal master's every frame: the switch is verbatim.
- Every scheme is deterministic (x2 runs: same hashes).
- Chaos control (master, positions nudged at load): A jit 1e-6 -> max 0.0007, 1e-4 -> 0.008 (sleeps 6.9 like
  master). D 1e-4 -> 0.042; L 1e-6 -> 0.023. So A is NOT chaotic to tiny nudges: the schemes' 0.24-0.6 on A are
  the Gauss-Seidel ORDER (and pair set) changing the outcome, not noise.
- Segments get long during the load (maxSegLen A 1.12, D 0.98, L 1.03), past what master's 3x3 walk covers
  (needs minDist + 2 maxLen <= cellSize): master itself skips some close pairs then. c=1 finds them and on A
  that alone (list rebuilt every pass) kept A from sleeping within 40 s.
- grid,k=2/4 (cached grid): no gain (A 1.33/1.09, D 0.78/1.02 unlocked), and the grid build is only 2.1 % of
  the step: dropped.
- A sleep is fragile: several reorders never slept in 40 s (list k=0.25 m=0 c=1, list k=1 m=0.25 f=1 c=1,
  skin m=0.25 c=1).
- Tests: every scheme fails byte_identity (pin, both goldens). list k=1 m=0.25 and skin m=0.25 (c=0) also fail
  quiescence's wound window (worst 0.187 / 0.120 vs < 0.07): behaviour or late transient, wound.ts tells which.
  CORRECTION: that skin m=0.25 test run used the c=1-equivalent code of the time (tests rerun below).

## Drift matrix (out/drift4.txt, drift5.txt; C/M unlocked, drift exact; max/p99 = position diff vs master at rest)
| scheme | A C/M | A max/p99 | A sleep | D C/M | D max/p99 | L C/M | L max/p99 (zmax) |
| list k.25 m0 (order floor) | 1.35 | 0.262 / 0.05 | 6.9 | 1.23 | 0.029 / 0.012 | 1.27 | 0 / 0 |
| list k1 m.25 | 0.98 | 0.236 | 7.0 | 0.77 | 0.023 / 0.014 | 0.77 | 0.004 |
| list k1 m.25 f1 | 0.92 | 0.236 | 7.3 | 0.75 | 0.485 / 0.047 (sleep 5.5) | 0.84 | 0.004 |
| list k2 m.2 f1 | 0.79 | 0.253 / 0.126 | 7.1 | 0.67 | 0.487 / 0.046 | 0.68 | 0.712 / 0.124 (0.28) |
| list k4 m.4 f1 | 0.86 | 0.235 / 0.095 | 7.2 | 0.65 | 0.490 / 0.048 | 0.70 | 1.217 / 0.259 (1.92: a z flip) |
| skin m.8 k0 f1 | 0.84-0.90 | 0.16 / 0.038 | 6.7 | 0.65-0.77 | 0.022 / 0.010 | 0.68-0.73 | 0.028 / 0.010 |
| skin m.8 k0 f1 c1 | 0.94 | 0.80 | 7.6 | 0.74 | 0.488 / 0.089 (5.5) | 0.78 | 0.031 / 0.015 |
Master sleeps A 6.9, D 5.0, L 5.0. Every scheme deterministic (x2 hashes equal).
- f=1 without a movement check (list) is unsafe: D 0.49 and L up to 1.2 with a z flip (a pair the build's
  separating-line test dropped closes within the K substeps). skin's Euclidean lim keeps f=1 safe (D 0.02).
- r=1 (i's box cached over its run, refreshed after pushes like master): not faster (A 0.88 vs 0.84 unlocked)
  and not bit-equal to r=0 on A/D (L equal): r=0 re-reads i's box per pair, so a position write without a
  refresh (z-only or unrefreshed branch) is seen differently. Dropped.

## Wound (out/wound1.txt: quiescence test 2's scene run 240 s; test window 120-130 s, worst < 0.07)
| scheme | test window | per-10 s worst after 60 s |
| none | 0.001 pass | 0.001-0.009 (quiet) |
| list k1 m.25 | 0.187 FAIL | 0.17-0.33 (never quiet) |
| list k2 m.2 f1 | 0.003 pass | 0.001-0.004, one 0.08-0.09 burst at 90-120 s |
| list k4 m.4 f1 | 0.048 pass | a constant 0.048 from 40 s on: a standing oscillation, never sleeps (passes only the window) |
| skin m.8 k0 f1 | 0.091 FAIL | 0.004-0.10 (never quiet) |
| skin m.8 k0 f1 c1 | 0.015 pass | 0.003-0.028 (at the sleep eps 1.5e-2) |
The realistic drag re-sleeps at frame 45 under every scheme.

## The wound test is a chaotic pin (out/wound_jit_*.txt, ensemble1.txt; wound.ts "<scheme>~<eps>~<salt>")
Master nudged by 1e-6 (every coordinate +-5e-7 after the 1200-step settle) FAILS test 2's window on salt 1
(0.120, a standing 0.12 oscillation through 130 s); 1e-5 / 1e-4 nudges pass at 0.025 / 0.055 but stay loud.
So un-nudged master's 0.001 is one lucky trajectory: any physics change re-rolls test 2. Judge a scheme by an
ensemble. Window worst over 7 runs (un-nudged + 6 salts at 1e-6, 135 s):
| master | 0.001 0.120F 0.002 0.008 0.016 0.016 0.003 | 1/7 fail, median 0.008 |
| skin m.8 k0 f1 | 0.091F 0.077F 0.032 0.031 0.010 0.077F 0.118F | 4/7 fail, median 0.077 |
| list k2 m.2 f1 | 0.003 0.004 0.103F 0.114F 0.014 0.013 0.048 | 2/7 fail, median 0.014 |
skin c=0 is louder after violent play than master (ranks nearly disjoint). Likely cause (inferred, not tested):
c=0 keeps master's cells, so a pair whose starts sit two cells apart at the build is missing from the list for
as long as the skin holds, while master's walk finds it once a start crosses a cell; k=0 never forces a rebuild,
and after the wound motions stay under lim. skin c=1 (complete) is quiet after the wound (0.015) but changes the
pair set beyond master's and A's load outcome (max 0.80, sleep 7.6).

## f=2 (exact segment distance at the build, skin only)
Bit-identical to f=1 on A, D, L (same hashes; drift6.txt): it drops only pairs the body would reject. A's list
34.1k vs 37.8k pairs/build. Tighter skins (drift7.txt, f=2): m=0.5 A max 0.163 p99 0.024, sleeps 6.9; D 0.023;
L 0.0035 but L rebuilds 1085 times (lim scales with L's small minDist: L C/M 0.97). m=0.6 similar (L 0.90).

## w (absolute widen floor) and c=2/c=3 (master's exact candidate set), 09:00-09:17
- `w=W`: widen = max(m*minDist, W). w=0.3 leaves A and D as m=0.5 and gives L (minDist 0.39) m~0.77: L 91 builds.
- `c=2`: the build keeps every pair whose starts master's cells (cs = max(1, 2 minDist)) could make adjacent before
  the skin breaks (|d| < 2cs + 2lim per axis, 3x3 walk on cells of that size); each pass recomputes master's cells
  (buildGrid's minX/minY, same floors) and keeps only cell-adjacent pairs = master's exact candidate set.
  But the list order is the big cells' walk order: A 0.787 (z 1.13), sleep 7.2; D 0.27 (z 0.81). ORDER, not the
  pair set, moves A's outcome.
- `c=3`: c=2 with each i's pairs sorted into master's walk order at the build (j's master cell ox, oy around i's,
  then j; out-of-range cells last). Faithful: A 0.238 / 0.037, D 0.015, L 0.0027, sleeps 6.9 / 5.0 / 5.0, det.
| scheme (all skin m.5 k0 f2 w.3) | drift A / D / L (max) | sleep | wound ensemble (7 runs, window worst) | fails |
| c=0 | 0.163 / 0.023 / 0.0027 | = master | 0.064 0.017 0.014 0.087F 0.111F 0.060 0.015, median 0.060 | 2/7 |
| c=3 | 0.238 / 0.015 / 0.0027 | = master | 0.002 0.029 0.041 0.041 0.005 0.043 0.006, median 0.029 | 0/7 |
| master | 0 | 6.9 / 5.0 / 5.0 | 0.001 0.120F 0.002 0.008 0.016 0.016 0.003, median 0.008 | 1/7 |
c=0's standing oscillations (0.06-0.11 flat for 100 s) fit the missing-pair hypothesis; c=3 has none past 100 s.
Tests (tests_summary2/3.txt): c=0 w.3 and c=3 fail only byte_identity (2 pins); skin m.5 f2 without w and
skin m.8 f2 fail the wound test too; list k2 m.2 f1 only byte_identity.

## Locked step C/M (perf lock; time1.txt 08:57-09:03, time2.txt 09:14-09:17; K1643s8/bench.ts)
| scheme | A | D | L |
| none (control) | 0.991 / 0.999 | 1.010 / 0.995 | 1.006 / 0.995 |
| skin m.8 f2 | 0.790 | 0.641 | 0.636 |
| skin m.6 f2 | 0.774 | 0.602 | 0.886 |
| skin m.5 f2 | 0.726 | 0.579 | 0.913 |
| skin m.5 f2 w.3 (c=0) | 0.735 | 0.592 | 0.635 |
| skin m.5 f2 w.3 c=3 | 0.779 | 0.636 | 0.683 |
| skin m.8 f1 c=1 | 0.820 | 0.681 | 0.664 |
| list k2 m.2 f1 | 0.713 | 0.620 | 0.639 |
| list k1 m.25 | 0.878 | 0.760 | 0.737 |

## Browser drags (drags.ps1 under the perf lock, 09:18-09:29; out/drags1.txt, out/t11a, out/t11b)
Candidate 6b22ef125 = forces.ts default `skin,m=0.5,k=0,f=2,w=0.3` (c=0; locked A C/M 0.735 <= 0.75).
| link | master | candidate | gain | master-master control |
| A | 85.8 86.9 | 111.2 113.6 substeps/s | +30.2 % | +0.4 % |
| D | 118.1 118.2 | 118.1 118.1 | +0.0 % (already real time) | +0.0 % |
Shots at 20 s were void: phw=0's settle budget had A at sim 2.2 s (master and candidate; A sleeps at 6.9) and
master D at sim 3.0-3.2 (candidate D asleep at 5.0: its cheaper step settles sooner in wall). shots20/ kept;
shots.ps1 now waits A 90 s, D 45 s (out/shots2.txt).
c=3 candidate for its own drag: 3e1066b60 (default `skin,m=0.5,k=0,f=2,w=0.3,c=3`).
Settled shots (out/shots2.txt, out/shots_c0/; all six asleep: A sim 6.9, D 5.0; pixels changed = max channel diff > 8):
| link | candidate c=0 vs master | master vs master |
| A | 1.711 % (mean abs 0.584) | 0.004 % (the stamp corner) |
| D | 0.304 % (mean abs 0.070) | 0.021 % (the stamp corner) |
A's diff (A_diff_c.png): thread edges shifted by a fraction of a width over the top and right halves; the crop
A_crop_tr_m1_vs_c.png (the reddest region, side by side) shows the same crossings and the same look.

## c=3 in the browser (out/drags_c3.txt, out/t11a, out/t11b, out/shots; candidate 3e1066b60, 09:38-09:51)
A drag: master 86.9 86.9, c=3 97.1 96.3 substeps/s = +11.3 % (control -0.9 %); D +0.0 % (control -0.1 %).
Shots, all asleep (A sim 6.9, D 5.0): A 2.170 % (control 0.000 %), D 0.183 % (control 0.031 %).

## A fast drag in Node (dragcount.ts, perf lock 09:52-09:53, out/dragcount1.txt; 2 reps each)
A settled to sim 7.5, then a particle dragged round a radius-3 circle, two turns in 300 frames of 1/60 s (~7.5 world/s).
| scheme | drag ms (C/M) | builds per substep | pairs per build |
| none | 6143 (1.000) | - | - |
| skin m.5 f2 w.3 (c=0) | 5968 (0.972) | 1.09 | 24.2k |
| skin m.5 f2 w.3 c=3 | 8207 (1.336) | 1.17 | 24.4k |
On a fast drag the skin breaks every substep, so the whole list is rebuilt each substep: c=0's gain is gone and
c=3's costlier build (cells of 2cs + 2lim, the per-row sort, the per-pass cell recompute) makes it slower than master.
The brief's browser drag is gentler (c=0 +30 %, c=3 +11 %). The gain falls as drag speed rises, so it is smallest
where A is slowest.
