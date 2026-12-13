# K1805 s9a: the under-weave layer and the grain on gf's WebGPU canvas

State: s7 and s8 landed (`be1da72d9`). Read Handoff 2 of
`docs/design/K1805_s7_brief.md` (its steps for this layer) and the
ledger items K1838 and K1839 as quoted in your prompt.

Worktree `.claude/worktrees/k1805-s9a -b k1805-s9a origin/master`
(`npm ci` there).

1. **K1838.** Under `&gfb=wgpu`, draw `fabric.underContainer` (head
   glow, reveal halo) in gf's WebGPU canvas after the backdrop and
   before the knot, from the layer's visible sprites (position, size,
   alpha, tint, the same gradient), with the Pixi layer hidden while gf
   draws it. Without the key nothing changes (0 px on A_4, D_1, L, the
   daily).
2. **K1839, the paper grain specks** (about 530 px, up to 230 levels):
   compare one speck's terms in the GLSL and the translated WGSL, fix
   the translation (and its table test), not the look.
3. If time remains: the wave ripple's edge strokes (about 230 px).
4. **Checks**: s7's kit (`.claude/probes/K1805/s7/`: same7, diff7,
   hold7; the kit and the effect shots as separate perf-lock holds,
   each under 25 min): the sameness table against plan 4.4's bar on the
   four mazes, the fog link and a ripple frame, crops viewed; the no-key
   0 px check; cold first picture under the key against 5.57 / 5.63 s
   and without it against master (n 5, alternated); tsc, `npm test`,
   `npm run build`.
5. Report: the table before and after, paths of the crops (the 3-5 that
   show it best, each scene's worst remaining place included, large
   enough for Levi to judge "equal enough"), what is left, a `Ledger
   items` list and the handle fields.

Rules: those of the s7 brief. Stop when done or at 1.5 h wall clock
(`Get-Date` now and at each milestone); then commit, append a
`## Handoff` here and report.

## Handoff (s9a agent, 2026-12-12)

Branch `k1805-s9a`: `436f8fc71` (step 1), `2f6bb8ccf` (step 2), then
this handoff. Step 3 (the ripple's edge strokes) was not started.

**Step 1, K1838: done.** Under `gfb=wgpu` gf's canvas draws
`fabric.underContainer`'s visible sprites between the backdrop and the
knot (`UNDER_FRAG`, one draw per sprite, `underQuad` from what Pixi's
batcher reads), and gf_app.ts hides the Pixi layer meanwhile. The
start thread's lighter top on the daily (s7b's red fan) is gone: with
the layer drawn, every scene's count equals s7b's layer-hidden count.
Under a live ripple the layer draws unbent (Pixi's filter bent it).

**Step 2, K1839: the specks are not paper grain.** Every pixel beyond 2
levels lies on a thread's anti-aliased edge. `classes.mjs` sorts them
(kit run of `436f8fc71`, `.claude/probes/K1805/kit/s9asame/`):

| scene | beyond 2 | fringe tie | out bytes 1 level off | other |
|---|---|---|---|---|
| A_4 | 530 | 41 (max 30) | 485 (max 4) | 4 (max 3) |
| D_1 | 871 | 57 (max 22) | 807 (max 4) | 7 (max 5) |
| L | 348 | 348 (max 50) | 0 | 0 |
| daily | 408 | 408 (max 45) | 0 | 0 |

The ties: the look composite's fringe search gives an unlabelled pixel
the label of the first labelled tap at the least distance in its 5x5
window, scanning rows in texture order. GL's rows run bottom-up on
screen and WebGPU's top-down, so an equidistant pair of labels went to
different threads. `fringeWg` (gf_backdrop.ts) reverses the row loop
in WebGPU's look composites only (plain and ripple), which gives GL's
screen order. That is plumbing: GL's text and the look are unchanged.
The build-time table holds the swapped texts (wgsl/sources.ts); the
table test pins both forms and that GL's text is not in the table.

The 1-level out bytes on A_4 and D_1 come from the field pass (a
precision difference in the field's arithmetic between the two
backends, not traced to a line). They show as 3-5 levels on the
canvas, are not visible by eye, and keep A_4 and D_1 below the bar.

s7b's 232-level pixel (A_4, layer hidden, one pixel at a V tip,
`k1805-s7` worktree `same7b/A_4u_crop0.png`) did not recur in s9a's
three A_4 shots (max 30 before the fix, 4 after). Cause not found.

**Table** (diff7, whole canvas, 3.84 Mpx; beyond = pixels more than 2
levels off; bar: 99.99% within 2):

| scene | s7b (`6aa1f967e`) | step 1 (`436f8fc71`) | step 2 (`2f6bb8ccf`) | bar |
|---|---|---|---|---|
| A_4 | 872, max 30 | 530, max 30, 99.9862% | 529, max 4, 99.9862% | below |
| D_1 | 1,603 | 871, max 22, 99.9773% | 871, max 5, 99.9773% | below |
| L | 1,036 | 348, max 50, 99.9909% | 0, max 2, 100% | met |
| daily | 1,454, max 45 | 408, max 45, 99.9894% | 0, max 2, 100% | met |
| fog | 2 (layer hidden) | - | 2, max 3, 99.9999% | met |
| wave ripple | 1,100, max 50 | 756, max 50, 99.9803% | not shot | below |

A_4 and D_1 keep the same pixels after step 2: the tie pixels there
also carry the field's 1-level bytes, so they stay beyond 2, at 3-5
levels instead of up to 30. The integer lanes were not re-run on
`2f6bb8ccf`; on `436f8fc71` they differ (cj.w: A_4 158, D_1 102, L 1,
daily 91; half.w: 10, 11, 17, 12), most with equal out bytes.

Crops: `.claude/probes/K1805/s7/out/s9a_q1/daily_rect.png` (before,
red specks on the blue and pink edges) and `s9a_fix/daily_rect.png`
(after, none); `s9a_fix/A_4_crop0.png` and `D_1_crop0.png` (the worst
places left: faint 3-5 level specks, equal by eye);
`s9a_final/ripw_crop0.png` (the ripple's strokes along both edges of
an outline, step 3).

**Checks.** tsc, `npm test` (291 files, 3566 tests) and `npm run build`
pass. Without the key, `2f6bb8ccf` against `6aa1f967e` is 0 px on
A_4, D_1, L and the daily (s2's cmpwg.mjs on hold7's captures, view and
hash equal). Cold first picture, n 5 each, alternated (hold7, tag
`cold9`, `.claude/probes/K1805/s7/out/cold9/loads.txt`):

| link | with the key | no key | master | no key - master, paired median |
|---|---|---|---|---|
| A_4 | 5.54 s (5.49-5.62; s7 5.57) | 12.97 s | 13.14 s | +0.15 s (-0.71 to +1.90; faster in 2 of 5) |
| daily | 5.55 s (5.51-5.70; s7 5.63) | 12.79 s | 12.94 s | -0.02 s (faster in 4 of 5) |

With the key the first picture is not later than s7's. Without it the
medians are lower than master's, and A_4's paired median is within its
spread: the no-key path runs none of the branch's code (`wg` is null).

**Left:** (1) the A_4 / D_1 field-pass bytes (trace one pixel's field
terms GLSL against WGSL); (2) the ripple's edge strokes (step 3), and
the ripple frame on `2f6bb8ccf`, which should lose its ties; (3) the
under layer unbent under a live ripple; (4) the integer-lane
differences.
