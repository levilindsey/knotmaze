# K1643 stage 14 notes (spline sampling on main)

Brief: docs/design/K1643_s14_brief.md. Branch k1643-s14.

## Readers (observed, grep of chainSamples under src/)
Under rp=gf the main-thread samples (ribbon_renderer chainSamples) are read by
gf_app (positions/dyn/fx tables, markers, rim, channel install), gf_look
(position tables, gap window, fans), gf_explore, gf_inherit, gf_reveal,
field_b_app, label_app, samp_table, scene_export_hook, and the renderer's own
gap/joinery/hit-test paths. Nothing can be skipped while flow moves every
control every frame; the lever is cheaper evaluation with the same bits.

## Cost before (observed, stage 12 profile pD rest, src unchanged since)
flowRender 32.7 % of main; inside it sampleOpenSpline self 14.4 % +
evalSegment 9.5 % = ~6.1 of ~8.3 ms/frame.

## Change
spline_generator.ts: fillSegment computes chords, knots and knot differences
once per segment (was once per fine point, 12x), fine/cumulative scratch
reused, ring wraps by compare instead of %. Math.hypot kept (see "hypot2
dropped"). Same operations in the same order for every float.

## Exactness
test/geometry/spline_exact.test.ts vs frozen copy
test/geometry/fixtures/spline_pre_s14.ts: D, A, L, ?7&gs=8 (load + 40 steps,
plain + displaced), knot mode, random polylines all breaks, degenerate.

## Node microbench (bench.test.ts; bench.config.ts), D, 88 chains, 2975 ctl
2026-12-01 15:21: old 5.459 / 5.248, new 2.629 / 2.633 ms/frame (ABBA),
new/old 0.491.

## hypot2 dropped (15:27)
Variant with Math.hypot in the new code measured the same as hypot2 (Node:
new 1.83/1.77 and 1.89/1.76 vs hypot2 1.85/1.88 ms/frame, old 4.0-4.5; the
machine was busier than at 15:21). Math.hypot keeps every engine's bits equal
to the old code's (hypot2 = Chrome's only), so the change uses Math.hypot.

## Mutation check of the exactness test (15:30)
Double-ulp-level mutations (naive sqrt for hypot, reciprocal multiply for one
division, the other lerp form) all PASS: the Float32 stores (fine, cumulative,
positions, tangents) round them away on these scenes. A 1e-12 relative change
to the tangent length FAILS (3 tests), a 1e-5 offset fails everywhere. So the
test is a backstop at ~1e-12; the exactness itself is by construction (the
same operations in the same order).

## Browser exactness, base 978dad133 (5853) vs branch b6b5f7aab (5854), min builds (15:38-15:48, perf lock)
exact14.ps1 (K1650 exact.mjs for gf; today.mjs for today's renderer), one frozen state per case, hashes matched:
- D (rp=gf): c1, c2, c3, steady 0 px.
- A (rp=gf): 0 px all four.
- L (rp=gf): 53 / 46 / 55 / 55 px, max delta 1 level, all inside one 9x10 px box (1126-1134, 785-794) at a
  crossing's gap edge near the finish flag. Control (master vs master) pending.
- T (D, today's renderer): c1, c3, steady 0 px; c2 91 px at delta 1, a ~10 px round blob on the background
  (1137-1147, 757-767) plus 4 px: a transient off the threads. Control pending.
npm test (258 files, 3275 tests) and npm run build green at b6b5f7aab + probe tools (15:42).

## Same-build controls (master 5853 vs master 5853, 16:08-16:11, perf lock; out/ctl)
- L: 0 / 0 / 0 / 0 px. So run 1's 53-55 px on L is not this probe's floor on every run (one control).
- T: c1 0, c2 55 px (delta 1), c3 0, steady 0: T's c2 differs master vs master too: a probe transient (floor),
  T is at floor.

## The samples themselves, bit for bit (samples.mjs, 16:04-16:15, perf lock; out/samples)
One frozen state per case (hash matched), 12 frames to resample, then FNV-1a over every chain's positions and
tangents (raw Float32 bits), totalLength and controlArcLengths (Float64 bits); read twice, 12 frames apart
(stable on both builds, and the arrays were new objects: the renderer resampled between the reads).
- D (rp=gf): ce9f156d on both builds, 0 of 88 chains differ.
- A (rp=gf): ac8f6778 both, 0 of 89.
- L (rp=gf): 2fcc53d9 both, 0 of 85.
- T (D, today's renderer): ce9f156d both (= D's: the samples do not depend on the renderer), 0 of 88.
Observed: the main thread's samples are the same bits on base and branch on all four. Inferred: L's 53 px in
run 1 comes from something downstream of the samples that varies between loads (the samples cannot carry it);
two more master-vs-branch runs on L are queued to see whether it repeats.

## Timings, D at rest with flow (t14.txt via K1643s12\run.ps1, 16:18-16:24, perf lock; summary t14sum.ps1)
Base 978dad133 vs branch b6b5f7aab (+ probe-only commits), one warmed profile (s14warm), 20 s settle, 10 s rest.
CPU-profiled nomin builds (5855 / 5856), flowRender inclusive per rest frame (incl12.cjs), A B B A:
- pA1 8.53, pB1 4.06, pB2 3.84, pA2 8.62 ms/frame: base 8.57 (spread 1 %), branch 3.95 (spread 6 %): -54 %.
  Per wall second: base 333 / 328 ms/s, branch 200 / 195 ms/s: -40 % (the branch draws 25-30 % more frames).
- Inside: sampleOpenSpline 6.22 / 6.23 -> 2.23 / 2.11 ms/frame (evalSegment 2.4 gone, fillSegment 0.35-0.38);
  updateGaps 0.90 / 0.95 -> 0.73 / 0.69.
- Rest fps 38.9 / 38.0 -> 49.1 / 50.7.
Unprofiled min builds (5853 / 5854), A B B A: fps 44.3 / 44.2 -> 52.5 / 53.0; rafMs mean 19.94 / 19.93 -> 14.97 /
15.11 (-24 %); appCostMsPerFrame 22.16 / 21.83 -> 18.50 / 19.16; main busy 95.9 / 95.8 % -> 87.3 / 87.7 %.
The song (D with music, nomin, profiled, A B once; 3 plucks each): flowRender 9.86 -> 6.15 ms/frame (-38 %),
sampleOpenSpline 6.60 -> 2.70, updateGaps 2.63 -> 2.80 (plucks), fps 33 -> 38.
What is left in flowRender on the branch (D rest): sampleOpenSpline self ~1.8 ms/frame (the uniform resample and
cumulative arc), updateGaps ~0.7, fillSegment ~0.37; under the song updateGaps is ~2.7.

## L repeated (exact.mjs, master 5853 vs branch 5854, perf lock)
- run 1 (15:4x): 53 / 46 / 55 / 55 px, delta 1, box 1126-1134 x 785-794.
- run L2 (16:2x): 0 px all four. run L3: 31 / 31 / 32 / 32 px, delta 1, box 1134-1137 x 807-816.
- Pairwise over the 8 steady L captures (out/pairs): all 5 master loads (m1, mc1, mc2, m2, m3) and b2 identical;
  b1 and b3 each differ from all of them, at different spots, by 1 level. Both spots are on the crossing below the
  finish flag: the gap edges of the under thread (crops out/pairs/crop_m3.png, crop_mask13.png).
- lrep.ps1 (16:28-16:32): one master load then 3 branch loads with exact_s.mjs (exact.mjs + an FNV-1a hash of every
  chain's samples at the steady capture): samples ab749a8c on all 4 loads; all 3 branch loads 0 px on c1, c2, c3,
  steady.
Observed: L branch loads 2 of 6 differ by 1 level at a crossing's gap edge (31-55 px), 4 of 6 are 0 px; master loads
0 of 6 differ (5 + the control's 2, one state each); the samples are the same bits on every load hashed. Inferred
(not tested): a load-dependent path downstream of the samples (gf code reads performance.now() in gf_app 28x,
gf_look 12x, gf_inherit 7x, gf_pass 7x: budgets / time slices) lands differently when frames are faster; it cannot
come from the samples. Not resolved; 2 of 6 vs 0 of 7 is also thin evidence of a branch-only effect.
- lrep.ps1 -N 4 -Alt (16:33-16:40, out/lrep2): master, then branch / master alternating, each vs the first master
  load. Samples ab749a8c on all 9. Branch b1, b2, b4 0 px; b3 59 / 47 / 63 / 63 px, delta 1, box 1117-1130 x
  784-796 (the same crossing as run 1). Masters m1-m4 0 px. The first master loads of lrep and lrep2 are 0 px
  apart (across sessions).
Tally (observed): branch loads 3 of 10 differ by 1 level at that one crossing (31-63 px); master loads 0 of 11 (each
compared with a master reference). Every pre-release log: master holds ~508-510 frames before the release
(`waitFrames`), the branch ~546-551 (faster frames). Inferred, untested: something in gf that depends on frame
timing or frame count lands differently at that crossing's gap when frames are faster; the samples (hashed on every
load) cannot carry it. One-sided Fisher on 3/10 vs 0/11 is p ~ 0.09: suggestive, not shown.
