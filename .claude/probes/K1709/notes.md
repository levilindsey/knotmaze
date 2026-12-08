# K1709 stage 2 notes (same-chain collision by rest material)

Brief: `docs/design/K1709_s2_brief.md`. Started 2026-12-07 07:35:30 (stop by 09:35).

## Tools

- `grid.ps1`: K1698's grid runner with `-Root` and a temp folder per tag.
- `bar.ps1 -Root <checkout> -Tag <t>`: grid 1, grid 2 and the 83-seed load census
  (outputs in `out/`, untracked). Summaries: `pwsh .claude/probes/K1698/analyze.ps1 -Grid <jsonl>`
  and `-LoadMaster <a> -LoadNew <b>`.
- `pairs.ts <query> [T] [width] [chain]`: same-chain pairs the 2-slot skip lets through, with the
  material between their near ends (current arc, lattice rest) at sim T.
- Master baseline: a git archive of origin/master in `$env:TEMP\k1709_base` (node_modules is a
  junction: `.Delete()` it before removing the folder).

## Baseline (origin/master 5b3355acb, tag `base`)

- grid 1: n=81 awake=3 (?31 R3.5 F30, ?19 R3.5 F40, ?11 R3.5 F50), torn 13, median 3.37 s.
- grid 2: n=36 awake=0, median 3.37 s.
- load census: 83 jobs, 1 never slept (`?14&am=instant`).

## ?14 at sim 25 (master)

Fastest particle: chain 81 (open, 7 slots) slot 2, mv 0.018. Its slot-3 pairs:
1-4 lattice rest between near ends 0.559 (x shrink 0.90 = 0.50 < collisionDist 0.603: the floor can
only be met by stretching the chain, a pure fight); 2-5 rest 0.839 (0.76, policed, at 0.755 now).
Elsewhere the floor holds straight runs stretched past rest: c75 28-31 rest 0.354, arc 0.621;
c1 1-4 rest 0.559, arc 0.589.

## The gate (commit 0c691b96d)

`forces.ts` applySegmentCollision: after the 2-slot skip, a same-chain pair is skipped when the
lattice rest between its near ends, either way round, is under `sameChainRest` = collisionDist /
restScale (0.668 at tw .52 settled). `particle_system.ts` builds restAt / restSeg / restLoop from
chainRestCum (an open chain's seam counts `SEAM_REST` 1e6), after the topology and in
rebuildTopology. Tag `gate`.

| | master (`base`) | gate |
|---|---|---|
| grid 1 awake | 3 (?31 R3.5 F30, ?19 R3.5 F40, ?11 R3.5 F50) | 2, both new: ?31 R3 F40 (mv 0.099, riders 2, torn 1), ?37 R3.5 F40 (mv 0.0007, riders 5); the old 3 sleep |
| grid 1 torn / median / slowest | 13 / 3.37 s / 11.48 s | 13 / 3.37 s / 11.6 s |
| grid 2 awake / median / slowest | 0 / 3.37 / 10.92 s | 0 / 3.37 / 10.24 s |
| load census (83) | 1 never slept (?14) | ?14 sleeps at 5.0 s; 2 newly awake (?13, ?27 &am=instant); 17 first sleeps moved (?r 6.9 -> 20.9 s, ?1w 10.6 -> 5.0) |

Bar NOT met (newly awake on both the load census and grid 1).

## Attribution (same-state switches, `switch.ts`)

- `?27&am=instant`: gate IN the loop. Gate off at sim 25 -> sleeps 27.67; `offc:87@69-72` (only
  that chain's slot 69-72 pairs policed again) -> sleeps 27.6; controls `offc:87@0-40` and `offc:50`
  stay awake. The pair: open chain 87 (L75) 69-72, lattice rest between near ends 0.559 (~0.50
  settled) < cd 0.603, at dist 0.535, the tip by fused junction J152 (c50:18 / c87:74). Driven by
  bending (+0.16) and repulsion (+0.04) at the site.
- `?13&am=instant`: gate off at 25 stays awake: a pre-existing pump reached by divergence (c72:101
  by J41 c17:2 / c72:102, final collision +0.095 at the site).
- grid `?31 R3 F40`, `?37 R3.5 F40`: gate off at release + 10 s stay awake: pre-existing torn-pump
  and rider states reached by divergence.

## npm test / build

- `byte_identity.test.ts`: maze goldens "default" (`?7&gs=8`) and "fat" (USER_RECT_LINK) moved, all
  3 checkpoints; knot-mode goldens unchanged.
- `weld_anneal.test.ts` red: `?31&gs=6` R3 F50 slept at 10.57 s against the < 10 s guard.
- `npm run build` green.

## KINK EYES census (`eyes.ps1`, fresh settle, 35 jobs; base | gate)

| set | kinks | min hole | median p50 | < 0.8 | asleep |
|---|---|---|---|---|---|
| def | 152 / 152 | 0.812 / 0.815 | 1.219 / 1.22 | 0 / 0 | 8/8 / 8/8 |
| kdef (`mf=0`) | 156 / 156 | 1.096 / 1.096 | 1.22 / 1.22 | 0 / 0 | 8/8 |
| knot (19ven80) | 20 / 20 | 1.146 / 1.146 | 1.219 / 1.219 | 0 / 0 | 1/1 |
| links | 24 / 24 | 0.837 / 0.834 | 1.207 / 1.208 | 0 / 0 | 2/2 |
| t42 | 152 / 152 | 0.741 / 0.74 | 1.379 / 1.379 | 1 / 1 | 8/8 |
| t64 | 152 / 152 | 0.495 / 0.444 | 1.2 / 1.175 | 12 / 10 | 8/8 |

Holds: kink counts equal everywhere, < 0.8 counts equal or fewer. t64's worst eye moved 0.495 ->
0.444 (3zz2a1) while two others opened (1q2w3e 0.657 -> 0.899); t64 had 12 sub-0.8 eyes on master.

## Goldens at sleep (`golden_dump.ts`, in-thread, 0.04 s frames; base | gate)

| link | sleep | max disp | mean disp | > 0.25 w (rigid removed) |
|---|---|---|---|---|
| `?7&gs=8` (tw .52) | 5.0 / 5.0 s | 0.142 (0.27 w) | 0.0128 (0.025 w) | 2 of 561 |
| USER_RECT (tw .64) | 6.0 / 6.43 s | 3.32 (5.2 w) | 0.78 (1.21 w) | 444 of 557 |

Most moved: `?7` p171 (c0 slot 171, world 9.68, 5.87); USER_RECT p221 (c3 slot 39, world 1.31,
10.76). USER_RECT settles into a different shape (rotation removed: 1.45 deg, still 444 particles
past a quarter width). Pictures: `gshots.ps1` (out/shots/, untracked).

## Golden pictures (`gshots.ps1` + `gsheet.ps1`, perf lock held; 1600x900 dsf 1.5, worker host)

Sheets: `out/shots/g7_sheet.png`, `out/shots/gur_sheet.png` (master | gate at x1 halved, then x3 crops
at the base state's most-moved world point; untracked). Both builds slept (page sim 5.0 / 5.0 s and
6.0 / 6.4 s, as in Node), no context loss, no page errors.
- `?7&gs=8`: the same knot at x1; at x3 one strand near (9.7, 5.9) sits a little lower and a small
  kink eye below it opens differently.
- USER_RECT: a different settled layout at x1 (the start's corner and the left lobes rearranged, the
  fit view's scale 37.6 -> 36.2), so the x3 crop at a fixed world point shows different threads.

# Stage 2b (K1709_s2b_brief.md)

## Tools (s2b)
- `mask.ts <query> <T1> <T2> <mask1>` (env MASK0 default `all`, GEST=R:F): the gate masked per chain
  (`all`, `none`, `only:<c>,<a-b>`, `but:<c>,...`, `short:<X>` = gate only on chains whose whole rest,
  open chains without the seam, is under X), switched at T1, with the site pairs near the fastest
  particle at T1. `masks.ps1 -Root . -Jobs <file> [-Par N]` runs job lines
  `tag|query|T1|T2|mask1|MASK0|GEST-or-dash` into out/mask_<tag>.txt.
- `chains.ts <query> [c,c]`: chain totals in floors (sameChainRest), gated-class pairs per chain.
- `shots_s2b.ps1 -BaseRef <c> -NewRef <c> -GshotsArgs @{...}` (under perf_lock.ps1): both previews, one at a
  time (two together race each other's leftover sweep), then gshots.ps1 (`-Only gur`, `-GurPtsNew` = the new
  build's own crop points); `-Trace -TraceQuery <q>` runs `simtrace.mjs` (simTime, asleep, mv each second).
- `pairpick.ts <a.bin> <b.bin> <query>`: the particles most reshaped after the rigid fit, at their place in
  each state (the USER_RECT crop pair follows c0:27). `golden_dump.ts` takes env DT (frame dt).
- USER_RECT browser (phw=0): 6.0 / 6.2 asleep; one early short8 load sat awake at sim 4.1 / wall 41.9
  (`gur_short8_awake_x1.png`), cause not established; 4 later loads slept (traces `out/shots_s2b/trace_*`).

## What wakes ?27 under the stage-2 gate
c87 (open, L75, total 38.73 rest = 64 floors), pair 69-72 (d3, rest 0.559 < floor 0.60), dist 0.535,
0.80 rest from its end junction (J152). Gate off: sleeps 27.67; `but:87` from build: sleeps 5.0.

## Chains of the targets
- ?14: c81 open L7, total 3.48 (5.2 floors), pair 1-4 rest 0.559, both ends fused junctions (168/171).
  `only:81` from build sleeps 5.28; gate on at 25 from master's state sleeps 27.6.
- ?11 R3.5 F50: c1 open L9, total 3.43 (5.68 floors), gated pairs 1-4, 5-8; c0 L225 (215 floors) pair 0-3.
  Gate from release sleeps 5.77, at +10 sleeps 15.12 (a same-state repair). only:0 or only:1 each sleep it.
- `short:5`, `short:8`, `short:12` (rest units) from build: ?14 5.0-5.32, ?27 5.0, ?11 R3.5 F50 5.97/5.97/3.04.
- ?31 R3.5 F30 and ?19 R3.5 F40: master awake (mv 0.1437 / 0.0973); full gate from build sleeps
  (3.48 / 3.77) but from release and at +10 stays awake: NO same-state repair. `short:X` from build
  reproduces master (awake). Stage 2's "fix" of these two was trajectory divergence in the gesture.

## The rule (forces.ts, SHORT_CHAIN_FLOORS 8): the gate only on SHORT open chains
An open chain's under-floor same-chain pairs go unpoliced only when its whole rest (seam excluded) is
under 8 sameChainRest floors. Pumpers on master sit at 5.2-5.7 floors (?14 c81, ?11 R3.5 F50 c1); ?27's
c87 at 64. Closed chains never gated.

## Results (tag `short8`; outputs out/*_short8.*)
- Grids: grid1 and grid2 vs base: no case newly awake. ?11 R3.5 F50 sleeps (master awake).
  ?31 R3.5 F30 and ?19 R3.5 F40 awake as on master, bit-for-bit the same mv (0.1437 / 0.0973).
  ?31 R3 F50 (weld_anneal's recipe): 6.48 s, as base.
- Load census (83 seeds): no newly awake seed; ?14 sleeps 5.3 (master awake), ?27 5.0, ?13 5.0.
- KINK EYES: counts as base in every set (t64 min 0.495 -> 0.499, 12 under 0.8 both).
- npm test: 1 failed of 3324 - byte_identity "maze fingerprints", the `fat` (USER_RECT) entry only;
  weld_anneal green. Build green.
- Goldens at sleep (golden_dump.ts): ?7&gs=8 bit-identical (sleeps 5.0 both). USER_RECT sleeps 6.0 ->
  6.23, max disp 1.244 (1.94 w) at c0:27 (8.85, 1.93), mean 0.305 (0.48 w), 397 over a quarter width;
  rigid motion removed: rot -1.29 deg, max 1.18, 299 over.
- Switch tests (masks.ps1, jobs6): ?31 R3.5 F30 / ?19 R3.5 F40 with the full gate or none from release:
  awake, identical to master; full gate on from build at 0 too (from release). They are not gate states.

## Sites of the two survivors (site.ts at release +15, short8 = master state)
- ?31&gs=6 R3.5 F30: mv 0.1437 at c0:109/c0:105 (4.6, 4.2-4.5); riders c0:104 (0.19 deep), c0:105;
  torn X6 (over c0:151.1, under c0:39.4, sep 0.42, clampLag 1.27) and X20 (over c0:102.8, under
  c0:149.5, sep 0.39, lag 0.83). Same-chain pairs there sit at 52-96 floors of rest: no gate class.
  A torn-pair + rider standoff on one long closed chain (c0), the K13 loud-attractor shape.
- ?19&gs=6 R3.5 F40: mv 0.0973 (fastest c0:59 9.5e-3 at site time), riders c0:54 (0.089), c0:58; no
  torn crossing; c0:28-31 x c0:55-57 at dist 0.012-0.015 (rest 19-24 floors) and c0:32 x c1:28 (0.015):
  a three-thread squeeze, sub-width pairs held at the hard line.
