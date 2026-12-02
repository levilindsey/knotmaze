# K1643 stage 9 notes (what is established)

Brief: `docs/design/K1643_s9_brief.md`. Worktree `.claude/worktrees/k1643-s9`, branch `k1643-s9` from 40d068d2d.

## Tools
- `prof.mjs <profile> [top] [root=step]`: self/inclusive time by function as % of the step.
- `regions.mjs <profile> <compiled.mjs> "name:a-b,..." [fn]`: one function's line ticks by region.
- `count3d.mjs <outDir> [A,D,L] [compiled]`: of the pairs reaching the 3D solve, how many end far and how
  many an exact bound before the solve catches (z gap, z + box gaps, 3D line-line distance).
- s8's `bench.ts`, `pmicro.mjs`, `count.mjs` (in `.claude/probes/K1643s8/`) and the captures
  `out/cap_{A,D,L}.bin` (copied from s8; physics is bit-identical since, so still valid).

## Profile on master (A, bench.ts arm M, under the profiler)
- Step: applySegmentCollision 78.6 % inclusive (self 66.0, afterPush 11.4 incl, refreshSegBox 4.0,
  buildGrid 1.7), applyRepulsion 13.0, updatePassCover 1.5, applyDistanceConstraints 1.3, substep 1.6,
  addWindow 1.1, rest small.
- Pass (pmicro A, 2.41 ms): afterPush+refresh+buildPrev ~11 %, setup boxes 4.8, i loop + cells 16.6,
  entries + filters 19.4, loads + line reject + 2D solve 16.1, proper + collector 2.8, q/d2d/sin 3.2,
  floor 8.2, 3D solve 13.1, 3D push 2.2, buildGrid 1.3.

## 3D solve: far pairs per pass (count3d, master)
| | reach 3D | end far | z gap | z+box gaps | line-line | ll or z+box |
|---|---|---|---|---|---|---|
| A | 8270 | 5864 | 394 | 903 | 3471 | 3974 |
| D | 3300 | 3055 | 641 | 776 | 2845 | 2908 |
| L | 1806 | 1783 | 1131 | 1150 | 1735 | 1760 |
No pair any bound flags ever ends near (BAD = 0). The z gap alone (the brief's depth check) is small on A;
the 3D line-line distance (|w . (e1 x e2)| / |e1 x e2|, guarded to sin > 1e-3) catches 59 %.

## Slack boxes (lazy box refresh), in forces.ts
Stored boxes refresh only once a particle's summed |push| passes 0.49 slack (slack = 0.05 minDist); the
cell and entry rejects widen by slack, and an entry inside the widened gap but outside gapMax on its stored
box is re-tested on its current box (the band recheck). Bit-identical. pmicro: A 0.970, D 1.028, L 1.008:
refreshes 11481 -> 3460 a pass on A, but the band costs most of it back. Small.

## applyRepulsion (13 % of the step on A), in forces.ts
Per call on A: 82511 entries visited, 39761 with j > i, 28787 past the topology filters, 4132 near.
Per-cell cursor past j <= i, i's topology and position hoisted (position re-read after a push), and the
planar distance rejects first (dxy >= minDist^2 implies dxy + dz^2 >= minDist^2 in floats). Exact.
bench.ts (3 rounds, slack boxes + repulsion): A 0.948, D 0.954, L 0.973, every frame bit-identical.

## The 3D line-line bound, and repulsion's planar test first
Before the 3D solve: skip when |w . (e1 x e2)|^2 > gapMax^2 |e1 x e2|^2 (lines within sin 1e-3 of parallel
take the solve). pmicro A 0.936, D 0.946, L 0.964, every pass bit-identical. In applyRepulsion the planar
distance test now runs before the topology filters (all side-effect free, so order is free).
bench.ts 3 rounds: A 0.898, D 0.942, L 0.949, every frame bit-identical.
Full-step profile on A (C): collision 78.1 % incl (settleBoxes 3.9, afterPush 3.7), repulsion 12.3.
cull_bench 3 40 (69b2d6e49 vs master): A 0.920 (M 131.05, C 120.59 ms), D 0.933, L 0.946, bit-identical.

## More tools (s9)
- `rcap.ps1` captures applyRepulsion's inputs (out/rcap_<link>.bin); `rmicro.mjs` times it alone and checks
  bit-identity (rounds 0 = exactness only). Repulsion of 69b2d6e49 vs master: A 0.80, D 0.79, L 0.82.
- `count2d.mjs`: pairs reaching the 2D solve that end 2D-far, and how many along-axis slab bounds would catch:
  A 9320 reach, 1049 far, 646 caught (BAD 0). Too few to pay for the test: not done.

## Tried and dropped (all exact)
- Per-cell boxes in applyRepulsion (its cells are minDist wide): A 1.107, slower.
- Expanded i box (bounds +-gapBox precomputed, cell test before the cursor): pmicro A 0.998, D 1.032,
  L 1.032 against the head-vs-head control below: nothing. Saved as out/forces_xbox_unroll.ts.txt.

## pmicro's C arm reads slow on D and L
Head against head (identical code): A 0.996, D 1.025, L 1.048. Read pmicro ratios against that control, or
use cull_bench for the verdict.

## Kept after 69b2d6e49
- BOX_SLACK 0.05 -> 0.1 (sweep 0.08 / 0.1 / 0.15 / 0.2: 0.1 best; pmicro vs head A 0.976, D 0.986, L 0.998).
- The floor's cover loops index i/i2/j/j2 directly instead of allocating `[i, i2, j, j2]` per pair
  (pmicro vs head A 1.001, D 0.979, L 1.001: neutral to positive, no allocation).

## Also dropped
- applyRepulsion streaming entry-order copies of x and y (kept equal through every push): bit-identical, rmicro
  A 1.021, D 1.034, L 1.026 against a same-code control of 0.996 / 1.002 / 0.995: slower.

## Final numbers (1ca9ddd0e vs master 40d068d2d)
- cull_bench 5 40: A 0.916 (M 131.23, C 120.21 ms), D 0.943, L 0.957, positions bit-identical. (A 3-round run
  read A 0.865, with a noisy third round; 69b2d6e49 read 0.920.)
- Browser drags (`drags.ps1`: serve.ps1 + K1643's run.ps1 on t9a.txt / t9b.txt + drag_ab.ps1, one lock hold,
  07:48-07:56, warm profile K1643/prof/warm): A master 78.4 / 79.7, yours 84.9 / 86.2 substeps a second
  (+8.2 %), control c1..c4 81.6 81.2 82.3 82.0 (slots 2,3 / 1,4 0.999). Master read 3 % higher in the control
  batch than in the A/B batch, so against the control's master the gain is +4.5 %. D 117.8-118.0 on both
  (real time, capped).
- Step split on A (profile of 69b2d6e49 + slack boxes): collision 77.4 % inclusive (own loop ~72, settleBoxes
  3.8, buildGrid 2.1), repulsion 12.3, substep 2.3, updatePassCover 1.7, applyDistanceConstraints 1.6.
