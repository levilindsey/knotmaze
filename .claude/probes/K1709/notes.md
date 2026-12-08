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

# Stage 3 (K1709_s3_brief.md): the two drags that never rest

## Tool (s3)
- `s3.ts` (`node scripts/run_node.mjs .claude/probes/K1709/s3.ts <query> <T1> <mode> [T2|NSUB]`, env GEST=R:F):
  `pairs` (per-pair work W = sum push.(v_in+v_out), floor #0 / capsule #1, env SITE R),
  `trace` (env KEY `c:s x c:s`, CW slot list: every push of one pair per substep, emergent rows, collector decisions),
  `sw:<a>;<b>` T2 (skip:<c>:<a>-<b>x<c>:<a>-<b>[:k], poff:<label>[@r], kick:<eps>, own, none -> sleptAt, mvEnd, riders).
  T1 0.04 = a fresh run. skip/log/coll need the throwaway forces.ts hooks (a hooked copy: out/s3/forces_hooked.ts.txt, untracked);
  `own` with env OWN0=1 needs the one-line `__s3own` hook in ownsIntersection (same copy). Never commit hooks.

## Mechanism (observed)
- ?31&gs=6 R3.5 F30, master: the site's work is the 2D floor of SAME-chain pairs c0:105xc0:109 (W +23, n 600/1200, dmin 0.017)
  and c0:104xc0:109 (+14); coupling work +0.35, so the torn X6/X20 couplings are not the pump.
  c0:105..109 is an undiagrammed 4-segment curl: 108->109 crosses 105->106 near vertex 109. Collector trace: that crossing
  IS a proper intersection (sin > 0.25) but is dropped as nearRegistered (within 0.8 of a registered contact) most substeps
  (105x108 at subs 0-1 true, 2-3 false; 105x109 true from sub 4). Without its emergent row its PassCover window is gone, and
  the floor pair 105->106 x 109->110 (closest point vertex 109, d2d ~0.02, par ~0.7, cover 0) pushes at HARD_SNAP + soft: a
  period-4 limit cycle.
- ?19&gs=6 R3.5 F40, master: c0:53xc0:57 floor (W +3.94, n 900/1200). Curl c0:54..57: 57->58 crosses 54->55 (row 54@0.45 x
  57@0.86) present 1 substep in 4; the floor pair 53->54 x 57->58 (vertex 54, dist 0.35-0.43, def 0.1-0.17) fires when absent.
- Same-state switches (T1 15, T2 45): skipping that floor pair sleeps both (?31 20.12, ?19 20.12); kick 0.001/0.01/0.03
  leaves both awake with identical mvEnd (0.1437, 0.0973): robust attractors.
- Inferred: the 0.8 contact radius stands in for "this intersection is that registered crossing's own", and catches a
  different crossing that happens to sit near a contact (X20's over pass c0:102.79 at ?31; X4's contact at ?19, ~0.69 away).
- Tried first: an EMERGENT COVER HOLD (a flickering row keeps its cover 12 substeps): ?19 slept (3.37), ?31 did not
  (mvEnd 0.0163, riders 1: the curl crossing stayed out of the collector > 12 substeps). Dropped.

## The fix (forces.ts ownsIntersection, particle_system.ts contactPass)
- The collector skips an intersection near a contact only when it is THAT crossing's own: one segment on each pass's
  chain, within CONTACT_OWN_CTRL 3 ctrl of the pass. Others are emergent rows like any (cover and render).
- Fresh (T1 0.04): ?19 sleeps 2.97 s after release, ?31 5.44, riders 0 (out/s3/clean_*.txt).
- Same-state (OWN0, T1 15): own -> ?19 17.60, ?31 18.37; control none -> awake, mvEnd 0.0973 / 0.1437 = master's.

## The single-crossing rule broke weld_anneal (?31 R3 F50 rests with X20 torn: slept 8.4, torn 1)
- `torn.ts <query> <R>:<F> [OWN0]` lists torn crossings (bound points > 0.3 apart at rest) and emergent rows near them.
  With the rule X20 (over c0:102.79 at 0.3 from its partner X6's under thread) rested torn beside a new emergent row:
  torn passes that SWAPPED partners make their intersection with the other crossing's thread, which the rule called foreign.
- Option A (a near-contact intersection is registered when each segment sits at a pass of ANY crossing within 0.8, union):
  weld 6.84 / torn 0, ?31 fresh 8.4, but ?19 same-state stayed awake (0.0973): the ?19 curl's two arms each sit by a pass of
  a DIFFERENT crossing, so the union called the curl registered.
- Option C (A, plus: a CURL - two segments of one chain at most 6 ctrl apart - is registered only when one segment is at each
  pass of one crossing, i.e. a registered kink): ?19 fresh 2.97 / same-state 17.6, ?31 same-state 20.4, weld 3.04 / torn 0,
  but ?31 FRESH stayed awake (mvEnd 0.1291): a new pump, the floor of c0:106 against c0:151/152 (X20's own threads).

## The second mechanism: PassCover slot overflow (observed, same-state switch)
- Cover trace (env COV in s3.ts): c0:106's 4 PassCover slots were full of emergent windows (86,87 = one curl crossing found by
  both its segments, 88, 89/90), so X20's over window (value 40; c0:105 has it at 0.68) never got a slot; c0:151/152 carry
  X20's under (41). Which windows got slots changed with the emergent rows' order as rows came and went, so the pair
  106 x 151/152's cover went on and off, the floor with it (dist 0.37-0.6, def to 0.15).
- Fix: `PASS_COVER_SLOTS` 8 (forces.ts, used by the pair test and particle_system's mark/alloc).
- Same-state switch (SLOT4=1 caps marks at 4 via a throwaway hook in mark, `slots` switch at T1 15): slots -> sleeps 17.6;
  control none -> awake, mvEnd 0.1291.
- 8 slots alone (ownership off throughout, OWN0): ?19 and ?31 fresh both awake (0.0973 / 0.1293): both changes are needed.
- 8 slots + Option C (tag S8C, `checks.ps1`): ?19 fresh 2.97, ?31 fresh 10.72, ?19 sw 17.6, ?31 sw 20.4, weld 3.33 / torn 0.

## The third mechanism: ?29&gs=6 R3 F50, made by the ownership rule (grid 1 under C + 8 slots, tag s3c8)
- Observed (s3.ts trace + same-state switch): a curl c4:24..28 at X33's over pass crosses itself and the crossing
  annihilates at a vertex every few substeps; under the rule it is an emergent row only while it exists, so its PassCover
  window and the floor beside it switch on and off with it (master hid it inside the 0.8 radius, never covered, never pumped).
- Fix (particle_system.ts updatePassCover, EMERGENT_HOLD 12): a vanished emergent row keeps its windows 12 substeps unless a
  live row of the same chains is back within 1.5 ctrl on both sides (EMERGENT_HOLD_MATCH); held rows in `heldRows`.
  ?29 fresh sleeps 3.04. HOLD0 / HOLDON / HOLDOFF switch it (hooks.ps1).

## Tools added (s3)
- `hooks.ps1 -On` also puts env switches in for runners that set no global: OWN0E (ownership off), SLOT4E (4 slots),
  HOLDON=<t> (hold off until sim t), HOLDOFF=<t> (hold off from sim t). `-Off` must print `S3HOOK lines now: 0 + 0`.
- `e64.ts <query> [T] [CAP]`: a load settle built and stepped exactly like scripts/fold_census.ts (the eyes census's sleep
  numbers reproduce: 18.267 / 5.033); at [T, T+1) it prints violation rows, the non-quiet frames (L: the largest SUBSTEP
  displacement, maxMove, settle, riders, frame max), top movers, emergent and held rows and crossings near the top mover.
  Env PHASEP=<p> (that particle's displacement per solver phase, by substep parity), PAIRP / SKIPP (floor and capsule pushes
  on pairs touching p / those pairs off from T; need hooks), OWNOFFAT / OWNONAT (ownership off from / until sim t).
  A first version built through fabricScene + InThreadHost did not reproduce the census (slept at 5 everywhere).

## Bar (tag s3h = Option C + 8 slots + hold, at 9684465f1; baseline short8 = stage 2b = master)
| check | short8 | s3h |
|---|---|---|
| ?19&gs=6 R3.5 F40 fresh | awake | sleeps 3.00 s after release, riders 0 |
| ?31&gs=6 R3.5 F30 fresh | awake | sleeps 5.73, riders 0 |
| ?29&gs=6 R3 F50 fresh | asleep | 3.04 (s3c8 had it awake) |
| weld_anneal ?31 R3 F50 (torn.ts) | 6.48 / torn 0 | 5.6 / torn 0 |
| grid 1 (81) | awake 2, torn 13, median 3.37, slowest 11.48 | awake 0, torn 7, median 3.37, slowest 9.92 |
| grid 2 (36) | awake 0, torn 0, median 3.37, slowest 10.92 | awake 0, torn 4, median 2.97, slowest 6.6 |
| load census (83) | - | newly awake 0; first sleep changed: ?1w&am=instant 7.8 -> 9.1 |
| KINK EYES (eyes.ps1) | def/kdef/knot/link/t42/t64 | identical counts and widths; sleep moved: t64_1q2w3e 5.033 -> 18.267 |
| npm test | - | 265 files passed, 3318 tests, goldens (byte_identity) unmoved |
| weld_anneal.test.ts | - | green, guard unmoved |
| npm run build | - | green |

## The fourth: eyes row t64_1q2w3e (`?1q2w3e.J&tw=.64&am=instant&snd=none`) sleeps at 18.27, master 5.03 (residual)
- Class runs (e64, fresh): 8 slots alone 5.033; ownership alone (SLOT4E, HOLDON=999) 18.267; hold alone (OWN0E, SLOT4E)
  18.2; all three 18.267.
- Same-state switches: master's state with ownership switched on at 3 or 4.5 -> 5.033, with the hold on at 3 or 4.5 -> 5.033
  (neither wakes master's state). Under s3h at 6: ownership off -> 18.583, hold off -> 18.267, BOTH off -> 9.45 (3.45 s
  later); ownership-only with ownership off at 6 -> 9.45; hold-only with the hold off at 6/8/12 -> ~3.1 s later.
  Either one alone keeps it awake.
- Observed (s3h and ownership-only at 6..7): no violation rows, riders 0, settle done; maxMove pinned at 0.101 every frame,
  from ONE particle, c89:234, moving (0.101, 0.068) every substep while frame-to-frame motion everywhere is 1e-4..3e-4: a
  period-2 cycle. c89:234 is X356's over pass (over c89:234.00, under c89:244.05, a same-chain crossing); the emergent
  row c89:234.09 x c89:240.88 (a curl of X356's own loop crossing X356's over arm, 6.8 ctrl apart) sits there.
  Per-phase displacement of c89:234 (PHASEP, mean per substep, even | odd substep): slide+transversality
  (+0.101, +0.081) | (-0.083, -0.033); structural (-0.063, -0.054) | (-0.038, -0.036); coupling (+0.001, +0.001) |
  (+0.183, +0.118); fairing (-0.074, -0.042) | (-0.104, -0.062); collision, bending, final collision 0 in both.
  Skipping every floor/capsule pair touching it from 6 (SKIPP) changes nothing: collision does no work on it.
- Inferred, untested: the curl row's PassCover window (live under the ownership rule, held under the hold; master never
  makes the row, the 0.8 radius hides it) exempts the floor between X356's over arm and its own loop arm; without that
  floor term X356's slide and coupling settle into a period-2 standoff that frame positions do not show but the gate's
  per-substep maxMove does. Next: same-state, cover that one row off only (a per-row cover switch), and read whether the
  floor then does work at c89:234 (s3.ts pairs at that site).

## Stage 3b (2026-12-07, branch k1709-s3b)

Tools: `rowlog.mjs` (Node preload: covered rows by chain:ctrl and their time span; ROWLOG_AT prints the crossings on
a row's chains), `tornshot.mjs` (x3 crops of a Node rest's torn crossings on the real page), `cmp.ps1` (two bar.ps1
runs: awake, torn, load first sleeps). hooks.ps1 -On adds the row hook with `ps` as its sixth argument. Env switches
while hooks are in: LAG0E (clamp-lag reach off), HOWN0E (own rows held again), plus OWN0E, SLOT4E, HOLDOFF/HOLDON.
cmp.ps1's reader was a function named `Rd`, the alias of Remove-Item: each run deleted the jsonl files it read (s2's
grid1/grid2/load_short8 included); renamed to Read-Jsonl, and s2's master outputs regenerated from its checkout.

Leftover 1, the eyes row `?1q2w3e.J&tw=.64&am=instant` (stage 3: 18.27 s; master 5.03).
- Observed: X356 is a kink on open chain 89 (its passes are chain-order neighbours). Its under pass c89:244.05 rides
  with clamp lag 3.05 (the eye ratchet holds it short of the intersection). Its own intersection, the row
  c89:234.04 x c89:240.41, sits 3.5 ctrl from the under pass: beyond CONTACT_OWN_CTRL 3, so the collector took it as
  foreign and covered it. Cover of that one row off (per-row switch, same run): asleep at 9.27. Reach + clamp lag
  alone: 18.2 (the arms intersect intermittently 1.25 from the contact, over 0.8, so they are collected, and
  EMERGENT_HOLD keeps the cover through each gap). Reach + lag and the kink's own rows unheld: 5.033.
- Unheld own rows at every crossing (candidate own1) woke grid 1 ?23 R3.5 F30, ?13 R3.5 F40, ?23 R3.5 F50; kinks only
  (kink1, the change) woke none.

Leftover 2, grid 2 torn at rest (master 0, stage 3: 4, the change: 5: ?41 F30 X4, ?47 F40 X4 X8 X9, ?47 F50 X18).
- Same-state: from each torn rest, master's rules (own0;slot4;hold0, RESTSW in torn.ts) re-sleep with the same
  tears (X4 0.74; X4 0.49, X8 0.36, X9 0.48; X18 0.33): none of stage 3's parts holds them.
- Each exists on master at a nearby gesture (master checkout, torn_s3b.ts; out/s3b/m*_, x18m/x18_hits.txt):
  ?41 X4 (c0 x c5:121) at R3.5 F35; ?47 X4 + X8 at R3.5 F41/F48/F60, R3.2 F54, R3.6 F49; X9 at R3.4 F40, R3.5 F49/F65,
  R3.9 F50; X18 (c3:8.96 x c1:74.00, d 0.33, the same rest to two decimals) at R3.8 F54 and R4 F46.
- Whole-run switches only move the path: for X18, lag0, slot4 or hold0 each remove it, own0 trades it for X4, hown0
  and kink0 keep it.
- All five show at x3 (crops/t_*_X*_x3.png): ?41 X4 an off-centre cut (a fade short of the over thread on one side,
  a hard end on the other); ?47 X4 a merged tan T with hard cuts; X8 a stepped green notch; X9 an off-centre cut; X18
  two greens merged with no gap.

Leftover 3, `?1w&am=instant` first sleep (master 7.8, stage 3 9.1, the change 9.1).
- Observed: own0 alone gives 7.8, slot4 9.1, hold0 8.5: the ownership rule moves it. ROWLOG: stage 3 covers
  c40:31..34 x c53:0 (c40:33 x c53:0 344 substeps over 6.21-9.19 s); master's rule covers only c40:20 x c40:32/33
  (16 substeps). At 7.0 s the row is c40:33.29 x c53:0.36, by X171 (o c40:17.04 lag 3.40, u c40:33.91 lag 0.66),
  X172 (o c40:31.20, u c40:22.52), X173 (o c53:5.04, u c40:40.96).
- Inferred: chain 53's end lies across c40 within 0.8 of X171's contact but belongs to no crossing there, so stage 3
  collects and covers it where master dropped it, the floor there is exempt, and the end rides until about 9.1 s. Not
  leftover 1's mechanism (a crossing's own row out of reach by clamp lag), so not fixed.

Bar (Node): eyes 5.033; ?19 F40 3.0; ?31 F30 5.73; grid 1 awake 0 (master 2), torn 9 (master 13, stage 3 7); grid 2
awake 0, torn 5 (all shown on master); load 83 awake 0, newly 0 (first sleep moved over 1 s against master: L_1w
7.8->9.1, L_2gozcj 21.3->22.7); KINK EYES counts equal master's on all six sets.
- Final commit 769f2edaa re-run (bar.ps1 -Tag final, out/s3b/cmp_final*.txt): identical to the kink1 run; eyes 5.033;
  npm test 265 files green (weld_anneal and byte_identity among them), build green.
