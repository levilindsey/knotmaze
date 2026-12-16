# K1805 s11d: WebGPU's returning load, the pipeline second

State: s11c landed (its Handoff in `docs/design/K1805_s11c_brief.md`;
bench `.claude/probes/K1805/s11c/exp11c*`). Under `gfb=auto` a
returning load draws at 1.82 s against WebGL's 1.35 s. Observed: each
of the three pass pipelines takes 0.9 to 1.4 s to create on every
visit, 14 ms with the GPU sandbox off. Inferred: the AMD driver
compiles DXIL to machine code and the sandboxed GPU process cannot
write its cache.

Worktree `.claude/worktrees/k1805-s11d -b k1805-s11d origin/master`
(`npm ci` there).

1. **Where the second goes, per shader.** With `exp11c`, time each
   pass's pipeline alone and cut down: vertex against fragment, then
   the fragment shader's parts (bisect by stubbing functions, loops,
   table reads). Name the constructs that cost the time (long loops
   the driver unrolls, big switch chains, inlined helpers, array
   copies, texture reads in loops). Check what Chrome passes the
   driver (dump Dawn's HLSL/DXIL: `dump_shaders`), and whether Dawn
   toggles change it (`--enable-dawn-features`), as evidence only:
   players run default Chrome.
2. **A WGSL shape that compiles faster, same picture.** Apply what 1
   found to the WebGPU shader text only (WebGL's text must not change).
   Bar: gl against auto still within plan 4.4 on the s11a/s11b scene
   kit (rest, drag pose, fog, both ripples, pluck on A_4; rest on D_1,
   L, the daily), frame time under drag not worse (s10's probe).
3. **If 2 does not reach WebGL's time: a cheaper first frame.** Only
   if it gives the same picture: e.g. the passes a resting first frame
   really needs first and the rest behind it, or one pipeline in place
   of three. Say what a player would see; do not land anything that
   shows a different picture, report it instead.
4. **Checks**: returning and cold loads auto against gl, n 5
   alternated, before and after (target: returning not later than
   WebGL; cold not later than 5.3 s); no-key 0 px on A_4, D_1, L, the
   daily; fallback and loss probes; tsc, `npm test`, `npm run build`
   (never while holding the perf lock).
5. Report: the per-construct table, what changed, the load table, the
   scene table with the crops viewed, what is left; `Ledger items`;
   handle fields.

Rules: those of the s7 brief; perf-lock holds under 25 min; do not
touch the phone; do not change the default. Stop when done or at 2 h
wall clock (`Get-Date` now and at each milestone); then commit, append
a `## Handoff` here and report.

## Handoff

(s11d agent, 2026-12-15 10:40 to 12:30 PT; branch `k1805-s11d`; tools in `.claude/probes/K1805/s11d/` (outputs in its
`out/`, untracked). Builds in `$env:TEMP\k1805s7-b\`: before = 80857b320 (src = origin/master ef166d2a6), after =
97adaab91 (every program rolled; failed the look) and 9b528f498 (the field passes only; the branch's src).)

### 1. Where the second goes

The bench (`exp11d.html` + `exp11d.ps1` + `run11d.mjs`, from s11c's exp11c) builds each listed table entry's pass
pipeline alone, in turn, on its own adapter and device, in a fresh profile: tab 1 pays the whole compile (Tint, DXC,
the driver), tab 2's first build of each entry the driver's DXIL -> ISA alone (Dawn's blob cache answers the rest).
Identical DXIL in one browser reads about 6 ms (an in-process cache), so every variant is a distinct text, and a
tab's later repeats are not read. `var11d.mjs` makes the variants (stub a function: its body becomes one return of
a value built from gl_FragCoord_1, so every inlined copy goes; keep; div to mul; zeroed private arrays;
opaque loop bounds); `inl11d.mjs` gives a program's inlined call tree; `scal11d.mjs` turns small fixed arrays into
scalars. The three pass pipelines of A_4's first picture are the look-over-reveal set's full program as halves
(gf_halves.ts): C = lookReveal.C.ubo (table key 36d709e1d5a4c74d, "a" in the outputs), A = lookReveal.A.ubo
(78cc3ad89a70ac09, "b"), B = lookReveal.B (242ec45a25d44540, "c"). d, e, f are the look set's B, A, C
(770dd6dce32fc73d, 7221b0d937cd134b, be0da98a35c399fa). One run each (n 1), ms:

Vertex against fragment: a one-line fragment shader on the pass's vertex shader builds in 13.5-14.2 ms cold and
4-5 ms driver-only; "c" with main's body stubbed, 171-173 ms cold and 7 ms driver-only. The time is the fragment
shader's.

Per construct (the function stubbed, so it and every copy inlined into main goes; v2 and v5 are two runs in two
fresh profiles; v5's "k" stubs keep the call's arguments computed; the savings overlap, since the stubbed functions
call each other and share main's loops, so they do not add up):

| program | variant | cold v2 | driver v2 | driver v5 (k) | driver saved |
|---|---|---|---|---|---|
| B ("c") | whole | 3849 | 1144 | 1106 | |
| | lkGap (the crossing gap's look) | 2309 | 517 | 503 | 600-630 |
| | F (the table read, 46 inlined copies) | 3231 | 756 | 878 | 230-390 |
| | depth | 3315 | 846 | 850 | 260-300 |
| | lkRoute | 3168 | 923 | 903 | 200-220 |
| | ss / hat | 3503 / 3435 | 831 / 822 | 1028 / 1036 | 70-320 each |
| | exAt / lookQ | 3544 / 3589 | 969 / 1000 | | 140-175 |
| | main's body (m0) | 171 | 7 | | all |
| C ("a") | whole | 2361 | 742 | 751 | |
| | cutJoin | 1375 | 396 | 446 | 305-345 |
| | pieceD (6 inlined copies) | 1828 | 488 | 558 | 195-255 |
| | vtx | 1765 | 508 | 562 | 190-235 |
| | outlineBur / member | 1860 / 1937 | 533 / 552 | | 190-210 |
| | depth / inSector | 2125 / 2142 | 628 / 637 | 688 (inSector) | 60-115 |

The other constructs, one variant each (whole program):

| construct | variant | B ("c") cold / driver | C ("a") cold / driver | verdict |
|---|---|---|---|---|
| divisions | `/` by a constant as `*` its inverse (v3 `dv`) | 3907 -> 3803 / 1159 -> 1066 | 2364 -> 2373 / 755 -> 726 | -8% on B's driver; changes rounding: not taken |
| private array copies | every array zeroed in place of copied (v5 `arr0`; changes the picture) | 3844 -> 3512 / 1106 -> 746 | 2345 -> 1901 / 751 -> 393 | -33% / -48%: the arrays' moves cost; no same-picture form found |
| small arrays as scalars | `scal11d.mjs` (v8 `sc`) | 3934 -> 4328 / 1054 -> 992 | 2375 -> 3091 / 741 -> 691 | A and the look set's A 2x slower (b 987 -> 2092, e 869 -> 1899): rejected |
| inlining | `inl11d.mjs` (static) | | C: 107 functions, 10,301 statements; main inlined 5,920, with 54 loops and 64 texture loads | the cost sits in a few functions with loops (above), not in the call count |
| loop bounds | opaque bounds (v10, v11 `ob`, the change below) | 3952 -> 3739 / 1168 -> 902; 3921 -> 3660 / 1226 -> 837 | 2363 -> 2257 / 722 -> 642; 2309 -> 2240 / 680 -> 578 | -23 to -32% (B), -11 to -15% (C), A -4% (924 -> 891): taken |

v11 also opaqued only the bounds of 8 and more (`obH`) or only those under 8 (`obL`): B 1039 and 1009 against
837 with all of them, so both kinds count.

DXC output (`--enable-dawn-features=dump_shaders,disable_symbol_renaming`, v7; `out/exp/v7.c.dxil.txt`): Tint
emits naga's 45 `loop {}` of "c" as plain `while (true)` with no `[loop]` attribute; the DXIL is about 9,835
instructions with 287 texture loads. Inferred from the stubs and the bound test below, not seen in ISA (the AMD
driver's ISA is not dumped): the driver unrolls the constant-bound loops (MAXP / MAXK / bin scans) and then
schedules the unrolled body, which is what costs.

Toggles (evidence only; players run default Chrome): `d3d_disable_ieee_strictness` (v4) about 0 on both.
`disable_robustness` (v6): cold a 2351 -> 1818, c 3843 -> 3455; driver a 751 -> 638, c 1106 -> 1131 (about 0).

### 2. What changed: wgRollLoops (97adaab91)

`src/render/gpu_field/wgsl/translate.ts`: wgTranslate runs `wgRollLoops` on naga's WGSL. In a fragment program that
has `var<private> gl_FragCoord_1`, each naga loop's head test against an i32 literal (`if !((_e5 < 4i)) { break; }`)
gets `(4i + select(0i, 1i, gl_FragCoord_1.x < -1e30f))`: the same bound on every pixel (a fragment's x is never
below -1e30; NaN compares false), which no compiler can fold, so the loop stays a loop. A program with a derivative
or an implicit-lod sample (textureSample, Bias, Compare, dpdx, dpdy, fwidth) is left as it is, since the bound now
reads a non-uniform value and those need uniform control flow (textureLoad does not). The build table, the worker
path and the dev server all go through wgTranslate. As first built (97adaab91) it rolled 423 bounds over 45 of the
table's programs, the backdrops and composites included, and that build FAILED the look (section 4: the paper
backdrop drew up to 10 levels off WebGL's over the whole canvas). 9b528f498 narrows it: `wgRolls(src)` runs it only
on gf's field passes (GLSL that defines MAXP: the look, lookReveal, plain, reveal and quick sets), 392 bounds over 24
programs (`rolldiff.ts` prints both counts; the look and reveal sets' halves 20-22 each); the backdrops, composites,
bend, vertex and sample programs keep naga's text (`srcmark.ts` lists the markers). The look programs' WGSL is the
same text in both builds (only programs without MAXP changed), so the pipeline and load numbers below, taken on
97adaab91, hold for the look passes of 9b528f498 (inferred from the text; the loads were not re-run). WebGL's GLSL
is the same text (the table is keyed by it). The test (`wgsl_table.test.ts`, "K1805 s11d: rolls the passes'
constant-bound loops") checks every row against wgRollLoops(plain) where wgRolls holds and naga's text elsewhere
(backdrops and composites must roll 0), revalidates it, undoes the change and finds naga's text again, and counts.

Paired effect, one pipeline at a time (exp11d, tab 2's driver-only build, before -> after):
v10: B 1168 -> 902, C 722 -> 642, A 924 -> 891; v11: B 1226 -> 837, C 680 -> 578 (hand-made variants). Cold: B
3952 -> 3739 and 3921 -> 3660, C 2363 -> 2257 and 2309 -> 2240, A 2806 -> 2771.

The built table's own entries, before (80857b320's `gfw-*.json`) against after (97adaab91's), all six in one fresh
profile (w1, 11:29-11:30, under the perf lock; tab 2 ran them in reverse order, tab 3 in the first order again and
read driver-only times too, so it is a second driver-only sample):

| entry | cold (tab 1) | driver-only (tab 2) | driver-only (tab 3) |
|---|---|---|---|
| C, lookReveal.C.ubo ("a") | 2393 -> 2306 | 668 -> 577 | 752 -> 645 |
| A, lookReveal.A.ubo ("b") | 2859 -> 2847 | 899 -> 840 | 997 -> 893 |
| B, lookReveal.B ("c") | 3953 -> 3740 | 1050 -> 785 | 1106 -> 775 |
| look.B ("d") | 3813 -> 3506 | 1031 -> 791 | 1032 -> 748 |
| look.A.ubo ("e") | 2717 -> 2660 | 952 -> 895 | 882 -> 818 |
| look.C.ubo ("f") | 2157 -> 2104 | 701 -> 640 | 635 -> 554 |

So the returning load's slowest pipeline (B, about 1.05-1.1 s driver-only) drops to about 0.78 s, and the other
two drop by 60-110 ms each.

### 3. A cheaper first frame (task 3): options only, nothing landed

Returning auto still trails WebGL by about 0.1 s (section 4), so task 3 applies. Nothing that shows a different
picture was built. What was measured and what is left:

- One pipeline in place of three: no. The whole look-over-reveal program (lookReveal.full, dd82ba52d239dd64) alone,
  against its three halves, in one fresh profile (x1, 11:49-11:50, under the lock; R = rolled): cold g 10,882 /
  gR 10,433 ms against the halves' c 3,821 / cR 3,670, b 2,807 / bR 2,724, a 2,306 / aR 2,241; driver-only g
  3,190-3,626 / gR 2,859-2,924 against c 1,069-1,123 / cR 765-824, b 883-978 / bR 807-925, a 642-735 / aR 556-684.
  The halves compile in parallel, so the first picture waits for the slowest half (about 0.8 s rolled), and the
  whole would take about 2.9 s: the split is the right shape.
- The three halves are each needed for the picture (C, A and B are one program cut in three passes); none can be
  skipped for a first frame without a different picture.
- A further split (a fourth pass) would cut the slowest half's driver time again but adds a full-screen pass to
  every frame afterwards: not tried; it needs a drag check (s10's probe) before it is worth building.
- A first frame drawn by WebGL while WebGPU compiles would show the same picture only if WebGL's programs are
  already compiled, which on a returning load costs WebGL's own 1.35 s: no gain (inferred, not built).
- The per-construct table (section 1) names what is left to cut: lkGap (B: 600 ms of driver), the private array
  copies (-33% / -48% with them zeroed; no same-picture form found yet) and cutJoin (C: 305-345 ms).

### 4. Checks

Loads (`s11b/hold11b.ps1 -Second -WaitRv`, tag `abd`, 11:18-11:29, one perf-lock hold, n 5 rounds with the cells
alternated, v1 = a fresh profile's cold visit, v2 = its next load; `full` s, medians; `node s11b/pair11b.mjs
s11b/out/abd/loads.txt na-oa na-ng nda-ndg oa-ng`; other agents' processes were running, machine 10-20% busy of 24
threads in the next part):

| cell | cold | returning |
|---|---|---|
| oa: before, A_4 auto | 5.38 | 1.78 |
| na: after, A_4 auto | 5.05 | 1.53 |
| ng: after, A_4 gl | 13.14 | 1.35 |
| nda: after, daily auto | 5.17 | 1.45 |
| ndg: after, daily gl | 13.17 | 1.33 |

Paired, returning: na - oa -0.26 (median; -0.35 to -0.22), so the change takes a quarter second off; oa - ng +0.42
(+0.27 to +0.45: s11c's +0.43); na - ng +0.10 (-0.02 to +0.21); nda - ndg +0.13 (+0.03 to +0.15; s11c +0.48).
Cold: na - oa -0.31 (-0.39 to -0.25); na 5.05 and nda 5.17, both under 5.3 s. The returning target (not later than
WebGL) is not met: auto still trails by about 0.1 s on both links.

Scenes, gl against auto on one build (`s11a/run11.ps1 -Only base,fog,ripw,ripg,plk`, diff11.mjs; plan 4.4 = 99.99%
within 2 levels; px beyond 2, max level):

| scene | 97adaab91 (all programs rolled), s11d_sc | 9b528f498 (MAXP programs only), s11d_sc2 | s10/s11a baseline |
|---|---|---|---|
| rest A_4 | 27,433, max 5: FAIL (99.29%) | 1, max 3 | 1 |
| rest D_1 | 16,193, max 5: FAIL | 2, max 3 | 2 |
| rest L | 408,895, max 10: FAIL (89.35%) | 0, max 2 | 0 |
| rest daily | 0, max 2 | 0, max 2 | 0 |
| fog (A_4) | 3,319, max 4: FAIL | 0, max 2 | 0 |
| ripw / ripg / plk (A_4) | 27,417 / 27,431 / 27,426, max 232: FAIL | 8 / 8 / 27, max 232 | 4 / 4 / 23-27, max 232 (the WebGL pinhole) |

Crops viewed: `s11a/out/s11d_sc/L_glau_crop0.png` and `L_glau_diff.png`, `A_4_glau_diff.png` (97adaab91: the
difference covers the whole paper backdrop, inside the maze and out, with red speckles beyond 2; the threads'
outlines are equal), `s11a/out/s11d_sc2/A_4_glau_crop0.png`, `D_1_glau_crop0.png` (9b528f498: gl | auto | diff,
the same picture; one pixel at 3 levels in the paper), `ripw_glau_crop0.png` and `plk_glau_crop0.png` (9b528f498: the same; ripw's
red pixel is the V tip at 1408,576, where gl shows the known WebGL paper notch and auto solid outline). The wave and
glint ripples read 8 against s11a's 4: the extra 4 are that pinhole (worst bin 1408,576:4), which s11a saw only
under the pluck. It is WebGL's side of the pair and WebGL's text did not change, so it is the WebGL picture's own
variance at that cusp (inferred from the crop: the notch is in the gl half). Every pair had one physics hash and one view.
Observed: with the backdrops left as naga wrote them, every scene is back to its baseline; so the rolled paper
program (bg-paper, two noise loops) drew the failure, which the narrowed build confirms. Why a rolled loop changes
the paper's float results was not isolated (inferred: the driver contracts or reorders the octave sums differently
in the unrolled form). The daily read the same in both builds (0 beyond 2, 239,664 at 1-2 levels): not explained.

No key (`s11b/nokey11b.ps1 -Old 80857b320 -New 9b528f498`, `s11b/out/nokeyd`, 12:14-12:27 under the lock): A_4,
D_1, L and the daily are 0 px, max 0, before against after; each pair's PNGs are the same size to the byte; viewed
`nokeyd/n/L_gl.png` (a normal WebGL picture). Its load times were not taken.

NOT RUN (time): the drag frame time (s10's drag10, `checks11d.ps1 -Parts drag`), the drag pose's gl against auto
(`s11a/task3b.ps1 -Parts cap`), the fallback faults (`-Parts faults`) and the loss probes (`-Parts loss`).
`checks11d.ps1` runs them on `-New 9b528f498` (each part in its own lock hold). Inferred, not tested: the drag's per-frame cost should not move, since a rolled loop runs the same iterations (s10 measured
the frame, not the compile), but the AMD driver may schedule a rolled loop worse than an unrolled one, so this needs
the drag probe before a merge.

On 9b528f498, the lock not held (12:12-12:14): `npm test` (tsc, then vitest) 291 files passed, 2 skipped; 3580
tests passed, 9 skipped; `npm run build` OK. (97adaab91 passed the same before its checks.)

### 5. What is left

- The checks not run on 9b528f498: drag frame time (the bar: not worse), the drag pose, the fallback faults and the
  loss probes: `pwsh -File .claude/probes/K1805/s11d/checks11d.ps1 -New 9b528f498 -Parts drag,faults,loss` plus
  `s11a/task3b.ps1 -Chg 9b528f498 -Parts cap` (about an hour of lock holds; scenes2 would redo the no-key run). A re-run of the loads on
  9b528f498 (`-Parts loads`) would confirm the inference that its look passes load as 97adaab91's did.
- Returning auto trails gl by about 0.1 s (na - ng +0.10, nda - ndg +0.13): the target is not met. The next cuts
  by size, from section 1: lkGap in B (about 600 ms of B's driver time), the private array copies (a same-picture
  form, e.g. passing indices in place of copying arrays, not found), cutJoin in C.
- Why the rolled paper backdrop drew differently (up to 10 levels) is not isolated; the narrowed rule avoids it.
  Any new program that defines MAXP is rolled by default and needs the gl against auto check.
- Task 3's options (section 3): a fourth pass, measured against the drag, is the only one not ruled out.

## Handoff s11e

The s11e agent (brief `docs/design/K1805_s11e_brief.md`) ran the checks s11d left on 9b528f498 (New), against
80857b320 (Old, whose src equals origin/master ef166d2a6). Its tool: `.claude/probes/K1805/s11d/checks11e.ps1`
(each part in its own `scripts/perf_lock.ps1` hold) and `sum11e.mjs` (drag10 rows paired by round). No src changed.

### 1. Drag, WebGPU, Old against New (n 5 each, alternated by round, one warm-up load each)

`checks11e.ps1 -Parts drag`, 12:32-12:48 under the lock (machine load: section 5's note): s10's drag10 with `GPUT=1` (every WebGPU
render pass timed by timestamp query; the hook's cost is in both builds' ticks alike), `KINDS=wg`, A_4 and the
daily, output `s10/out/s11e_drag.json` (+ `.log`); summary `node s11d/sum11e.mjs s10/out/s11e_drag.json`. Timestamps
come in steps of about 0.066 ms. Medians over rounds; paired = New - Old by round, median [min, max].

| A_4 | Old | New | paired | bar |
|---|---|---|---|---|
| drag frame med / p95 (ms) | 18.0 / 18.1 | 18.0 / 18.1 | 0 [0, 0] / 0 [0, 0] | pass |
| drag fps | 55.8 | 55.9 | +0.1 [-0.1, 0.2] | pass |
| drag tick p50 / p95 / mean (ms, main thread) | 2.3 / 9.0 / 4.71 | 2.2 / 9.1 / 4.77 | 0.0 / +0.1 / +0.07 [-0.05, 0.13] | pass |
| drag GPU total (ms/s, all passes) | 687.9 | 691.7 | +4.9 [-6.6, 17.2] | pass |
| drag GPU pass #0 med / mean (ms) | 2.36 / 5.03 | 2.36 / 5.04 | 0 [0, 0] / within spread | pass |
| drag GPU pass #1 med / mean (ms) | 3.08 / 4.43 | 3.21 / 4.44 | +0.13 [0.13, 0.14] / within spread | median worse |
| drag GPU pass #2 med / mean (ms) | 2.75 / 2.84 | 2.82 / 2.83 | +0.07 [0.07, 0.07] / within spread | median worse |
| rest tick p50 / p95 / mean (ms) | 0.4 / 0.5 / 0.42 | 0.4 / 0.5 / 0.41 | 0 / 0 / -0.01 | pass |
| rest GPU total (ms/s) | 715.6 | 721.0 | +5.5 [-6.1, 18.4] | pass |

| the daily | Old | New | paired | bar |
|---|---|---|---|---|
| drag frame med / p95 (ms) | 18.0 / 18.1 | 18.0 / 18.1 | 0 / 0 | pass |
| drag fps | 55.9 | 55.9 | 0.0 [-0.1, 0.2] | pass |
| drag tick p50 / p95 / mean (ms) | 2.6 / 7.4 / 4.30 | 2.6 / 7.7 / 4.41 | 0.0 / +0.3 [-0.1, 0.8] / +0.06 [-0.14, 0.21] | pass |
| drag GPU total (ms/s) | 658.4 | 652.6 | -0.5 [-17.9, 6.4] | pass |
| drag GPU pass #0 / #1 / #2 med (ms) | 2.03 / 2.49 / 2.23 | 1.97 / 2.56 / 2.10 | 0.00 / +0.13 [-0.46, 0.33] / -0.13 [-0.39, 0.13] | pass (mixed signs) |
| drag GPU per-submit med (ms) | 5.77 | 5.96 | +0.19 [0.13, 0.26] | median worse |
| rest tick p50 / p95 / mean (ms) | 0.9 / 1.0 / 0.87 | 0.9 / 1.0 / 0.87 | 0 / 0 / 0.00 | pass |
| rest GPU total (ms/s) | 686.0 | 688.2 | +4.4 [-0.7, 12.5] | pass |

Observed: the frame time (vsync-paced at 18.0 ms in both), the main-thread tick and the GPU's total time a second
do not move beyond the run-to-run spread, on either link, dragging or at rest. One thing does: the MEDIAN GPU time
of A_4's pass #1 is +0.13 ms (+4%) and of pass #2 +0.07 ms (+2.5%) in every one of the 5 rounds (Old's medians:
3.01-3.08 and 2.75; New's: 3.15-3.21 and 2.82), and the per-submit median is +0.13 ms on A_4 and +0.19 ms on the
daily in every round (10 of 10). That is one to two timestamp steps; each pass's MEAN (pass #1 on A_4: Old
4.34-4.57, New 4.37-4.70) and the total ms/s overlap between builds. Inferred, not tested: the rolled loop costs the
typical frame's field passes a little GPU time, and the long tail (pass #0 and #1 means are about twice their
medians in both builds) hides it in the totals. At about 690 ms/s of GPU time it moves nothing on this desktop;
a GPU with less headroom (the phone) was not measured.
The daily at rest flips between two GPU speeds in both builds (pass #0's median 1.77 ms in some rounds and 4.5-7.5 ms
in others: Old 2 of 5 rounds, New 3 of 5); its means are steady (4.8-5.0 ms), so the medians there are not used.

### 2. Drag pose, gl against auto, on New

`checks11e.ps1 -Parts cap` = `s11a/task3b.ps1 -Chg 9b528f498 -Parts cap -OutName s11e_t3b`, 12:48-12:58 under the
lock; `s11a/out/s11e_t3b/cap/cmp.log`. Auto ran on wgpu in every scene (15 modules, 13 pipelines, 0 errors). Bar
(plan 4.4): 99.99% of the rect within 2 levels.

| scene | within 2 levels | beyond 2 (max) | s11a's master baseline | bar |
|---|---|---|---|---|
| A_4 drag | 99.9998% | 4, isolated (3) | 4 (3) | pass |
| D_1 drag | 99.9998% | 4, isolated (4) | 4 (4) | pass |
| L drag | 100.0000% | 0 (2) | 0 | pass |
| daily drag | 100.0000% | 0 (2) | 0 | pass |
| A_4 / D_1 / L / daily rest | 100.0000% / 99.9999% / 100% / 100% | 1 / 2 / 0 / 0 | 1 / 2 / 0 / 0 | pass |

Every canvas, float and integer-lane count in cmp.log equals s11a's `out/task3b/cap/cmp.log` line for line (the
cj.w lane mismatches at A_4 and D_1 rest and A_4 drag, 7-17 px with the same out bytes and canvas, are there in
s11a's too). Viewed: the 11 crops (`cmp_gl_au/crops/`, sheet `cmp_gl_au/crops_sheet.png`): gl and auto look the same
in each, the marked pixel is one isolated 3-4 level pixel in 1-level dust.

### 3. Fallback faults, New

`s11a/fb11.ps1 -Chg 9b528f498 -Part faults -Rounds 1 -Tag fbe`, 12:59-13:05 under the lock, A_4, n 1 per fault (s11a's
n); `s11a/out/fbe/loads.txt` and json. Full load s, the fallback's time s, then the next load (all gl, `rec yes`,
"remembered: <reason>"). Every row: 0 page errors, no flash, no card, lost 0.

| fault | full | fb at | next load | s11a (master) full / fb |
|---|---|---|---|---|
| gl (key) | 13.59 | - | 1.36 gl | 13.73 / - |
| auto | 5.13 wgpu | - | 1.54 wgpu | 5.66 / - |
| no adapter | 13.75 | 0.56 | 1.40 | 14.62 / 0.75 |
| software adapter | 14.00 | 0.47 | 1.35 | 13.73 / 0.93 |
| FXC (no f16, no subgroups) | 14.34 | 0.54 | 1.35 | 14.74 / 0.82 |
| uniform limit | 13.79 | 0.55 | 1.38 | 13.69 / 0.86 |
| canvas format | 14.53 | 0.50 | 1.35 | 14.73 / 0.92 |
| requestAdapter hang | 18.45 | 5.47 | 1.33 | 19.51 / 5.39 |
| requestDevice hang | 18.47 | 5.54 | 1.34 | 19.15 / 5.92 |
| no webgpu context | 14.25 | 0.40 | 1.40 | 18.54 / 0.93 |
| WGSL parse error | 15.95 | 0.55 | 1.34 | (row blank in both loads.txt) |
| pipeline error | 15.03 | 0.87 | 1.34 | 16.23 / 1.18 |

Pass: every fault lands on WebGL with its reason, the next load reads the record and starts on gl. Every fault's
full load is 0.2-2.4 s over the gl key's 13.59 (the hangs about 4.9 s, their 5 s timeout), as on master (n 1).
The WGSL fault's parse error is at line 358 of the module (s11a: line 57), the same injected `gfw_broken(`; not
looked into (inferred: a different module is the first one built since s11b).

### 4. Device loss, New

`s11a/fb11.ps1 -Chg 9b528f498 -Part loss -Tag fble` (13:05-13:08), then `s9d/lossrv9d.ps1 -Chg 9b528f498 -Base
80857b320 -Tag lossrve` (the daily `&gfb=wgpu`, 3 rounds each, alternated; 13:08-13:09), one lock hold.

| case | New | s11a (master a77cf4561) | bar |
|---|---|---|---|
| destroy: round 1 back on | wgpu in 219 ms | wgpu in 275 ms | pass |
| destroy: round 2 falls to | gl in 19.7 s | gl in 18.2 s | pass |
| destroy: checks / next load | 15/15; gl remembered, 12.84 s | 15/15; 12.66 s | pass |
| uncaptured: round 1 / round 2 | wgpu 233 ms / gl 19.5 s | 219 ms / 18.6 s | pass |
| uncaptured: checks / next load | 15/15; gl remembered, 12.64 s | 15/15; 13.18 s | pass |
| mid-reveal device loss, `gfb=wgpu` (lossrve) | 3/3 new device, first draw +452 / +506 / +521 ms, 8/8 jobs ready, 0 misses | Old in the same run: 3/3, +485 / +492 / +503 ms | pass |
| mid-reveal device loss, `gfb=auto` (fble lossrv_device, n 1) | fell back to WebGL (record written) | new device +525 ms | see below |
| mid-reveal WebGL loss (lossrv_webgl) | the one reload (K1550) | the same | pass |

- lossrv_device under auto on New is s11c's race again: the probe destroyed the device 2 ms after WebGPU's first draw
  (`before.draws` 1), one composite before gf's presented mark sets `wgDrew`, so the loss demotes by design.
  s11c's run on Old's src (`s11a/out/fblc`) did the same, and s11c measured New 5 gl / 1 wgpu, Old 1 / 4 over 11
  runs (s11c's New = this stage's Old). The same case under `gfb=wgpu` (lossrve) recovered 6/6 on both builds.
  Tested (`s9d/out/lossrvea`, lossrv9d under `gfb=auto`, 4 rounds each, alternated, 13:21-13:22): Old 2 gl /
  2 new device, New 1 gl / 3 new device (+438 to +524 ms, 8/8 jobs ready, 0 misses, on both). Both builds land on
  both sides, so it is the probe's race, not the rolled loop. The probe still tests whichever side it lands on.
- lossrv_webgl: six PixiJS console errors before the reload (four "Could not retrieve shader source (WebGL context
  may be lost)", two "Could not initialize shader"), as in s11c's record (`fblc`); s11a's and s11b's held only the
  navigation. So s11c's open question has its answer for n 2: they repeat on Old's src and on New.
- Viewed: `fble/loss_sheet.png` (both cases, before, after each round, end): the daily drawn whole in each, the
  walk growing from shot to shot, no blank or torn frame.

### 5. Loads, New against Old, auto against gl

`s11b/hold11b.ps1 -Builds 'o=80857b320,n=9b528f498' -Second -WaitRv -Rounds 5 -Tag abe`, cells alternated, every
first visit on a fresh profile, the second visit on the same profile (returning). 13:09-13:20, one lock hold.
`node s11b/pair11b.mjs s11b/out/abe/loads.txt na-oa na-ng nda-ndg oa-ng`. Full-picture s, median (n 5), every load
on the backend it asked for, lost 0:

| cell | cold | returning | s11d's abd (cold / returning) |
|---|---|---|---|
| oa: A_4, Old, auto | 5.27 | 1.77 | 5.38 / 1.78 |
| na: A_4, New, auto | 5.20 | 1.53 | 5.05 / 1.53 |
| ng: A_4, New, gl | 13.80 | 1.39 | 13.14 / 1.35 |
| nda: daily, New, auto | 5.10 | 1.49 | 5.17 / 1.45 |
| ndg: daily, New, gl | 13.71 | 1.31 | 13.17 / 1.33 |

Paired by round, median [min, max], s:

| pair | cold | returning | s11d's returning |
|---|---|---|---|
| na - oa (New against Old, A_4) | -0.07 [-0.18, 0.09] | -0.31 [-0.33, -0.20], 5 of 5 faster | -0.26 |
| na - ng (auto against gl, A_4) | -8.54 [-8.73, -7.80] | +0.13 [-0.04, 0.18] | +0.10 |
| nda - ndg (auto against gl, daily) | -8.71 [-9.06, -8.09] | +0.15 [0.13, 0.22] | +0.13 |
| oa - ng (Old auto against New gl) | -8.49 [-8.82, -7.73] | +0.40 [0.29, 0.45] | |

Observed: s11d's numbers reproduce. The rolled loop takes 0.31 s off the returning A_4 load and leaves returning
auto 0.13-0.15 s behind WebGL (0.40 on Old); a cold load is unchanged within the spread, 8.5-8.7 s ahead of WebGL.
Machine load: every number here and in sections 1-4 was taken under the perf lock with no other owner, but at
13:23 a 5 s sample found the Paseo daemon worker (`@getpaseo/server ... daemon-worker.js`, PID 21500, up since
2026-12-11) on one full core of 24; it was not sampled during the runs, so label the absolute numbers "one core
busy". Both builds and both backends were alternated under it.

### What is left

- The merge decision: wgRollLoops passed every check here (section 1's frame time, poses, faults, loss, loads).
  The one cost seen is section 1's median field-pass GPU time on A_4 (+0.13 ms, +4%, pass #1; +0.07 ms pass #2;
  the per-submit median +0.13 / +0.19 ms in 10 of 10 rounds), invisible in frame time and GPU ms a second on
  this desktop; a GPU with less headroom (the phone, which this stage did not touch) was not measured.
- `checks11e.ps1 -Parts dragq` (the drag without the timestamp hook, gl as the control) was not run: optional,
  out of time.
- lossrv9d's device case under `gfb=auto` still races the first picture (s11c's item, confirmed on both builds);
  the PixiJS shader errors in lossrv_webgl repeat (n 2).
- The Paseo daemon worker spinning one core: worth a look before the next timing stage (not touched here).
Viewed: `fbe/faults_sheet.png` (all 12 first loads): a whole maze in every one; auto's shot is the faster load's
earlier settle.
