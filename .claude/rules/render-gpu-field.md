---
paths:
  - "src/render/gpu_field/**"
  - "test/render/gf_*"
---

# Render lore: the per-pixel field on the GPU (K1362, rp=gf)

rp=gf draws form B's junction look per pixel: main builds tables
(`tables.ts`) from the field scene export, `gf_pack.ts` packs them, and
`gf_pass.ts` draws `gf_glsl.ts`'s program. Off by default. The stage
briefs and handoffs are `docs/design/K1362_*.md`; their numbers are
not repeated here.

**The border look (`tlk=border`) under gf is gf's own** (Levi, 2026-11-17,
shown today's thin, dim, section-tinted strokes beside gf's thick
near-black strokes on both edges: "Keep gf as it is"; K1455,
`.claude/probes/K1458/live/sheet_border.png`). Do not move gf's border
strokes toward today's, and do not use today's border strokes as a bar.

## Tables

- `buildTables` is bit-identical to its pre-Muse output (digest
  `.claude/probes/K1362/k1362t1_digest.ts`). Hold that: a 1e-13 drift
  in an arc length (hypot to sqrt) moves corner floats by up to 0.1
  and once changed a frame's bin lists, because the corner track
  flips projection segments. A speedup must keep the corner solve's
  input bits, or change the solve under a new gate argument
  (`K1362_t1_muse_tables.md`, addendum 2).
- THE CORNER RETRY (K1482 s23; on with `gfh=1`, `gfk=0` turns it off): where a corner pair's first solve gets no
  rounding (r = 0 or none), a second try with a crossing's cut on its arms extended GF_KEXT h, drawn only under
  home membership (ink only: no D raise, no cover; `retryForm`). Two gates: radius >= GF_KRMIN h, sag r(1/sin(th/2) - 1) <= GF_KSAG h.
  Off, the tables carry no `kExt`/`*Alt` field (`gf_k1482_switch.test.ts`). K1524 (Levi, 2026-11-19: "take the
  rounding") made it the page's default. A Node build still defaults to off: set env GF_KRETRY=1 to match the page (K1536).
- GAP JOINT FLAGS (K1482 s24): s18's UNDER rule in `gapJointFlags` holds about 270 V-corner joint sites on link A
  (an arm's outline meets the joint's outline: j63, j15, j148, t57e). Gating it on dN >= reach removed t81s's tick
  but opened all of them (3902 px at 274 places, backed out in 6e0a51c2f). dN, dM and an offset-fold proxy do not
  separate t81s from them. Diff a gap-flag change over all of link A's border look; the mirror has no gap cuts.
- THE JOINT FLAG IS WHY CROSSING GAPS ARE MISSING (K1584 s1, a candidate, not approved): a flagged side has margin
  -1 px by design, and the flag sat on 467 of link A's 1,400 border exits (A_8 451, D_1 392), s18's under rule on
  269 of them. `GAP_JOINT_UA` 0.1 keeps s18 only on slots within that arc of a member under sample: gaps open at
  about 130 places a maze (150-180 on D), all brighter, but one border also opens at s18's named sites (j15, j22,
  j148, j88, t65s, t80s, t57e); arc gates of 0.3 and up put every flag back. A plain gap is 0.07 world, 3 px.
  Count with `.claude/probes/K1584/s1/gapcheck.ts` (handoff in `docs/design/K1584_crossing_gaps.md`).
- GOOD, TINY AND NO GAP (K1584 s3, waits on Levi's look): the good gap is the full cut (margin 0.07, fade 0.14); the
  tiny one is K1458's clearance scales at their floors (0.5, 0.45), from a joint room measured to the joint ctrl less
  `jointClear` (the ribbon renderer's fillet reach, 1.72 on link A), which was 0 on most of those sides; no gap is
  the joint flag. s3 measures the room to gf's own joint corners (`gfJointArcs`: each corner's tangent point, less
  GAP_EXIT_PAD) and the joint ctrl less a fill half-width, and keeps s18's under rule per SLOT: on a side that room
  leaves short of the full gap (`tight`), on a slot past the side's room, and on a side with no joint. Per side alone
  it opened A_c j104's fused-joint outline (the slots past the room belong to the joint). All 21 mazes: full 22,402
  to 25,856 of 29,800, scaled 2,348 to 534, under rule 2,578 to 1,178 (link A: 862 to 1,080, 123 to 36, 204 to 95).
  This opens some of s24's V-corner sites (j88's x119, j22's x57); the over rule (about 170 a maze) is untouched.
  The room is per side, the min over every corner on the under chain: at A_4 t84e (x356, side +1) the lat -1 border
  fell from the full gap to the floor scales, the one place on 21 mazes where s3 shrank a gap. That side's lat +1
  border is joint-flagged 0.48 along chain 84, so its joint's corner likely sets the room (inferred; a room per
  border would be the refinement).
  Counts: `.claude/probes/K1584/s3/counts.ps1` + `cntsum.py`; handoff in `docs/design/K1584_s3_brief.md`.
- NO SIDE CLOSED BY A FLAG (K1584 s4, waits on Levi's look): the joint flag's over rule (s15/s17) and under rule
  (s18) are gone; each BORDER gets its own code (gap table: right border in x's fraction / 2048, left in z's / 1024,
  code round(fs*31)*32 + round(ms*31), 0 = closed). A border's room runs to its own joint corners' tangent points
  (the source's `jointLats` give each corner's side; lat 0 holds both), with no exit pad (the pad closed x256); the joint ctrl less a fill half
  caps only the window. No floors: the gap shrinks to what fits, 0 only when the corner sits at the over's outline.
  What the flags protected: a slot past a border's room closes it (the joint's own outline), and a border's cut ends
  where it first clears the over's fill, margin and fade (`GAP_END_PAD` past it; sc6 14..17), so an over coming back
  on the way into a joint (A_c j104) or past its end cap (A_c x111 by t48e) cuts nothing. 21 mazes, s3 to s4: full
  25,856 to 28,811 of 29,800, closed 3,076 to 264 (188 more keep over 0.8 of the border in the margin band and
  read closed). Where the border rides inside
  the over's margin into a joint, its cut still runs the ride (slits, A_3 x100). Counts:
  `.claude/probes/K1584/s4/counts.ps1` + `cntsum4.py`; handoff in `docs/design/K1584_s4_brief.md`.
- CONVERGING OUTLINES (K1482 s25, no fix): a third corner try for arms cut behind their root added ticks (backed out,
  edd983c0f). j15's Z spike is no corner: chain 70's start strokes over chain 5, whose group-15 arm its crossing with
  chain 70 cuts, and burying that stroke opens the eye's outline. t23e's outlines run tangent (corner r <= 0.03 h).
  Diff the border look (gf_b2.png) at a luminance step of 6: its ink is only about 30 levels off the paper.
- THE RETRY'S THIRD BOUND (K1482 s26, `GF_KXB`, tables only, so the shader and `gfk=0` are untouched): a retry
  corner whose DRAWN arc (tangent point to tangent point) runs more than `GF_KXTOL` 0.15 h into the tube of a pass
  OVER its arm (pinZ < 0) by the corner's own chain is grown again with that tube as a third bound (pass 2); the
  arc's buriers skip cA/cB, so nothing hides that arc (j50's wedge: r 0.672 -> 0.432 h). Every other retry corner
  keeps its growth bit for bit: on link A j50 is the only corner that moves. At 0.05 h t6e (1.4 px in, no visible
  defect) also triggered and its clean round shrank 1.54 -> 1.43 h: trigger only on an intrusion one can see.
  Measured on link A, three wrong forms: the whole ball against every pass shrank
  nearly all 109 retry corners; the whole ball against own passes, t34e, t30e and t21s (rounds Levi took) to points;
  the drawn arc against own passes over AND under still cut t30e and t21s, whose arcs run over an UNDER pass (arm
  z +0.93, the right look). Bounding the growth everywhere (no trigger) also dents clear corners by up to 0.012 h:
  the growth probes radii past the final r. j4, j47 and j59 are crossings by OTHER chains (tiny or no ball), and
  t84e/t45s have no retry corner: they need a corner solved against the crossing's outline, not a smaller ball.
  Two loads of one hash can settle on views 2e-5 apart (21.29684 vs 21.29682): compare `gf_b2view.txt` before a diff.
- THE POCKET INCIRCLE, REJECTED (K1482 s28, `GF_KXO` at 1d7facd32, not landed): an ink-only retry corner on the
  ball tangent to both arms AND the crossing pass's outline left the five sites as they were on the GPU (j4 4 px,
  t84e 0; j47, j59, t45s found no pocket) and turned 22 V points Levi never named into rounds, some with a spur or
  step (t10e, j95, t44e, t77s). At j4 a 10 px paper eye sits between chain 82's -1 outline and arm a0's (square at
  its bottom left): a 3.5 px round on that 90-degree corner moves ~3 px. An ink-only arc only adds ink, so a wedge (t84e) needs
  paper. The mirror (kRetry, `withHome`, `GfEval`) matched the GPU's border ink at j4, j139, t56e and t10e: judge
  a candidate there before capturing.
- HOME BURIAL (K1482 s28, in `retryForm`: `gfk=0` and home-off byte-identical): a piece outside every group heading
  into group B (its ramp's, or `mhb`, its arm's home while left out for depth; in its surface id -1 - j - MAXP(B + 1))
  inks no deeper inside B's other-chain tubes than their band (pd[m] < h - W): stub ends mitre (j47, t45s, j59's stub).
  Only against partners at z 0 (|z| ramp 1e-4..1e-3 since s29; t56s's partner dips under, its outline is the over-pass
  line), z read as pkey + pd zK: a packed P1 never sets ps (depth(ps) there bit t56s on the GPU only). t84e is out of
  reach. s29: s28's 0.004..0.02 still took t56s's corner (1040,267): chain 28 ramps into group 64 there (homeRamp
  0.12) and chain 56 reads |z| 0.005 at its tent's foot. Out of every window the read-back z is 0 to ~1e-8 (float
  bits), so the tighter ramp moved 4 px on all of link A in the mirror, 1 px on the GPU, all ink put back.
- SIDE-FACE BURIAL ALONG A TANGENT RUN, REJECTED (K1482 s29, 1bb6f9c19, dropped in e66fe43b4): j59's step (1030-1045,
  1503-1524) is chain 43's band plus chain 23 (stub t23e) running ALONG chain 7's outline, not across it. Burying the
  under band inside the over pass's tube along that run opened the white sliver's border at j59 (a gap mid-strip);
  with a tolerance (TOLG) it left a flag tick and a hairline at t84e and removed a whole outline left of it; a round
  cap at the run's end leaves knobs. t84e's own-fold piece band (k159 against chain 84) needs paper, not burial.
- FOLD SHIFT (K1482 s27, side faces' burial in eval.ts and gf_glsl.ts layers(); zb's regex and ko's text follow it): a
  side point q sitting fo inside its own piece's tube (a swallowtail fold) is buried by another piece m only past that
  fold: m's distance + fo. t4s: chain 4's arm-extension end disc rides chain 66's spine, nibbling 66's -1 fold into a
  step and a pinhole. Unfaded, a deep fold (j58, 0.14) drew a stray line in a fill: fo fades out over 2-4 aa of depth.
- t81s (K1482 s27): its tick pixels are unfolded (own distance h): chain 45's +1 corner sits 2-3 px below
  chain 9's outline, and the flagged short cut keeps 45's out-leg from that corner up to 9's band (all slots k348-370
  of 9:45 carry bits 3, so no flag switch separates it). Levi, 2026-11-20: "we want the step". It is NOT a fault and no
  stage removes it; a rounder step corner would be nicer (an idea in LEDGER.md).
- IN-LEG RUN-ON, REMOVED (K1482 s30, 05155fa4e: `gapRunOn` + `lkRun` in gf_look.ts; reverted 2026-11-20 on Levi's word,
  K1545): where an under pass's side offset folded just outside the over outline, it drew that side's outline as the
  in-leg's straight line into the over outline and dropped the out-leg's. It cleared t81s's nub and turned six round
  hooks into points (j51, t28e, j83, j31, j161, t61s; 14 groups on link A). Levi: every one is "very bad".
- THE UNDER PASS KEEPS ITS WIDTH AND ITS HEADING (Levi, 2026-11-20, binding): where a thread goes under another, its
  two outlines must read as one thread of constant width travelling in the direction that lines it up with itself on
  the far side of the over thread. A round hook does that; a point or a straight run-on narrows the thread and turns
  it. Never trade a hook for a point. s30's design (tags in V1's fraction, the anchor-reach rule that t56s needed) is
  in 05155fa4e and `docs/design/K1482_s30_t81s_inleg.md`.
- END-ARM BURIAL (K1482 s34b, ac4387f28; in retry programs only: `gfk=0` builds are byte-identical; j15 on link A):
  the border of a thread's last stretch, drawn on top of the thread it ends on, left a spur beside a small eye.
  `tables.ts` `arms34()` gives each arm a code `a34 = (C + 1) * 2 + e` (e: the arm is rooted at its chain's open end;
  C: the chain that cuts the arm at its root, counted only when that crossing lies 2 or more of arc from every arm of
  C in the group); `gf_pack.ts` stores it in the arm record's second texel (.z) and its key copies. `eval.ts` (`m34`
  in `member()`, kept per piece as `p34`, the face term in `layers()`) and `gf_glsl.ts` (`T34`) apply ONE form: j's
  ink is buried with the s28 mitre when j sits on an end arm, the partner piece is on another chain in the same group
  (or its home group) and the partner's arm is cut by j's chain. It fires at 1 place on link A (j15, 39 px) and 1 on
  muse_hash, none on ring / def / g41_user_tw64 (`.claude/probes/K1482/s34/wd34.ts`); +6,180 chars of retry shader
  text, no measurable compile or table cost. Brief and handoff: `docs/design/K1482_s34_j15_spike.md`.
- NEVER REMOVE A THREAD'S BORDER (Levi, 2026-11-20, j59, binding): "It's completely removing a border and consequently
  widening the thread and destroying the visual indication of where that thread is and how it aligns with others". Two
  borders lying close together (j59's "doubled band") are two threads' edges, and both stay. A rule that thins, merges
  or drops one fails the look whatever its pixel counts say: before offering an outline change, check that every
  thread at the place still shows both borders, its width and its heading.
- NAMED PLACES ONLY, AND THE ALL-MAZE LOOK (Levi, 2026-11-20: "Do it", to Claude's proposal after stage 37's ball
  candidate cleaned 8 places and broke 2 on sister mazes; K1577, K1578): (1) no rule stage for a kind of place Levi
  has not named; the work is the places he named, in his order. (2) A rule fires at every place of its kind on every
  maze: a candidate gets no card on the decision page and no pick from the coordinator until EVERY changed place on
  ALL the test mazes (A_3 to A_d, D_1 to D_a) is listed (the mirror's list first, captures confirm) and the
  coordinator has looked at each against the start. One broken place (a slit, a notch, a lost border) means: not as
  built.
- BAND END ALONG A LONE OVER PASS, REJECTED (K1482 s31, runT in fe7b8f127/caee39847, backed out after them): narrowing a
  group's side band and cap to W*t where a lone over piece faces its outline point within 5 aa cleared j59's step (t23e,
  153 px) but also tapered every other band tail it reached (t81s, t76e, t53e, t36s...): those are short wedges running
  into the over outline (s30's run-on), and lost them to blunt ends, dots and hairlines. Only the run's length tells j59
  apart (gap 1 h up the band's chain: median 1.3 px at j59, 3.4-11 px at the wedges, but per-pixel spreads overlap and a
  per-piece gate leaves islands): gate on a per-(chain, over pass) run length baked in the tables. Probes: copy
  `GfEval.eval()`'s result, which is one reused object.
- SIDE-RUN GATE, REMOVED (K1482 s33, merge 928ed154a: tables.ts `sideRuns` -> `rtM`, chain texel 3 .y, eval.ts runT /
  gf_glsl.ts RUNT in retry programs; reverted 2026-11-20 on Levi's word, see NEVER REMOVE A THREAD'S BORDER): it
  narrowed chain C's band along the one chain M its tube lies BESIDE (never nearer than 1.945 h, within 2.03 h over
  >= 0.6 h), which at j59 (t23e, 153 px) took one of two close borders away, and cost ~9 ms of table build. j59 as it
  was before is the look Levi called fine. Design and numbers: `docs/design/K1482_s33_j59_run_gate.md`.
- LONE FOLD (K1482 s32, eval.ts foldD past `!inOther` behind env GF_S32=1, gf_glsl.ts `loneFold`, NOT applied: in the browser the redraw stalled): t84e's dark patch was a
  hairpin folded into ONE piece away from any junction, so no tube burial and no s7 fold applied and both inner bands
  inked past the cusp. The fold's other run now buries q there only on evidence of a step: cos > 0.62 and q in its tube,
  plus a sibling piece on another surface within arc 2 (cos > 0.7), a foot homed in a group but in none, or a foot out of
  p's group; a D search (tangents at arc +-0.3) only when the plain one finds no fold. A bare angle gate cannot tell t84e
  from the clean points at 1689,224, 1571,252, 1895,1358 and 1543,1602 (C1, C2, CH 0.55, R, Z all notched one).
- INHERITED WINDOWS AND THEIR DEPTH GATE (K1604 s11, 40a67f60f; s14): an end chain E leaving a junction beside a
  crossing of its through thread U (O over U) inherits that crossing's window (`gf_inherit.ts` bakes, flagged arcs
  only), so O cuts E's outline with the soft fade at the crossing's angle; row 9 (A_3 x73) is the look Levi approved.
  The inherited far term in `lkGap` cut only where O lay above the pixel (z > key + zt), a hard gate: at row 11
  (A_3 x166) O's depth tent crossed it mid-fade and drew a straight edge (zN -0.0035 no cut, the next row 0.049 and a
  0.65 cut). Three tapers, none landable (s14, captures on A_3/A_4/A_6, pages under the probes' `out/pages/`):
  (1) below the gate (d8312b3a9: by the arc along O to its nearest rise above the key, 0.4 in four steps each way,
  and the depth below it, 0.2): rows 11, 12, 13, 17 and the K1635 places turn gradual and row 9 holds, but it ADDS
  cut where master had none and breaks about 11 unnamed places (a V corner, a hook, a loop's border, Y joins);
  (2) above the gate only, by the arc to O's nearest fall back to the key, ended at 0.2 above (ae7a99482), and
  (3) the same by arc alone (0f2a01877; within 15 levels of (2)): only ever less cut, closes a few steps and a slit
  (A_6 (883,1024)), but at rows 11 and 12 and most fade starts it leaves a dark block and then a step: removing
  cut past the gate moves the edge instead of softening it. Rejected in the mirror: a two-sided gate (moved row 9);
  a taper by depth slope (new edges where the tent's foot is flat); the below-gate arc search without the depth
  bound (blotches where O lies deep under). Row 12's J end (a square grey end, E's border cut to about 0.36
  against U's border cut whole) is the same as rows 5 and 6 and is not the gate.
  Tools: `.claude/probes/K1604/s14/` (`gapmir14.mts` mode s14 with `K14_SIDE=arc`, its `--diag` maps).
- THE TAPER FLAG (K1604 s16; Levi approved taper (1)'s look at the good places and the joins): taper (1) runs only on
  a window master's hard gate already cuts. `gfInheritRows` bakes per kept arm a flag `mc` (header slot 11, gap
  table slot B.w, `iTp` in `lkGap`): 1 when one of three border samples (h-W, h-W/2, h-aa off the arm's side) has
  cut > `INH_MC_CUT` 0.05 with O more than `INH_MC_E` 0.15 above the key there (`inhKeyDepth`, = `GfEval.depth`);
  at 0 `rz` is master's gate exactly. Without the margin (E 0) it returns every "no master cut nearby" place to
  master (a4loop, a6_899, a6_1500, a6_883b, a4_1103, a6_2288; 3-11 px of the approved fade stay on the stub across
  the crossing, whose arm master cuts) and keeps every good place and join (best margin 0.23-0.91), but the touching
  places are mc 1 like the joins. E 0.15 also returns a4_1950 (0.03) and a3V's point (0.07) to master, plus 7
  unnamed places where taper (1) greyed a border beside a near pass; a3hook (0.77, 0.90) and a3V's lower stub (0.87)
  read like joins and stay taper (1). Mirror: `.claude/probes/K1604/s16/` (`mc16.py`, `mcsrc16.mts`, env MCE).

## The pass on the Pixel (stage 4, `K1362_s4_shader.md`)

- Cost follows the per-pixel arrays (MAXP pieces, MAXK keys), not
  the work done: the register footprint sets occupancy. A smaller
  program in front ("tier") handles most pixels; `GF_TIERS` default
  p3/k2 with ramps, then the full program.
- Stage 9 confirmed it on the Pixel: capping the tier's surfaces at 3
  (`s`) and keeping the label as a running best (`lab`) cut def,
  muse_hash and fat by 17-19%, while cutting work without shrinking
  arrays (`fast`) gained nothing.
- Stage 10: dropping a per-piece array pays on the Pixel (the ramp
  group and value folded into psurf, the key reusing ps: 33 slots to
  24, -8 to -11%); packing two arrays into one (lh, cs) or rebuilding
  values from the segment index (kq) is slower. `GF_TIERS` is
  t32rlgyc3. The layering is about 6.2 of def's 11.7 ms.
- Stage 11: per-surface and corner-key state folds (`v`, `a`, `d`, `e`)
  are within noise on the Pixel. What costs is the corner code (def
  3.1-3.8 ms: layers()'s use about 2.25, the scan's keep loop 1.6; fat
  0.8-1.2 though it has no corners, so that part is compile shape), the
  face loop (about 4.2 of the 6.2 ms of layering) and divergence (1.1 /
  1.7 / 0.4 ms on def / muse_hash / fat). Cutting layers()'s corner key
  loop alone is slower: measure every cut. A MAXK 1 tier routes 2.7% of
  def to full and costs 3.75 ms; MAXK 0 does not compile (compile the
  corner code out instead). Stage 8's burial exit (`bx`) is 8-97 px off
  full on 11 of 12 scenes on the Pixel: do not revive it. Run noise is
  about ±0.5 ms on def; the bench keys on the variant name, so repeat
  one as `aid@<tier>`.
- Stage 12: choosing the program per frame pays. `GF_TIERS`
  t32rlgyjfc3 draws a frame whose cells list no corners with the corner
  code compiled out (fat 7.95 -> 6.80 ms at 822); other frames draw
  t32rlgyc3. Routing corner-free CELLS to that program is exact but
  about 3 ms slower on def and muse_hash. The one-pass face loop (`fj`)
  is slower with corner code and gains only on fat without it. Alone,
  def's corner-free cells (55% of pixels) cost 5.72 ms, its corner cells
  8.17: both halves need less per-pixel work.
- Stage 13: a per-cell layering order is provable on only 81-99.9% of
  ink (def 94.5%, muse_hash 81.2%), and dropping the per-surface state
  saves only 0.2-0.4 ms on the Pixel: the cell order is closed, and the
  face loop's work is the cost. Stopping the face loop at the first
  opaque surface (`lz`) is exact but slower (dynamic array indexing).
  Skipping a face that cannot beat its surface's running maximum (`fs`,
  exact since every factor is in [0, 1]) pays in the corner program
  only: `GF_TIERS` t32rlgyjfFkc3, def 12.55 -> 12.01 ms at 822.
- Stage 14: corner-cell pixels keep 0/1/2/3+ corners on 44/49/7/0.5%,
  so the corner code costs by its compile shape, not its trip count. A
  pruned corner list (`P`, 2.85 -> 1.21 walks per corner-cell pixel) is
  level on the Pixel, and so are T O G I M H and their stacks (all
  exact there, 12 scenes). Only the tangent faces' D factor in the skip
  (`kd`) pays, about 0.2 ms on def and muse_hash: `GF_TIERS`
  t32rlgyjfFkDc3, def 12.17 -> 11.97 ms at 822. The corner levers are
  spent (`K1362_s14_corner_loops.md`).
- Stage 15: depth classes (`zc` `zb` `zk` `zf`: a small P0 writes
  `gl_FragDepth` to route each pixel to P1 or full) cut the PVR offline
  compiler's temps from 99 to 41-76 (`k1362s15_pvr.ps1`) and are exact
  on the desktop, but on the Pixel they are 1.6-1.8 ms slower on def and
  muse_hash (fat 1.2 faster; p15b, 822). Fewer temps did not pay there;
  the depth write may cost the tiler more (inferred, not isolated). Do
  not rank Pixel forms by the compiler alone.
- In motion the pass is not the Pixel's limit (K1369 s1,
  `K1369_s1_motion_budget.md`). rp=gf moves the knot only at its build
  rate, 9-14 per second (one build in flight, a frame-locked round
  trip), against today's look's 17.6-23.7 fps; its higher frame rate
  redraws the same tables. Main keeps running the ribbon pipeline gf does
  not draw, and under gf shares the big core with the physics worker,
  which halves the drag's sim/wall. The GPU idles at 499-748 MHz.
- K1369 s2 (`K1369_s2_motion_rate.md`): under gf, main skips
  `renderer.update()` while builds are in flight, and the hidden fans
  are off. Two more cuts are exact (`k1369s2_lean.mjs`) but were
  probe-only at merge, because the pluck reads the full solve's
  `eraseExtentPos` / `overHalfPos`:
  - `lean`: the gap solve writes only `bindingPoint(over)`, the one
    output gf's gather reads;
  - the fill extrude is skipped.
  On the desktop drag, two builds in flight plus lean install 47 a
  second, against today's 35-37 fps; main falls from 930 to 525 ms/s.
  Sim/wall is .015 lower: the physics' cost per substep tracks main
  plus the gf worker's busy time (inferred). The slice pool takes only
  junction-free builds, so def (185 arms) builds whole on one worker.
- K1369 s3 (`K1369_s3_lean_default.md`): lean is gf's default (the
  `RibbonRenderer.lean` flag), and a live pluck runs the full solve.
  On the Pixel, depth 2 installs 51-54 builds a second in the intros,
  against today's 18-33 fps, with sim/wall intact. In the drag it
  installs 40-44, but sim/wall falls to .49-.51, against today's
  .67-.71 and depth 1's .74-.81: the physics worker waits 239-335 ms a
  second for a core. So `DEPTH` stays 1. Lean leaves `underWindows`
  empty (K1387) and the footprint widths stale (K1388).
- K1369 s4 (`K1369_s4_snapshot_channel.md`): depth follows the gesture
  (2 at rest, 1 while a thread is grabbed). The opt-in snapshot channel
  (`__knotGfOpts.chan`) sends the physics' state straight to the gf
  worker, which samples, gathers and builds. Its output matches main's
  path exactly. Pixel results:
  - intro-d: 45 builds a second, against today's 33 fps;
  - the drag: 25-28, against today's 17.
  Sim/wall follows the physics worker's share of cpu6: a busy gf worker
  lands there 15-50% of the time. One build takes 16-19 ms at full
  mid-core clocks and 23-28 ms when they drop, so 60 a second needs a
  build under about 12 ms, or a split across workers (K1386).
- K1383 s1 (`K1383_s1_gf_reveal.md`): the appearance reveal under gf.
  `gf_reveal.ts` packs today's masks (`RevealFx.widthMulFor`) into a
  per-chain knot table (knots only where the mask changes: exact under
  the linear interpolation both use), and `revealForm` derives a reveal
  variant of each program (`d /= rvm`; a corner shows only when both
  arms are full), compiled on the first revealing frame. Outside the
  reveal the pass draws the original programs, and the tables digest is
  untouched. The channel stays closed until the reveal ends. On the
  Pixel it costs +0.4 ms of main per frame (the table build). Depth 1
  outside the reveal cut intro-i to 19.5 builds a second (sim/wall
  .87-.91) against depth 2's 50-54 (.81; today's look 17.8 fps at .84),
  so the depth rule stays by gesture alone.
- A tier is exact by construction: on overflow it sets a flag,
  breaks and discards, and the next program draws that pixel.
- Routing is by stencil (EQUAL 0, INCR). The LAST program uses KEEP,
  so the Pixel tests the stencil before shading. A routed program in
  the middle writes its route through a discard, so the Pixel tests
  late and shades every remaining pixel: a whole extra pass. Hence
  one tier in front of full, not more.
- Only an EQUAL 0 stencil test rejects early on the Pixel: a program
  behind EQUAL class+1 shades everywhere (stage 5; cause not
  isolated).
- Routing is spent (stage 5, `K1362_s5_tiles.md`): t32r's tier
  already takes 99.7% (def) / 100% (muse_hash) of inked pixels, and
  every exact tile route (quads per class, stencil masks) was
  slower; tile quads alone cost about 4 ms, and the route's CPU
  20-70 ms on the Pixel's main. Cuts now have to shrink the
  per-pixel program itself.
- Keys per bin (stage 6, `gf_keys.ts`): each chain's u range is split
  into bins holding pin search bounds and candidate arms, widened by
  half a bin each side so a bin picked one off by float error is still
  exact. Every program reads them; `#ifdef OLDKEYS` keeps the old full
  ranges for A/Bs. keyBin's two rounded quotients are in K299's
  registry (`paint_ring_lap.test.ts`).
- Desktop gains do not predict the Pixel (stage 6): the register form,
  constant trip counts and packed per-piece state (`gf_reg.ts`, bench
  forms only) were all slower on the Pixel; the pack was faster on the
  desktop, and its ivec4 group is what costs on the Pixel.
- Ramps stay inside the tier: a tier without ramps (t32, ramping
  pixels routed to full) was +5 to +9 ms against t32r on the Pixel, so
  any layering-once fold has to be exact inside the tier.
- The two-pass split (stage 7, `gf_split.ts`, bench forms only) is
  exact on the Pixel but gains only 1-2 ms there (12-37% on the
  desktop), and pass 1 alone (the scan) is 8-11 ms at 822. t32r is
  linear in canvas pixels with a large intercept (def about 8 ms +
  6.6 per Mpx): half of def's time does not scale with the canvas
  (K1376).
- mediump changes nothing on the Pixel.
- ANGLE (D3D on the desktop): execution continues past `discard`
  (write `discard; return;`; but in a function that returns a value the D3D11 translation drops that return, D3DCompile fails with X3507, the link still reports OK and the first draw stalls for ~30 s: set a flag and discard in main, K1604 s13), and a `&& !flag` loop condition was
  mistranslated (use `break`). So was a float `i < nk && cD > 0.0`
  (stage 14, 2-29 px off on 6 of 12 scenes): keep the loop bound alone
  and test the rest in a `break`.
- The GPU governor: a short pass at one per frame runs near 460 MHz
  against 1286 max; at the app's pacing the clock sits at 825-1100.
  Time passes back to back (sync4) and at frame pacing (frame1), and
  read the clock beside every number (`k1362s3_gpuclk.mjs`).

## Screening the GPU's picture (K1436 s2, 2026-11-17) and the cold load (K1468)

`.claude/probes/K1436/k1436_screen.mjs` captures a frozen K868 state in the fill and border looks at DSF 3,
and `k1436_screen_scan.ts` runs scan v2's band profile and strays on the screen's ink (labels and depth come
from the mirror's tables at the same pixel). `k1436_bar.ps1 -Ref <c>` is the A/B, untested end to end. Speck
tests need an 8-neighbour median (a 7x7 one reads every fade ramp as specks). Close the panel with
localStorage `knotmaze.panelOpen=0`, or it covers the knot.

COLD LOADS KILL THE GPU PROCESS (K1468, open): on a Chrome profile without the build's gf shaders cached, the
first draw of each multi-target gf program hangs the GPU main thread for 50-70 s and Chrome's watchdog kills
the GPU process; the context is lost, gf recompiles and it loops. So warm the profile once per build before
any capture (`--disable-gpu-watchdog` lets a cold load finish), count `webglcontextlost` on the app's canvas,
and when a load stalls look in `<profile>/Crashpad/reports` before blaming the build under test.
`.claude/probes/K1468/gfts.mjs` and `gputhreads.ps1` are the time series.

K1436 s3 (2026-11-17), THE SCREEN SCAN ON MASTER:
- What the scan reads. `k1436_screen.mjs` captures a K868 frozen state at DSF 3, in fill and border looks,
  under rp=gf. It also captures today's renderer (job.today) for the same state, so a crop sheet shows
  today | gf at one device pixel. `k1436_screen_scan.ts` finds cut / speck / rstray / vdip and labels each
  by class and site.
- h0 and h1 agree. On master, gfh=1 and gfh=0 give the same screen finds in every scene captured both
  ways. The mirror's 10x larger h0 count (dstray:tie, rstray:tie) does not reach the screen.
- Precision is 75% (40 sampled, cc1ee890). It drops to 0% on vdip:plain. Read a find on its today | gf
  tile before acting on it. The false classes are:
  - 4-5 px cuts at crossings;
  - cuts where gf's taper differs from today's ragged end (gf's border look is meant to differ);
  - V junction ends read as rstray:tie.
- The scan masks the markers and the head's glow from `meta.markers`, which is
  `__knotFabricRenderer().markers`, by world position and scale.
- Loads hang under load. Cold gf loads took 85-270 s, and some hung past 15 min with a lost context
  (g41_def_tw64). Cap each load (JOBMS) and retry. Close only the hung page: closing every page kills the
  parallel loads. Builds before fc520c2d also need `--disable-gpu-watchdog`.
- The frozen state is NOT always one state per build. In the bar's control, ring froze on 50dd4ffd in one
  load and on 0a0ee15e in the next.
- g41_user_tw42 froze on user_tw42.lightpaper's state, so its finds duplicate lightpaper's.
- The capture keeps a hash mismatch unless STRICT=1. A bar comparison needs STRICT=1, plus equal hashes
  across the pair.
- The bar's control PASSED once, on def and ring. The known-FAIL pair has not been run.

NEVER TERMINATE THE COMPILE WORKER MID-LINK (K1738 s1, 2026-12-08): terminating gf's compile worker on a fallback froze the GPU
process's main thread, and every present, until its in-flight FXC compiles ended (about 24 s: the `gfx=compile` fallback drew
at 34-35 s, not 11 s). It runs on. Skipping today's renderer's six load programs under gf was slower too (first pass 58-62 s
against 45 s; branch `k1738-exp`).
