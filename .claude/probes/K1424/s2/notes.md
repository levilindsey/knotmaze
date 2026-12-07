# K1424 s2 notes (agent, 2026-12-06)

Tools: copied from s1 (prefix k1424s2-), plus `batch_m.ps1` (BIG captures of one build) and
`crops.py` (one or more junctions, several shots side by side). Builds: master 3529e02f4 in
`$env:TEMP\k1424s2-master` on 5945; after in `$env:TEMP\k1424s2-after` on 5946.

## Item 1, A_4 wedge (border look)

- Observed (code): `lkRoute` writes only `lkCo.rgb` (o1). The border look's composite (LOOK_COMP_FS,
  uLook 1, no reveal FX) paints the interior from o2 only: `ia = hh.a * cov * (1 - lkE)`, hh = (lkHiC,
  lkHiA) = (uGold * lkgp, lkgp...). So neither the band nor its web suppression reaches the border look.
- Observed (paint_state.ts writePaintItems): every arm of a routed junction drops its paint caps
  (routedArms), because the band is meant to paint the junction. In the border look nothing replaces
  them: the inner corner (third arm's fan pixels, lkgp 0) shows paper.
- Observed (capture, master A_4 gf): on vs off (routes []) differ at 4 of 8 junctions (109, 107, 16, 15:
  ~500 px each, max 216): the caps coming back shrink the wedge. Stage 1's debug build marked o1 only,
  so it showed nothing on A_4.
- Fix plan: lkRoute also carries the band's gold amount (inout gp): suppression -> 0, band -> mix by cov
  with the arms' paint (lkPaint at the same samples as lkMat); the label site passes lkgp, so lkHiC/lkHiA
  carry it. o2 is read only by look 1, so fill and both are untouched.

## fix2 (kept-sample index), 19:00
Cause: the band's sA/sB and disc samples were RAW sample indices (arc/arcPer); the look tables count KEPT samples (exact repeats dropped; open chains carry 5-12 at their ends) plus a leading extension vertex. A_4 72:6 read 5 samples past its slot, beyond the span: no gold at the band corner (grey wedge border, pink gradient fill). Fix: GfRouteTable.keptAt maps raw to kept for heads + discs (fan bake keeps raw); lkMat adds the extension. Crops zK (16/109/107/15), zL (109 zoom): 16 whole in both looks; 109 corner gold, a paper notch remains at its right.

## checks, 19:15
- npm test green (264 files, 3314 tests), npm run build green; no golden or shader pin moved (none failed, none edited).
- No route (rest_caps.ps1, moves 0, BIG): master vs fix2 572 px on A_4 and D_1, all in the header SHA text (x 2265-2369, y 110-116): 0 px in the scene.
- A_4 route walked, outside every disc (outside.py): master vs after 0 px, master vs fix2 0 px.
- Band px (analyze.py an_fix2): A_4 border 16781 -> 17611 (0.874 -> 0.918 of A_4f today 19194); A_4f gf 17988 -> 18134. Border vs gf's own fill look 0.971.
- lossmap.py (zN.png): the rest of the shortfall is concentrated beside the turn (338-535 px a junction at 109/163/16), where today's band is filled by its corner; gf's band stops at the thread. Not fixed.

## s7, L, load noise, time (19:28)
- s7 total 3770 -> 3754 (IoU min 0.857 -> 0.872, med 0.917 = ); L 8093 -> 8071 (IoU min 0.752 =, med 0.890 =). Per junction 4 IoUs dip <= 0.009 (s7 151, 152; L 94, 5), s7 153 0.857 -> 0.888, 159 0.871 -> 0.900.
- The dull stripes (s7 0, 151, 152, 159) are gone; at 151/152/159 and 153 the third arm's stem colour now shows in a small notch at the band's inner side (today has gold there). Same as ji153's notch: a separate cause, not fixed.
- Load noise (A_4, route walked, BIG): master vs master2 0 px in the whole frame; master vs fix2 0 px outside the discs.
- Pass time (time_ab.ps1, perf lock): master p50 7.64 / mean 11.48, fix2 p50 9.01 / mean 11.94, master again 7.71 / 11.49: NOT level (p50 +1.3 ms, mean +0.45, p95 -0.7). Unattributed between a60879da0 and e9112a3ed; lkMat's two dependent fetches are a guess, untested.
