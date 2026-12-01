# K1643 s8 notes (what is established)

Tools (run from the worktree):
- `bench.ts <rootM> <rootC> [rounds] [frames] [only] [arms]`: full-sim A/B, hash of every frame's positions,
  zPos, emergent and violation rows (stricter than cull_bench's end-positions hash).
- `stats.ts <statsRoot> [frames]`: per-pass counts of the candidate walk (needs an instrumented copy of src
  under `stats/src`; not tracked).
- `capture.ts <capRoot> <outDir> [frames]`: records real passes (master + an argument recorder at the top of
  applySegmentCollision, under `cap/src`, untracked) to `out/cap_<link>.bin`.
- `pmicro.mjs <outDir> <rootM> <rootC> [rounds] [only] [arms]`: applySegmentCollision alone in plain Node on the
  recorded passes; checks every pass bit-identical, times only the calls; `arms=M` for `--cpu-prof`.
- `lines.mjs <cpuprofile> <compiled.mjs>`: a profile's ticks by line.
- `micro.ts`: the same as pmicro but under Vite (slower start).

Master copy: `git archive 61f4a451b src` into `master/` (untracked).

Per pass on master (40 frames from the load, 48 passes a frame):

| link | n | cells | entries | j<=i | junction | chain-adj | rejX | rejY | solves |
|---|---|---|---|---|---|---|---|---|---|
| A | 3014 | 26157 | 201230 | 102110 | 1624 | 5127 | 52759 | 24776 | 14833 |
| D | 2975 | 26068 | 85485 | 44233 | 1664 | 5017 | 18713 | 10163 | 5695 |
| L | 2942 | 25934 | 55906 | 29424 | 1497 | 4909 | 11541 | 5704 | 2830 |

Line profile of master on A (pmicro, 6 rounds): the AABB reject's two max/min lines are 24 % of the function,
the entry loop and j load 14 %, junction/chain filters 9 %, the position loads for the reject 6 %; the solve and
everything after it about 40 %.

The change (forces.ts, applySegmentCollision + module-level helpers walk, refreshSegBox, afterPush, buildPrev):
per-entry segment boxes and per-cell unions (cell skip + per-k box test from a Float32Array), per-cell cursors
past j <= i, boxes refreshed after every push for segments the walk can still read (start > i; prev CSR built
lazily), and a separating-line reject before the solve. All pure rejects of pairs with 2D distance >= minDist.

| version | pmicro pass C/M A / D / L | cull_bench step C/M A / D / L |
|---|---|---|
| v1 824fce8ee | 0.788 / 0.707 / 0.820 | 0.860 / 0.789 / 0.774 (bench.ts) |
| v3 004dc1dce | 0.693 / 0.650 / 0.708 | 0.731 / 0.750 / 0.801, bit-identical; bench.ts 0.759 / 0.748 / 0.801 |

Counts per pass on A at v3 (`count.mjs`): cells visited 20248, k 58462, box-passed 21556, solves 14832, floor
1621, far2d 1041 (6561 before the line reject), far3d 5864, refreshes 11481.

Browser drags: `serve.ps1` builds + serves master on 5852 and the candidate on 5853 (5850-5851 held by K1650's
previews), `t8a.txt` (A B B A on A and D), `t8b.txt` (master-master control), summary `sum6.ps1` and
`drag_ab.ps1`. Run 06:50-06:59 on 2026-12-01, one lock hold (61f4a451b vs 004dc1dce, warm profile):

| maze | master m1 / m2 | yours s1 / s2 | yours/master | control c1..c4 | control 2,3 / 1,4 |
|---|---|---|---|---|---|
| A sub/s | 58.8 / 58.4 | 80.6 / 80.1 | 1.371 (+37.1 %) | 59.1 60.4 60.0 59.8 | 1.013 |
| D sub/s | 105.2 / 106.6 | 117.7 / 118.1 | 1.113 (+11.3 %) | 106.2 106.0 106.2 106.2 | 0.999 |

Worker physics ms per second: A 983-988 in every run (still saturated); D master 969-972, yours 821-823 (D now
runs at about real time, 118 substeps a second, and the worker idles 18 %). Main-thread busy, gf times and
installs a second unchanged within noise.

Exactness: a pair whose 2D closest distance >= minDist has no side effects; skipping more of those is exact,
adding a pair today's walk does not visit is not, and the surviving pairs must keep today's order
(i ascending; ox -1..1 outer, oy -1..1 inner from i's CURRENT cell; ascending j within a cell, j > i).
