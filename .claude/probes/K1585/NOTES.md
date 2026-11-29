# K1585 s1 notes (agent working notes; findings so far)

Started 13:56 2026-11-29; 2 h cap at 15:56.

## Captures (outputs untracked under out/)
- m0: master fd553cee2, A_3 A_4 A_6 L, `&rp=gf&gfh=1&xp=off&am=instant&bgs=0&fw=0` (cap40pin, B2 still view).
  Done hashes: A_3 9df9cb02, A_4 264ab6b7, A_6 94ffb4dc, L 81a10242.
- m1: master again, pinned to m0's view + hash, with scene dumps (-Scene). Floor m0 vs m1 gf_b2.png: 0 px on all four.

## Census, first measure (census.py, union-of-tubes depth)
- Ink deeper than W + 2aa into the union of the junction's own arm tubes. A_3: 159 3-way junctions, 0 stubs.
- Flaw found: the union of tubes ignores the fillet fill, so a border that runs past its fillet tangent point
  into the filled concave corner is at depth <= W in that measure and is not counted. Next: body = tubes plus
  the fillet regions from the tables' corners (corners.mts dumps kCx/kCy/kR/kTa/kTb per junction), then
  erode by W + 2aa.
- corners.mts: 313 corners on A_3 at 158 junctions; ta/tb are the fillet's tangent points (|ta - q| = r).

## Census, body-aware measure (census.py as committed)
- Body = own tubes (dist to the junction's arm chains < h) plus each corner's fillet fill (triangle ta, tb, V
  minus the ball); deep = body eroded by (W + 2aa) px. Overrun = ink & deep, within R 1.2 world of the junction,
  outside foreign pieces (+3 px). Each 8-connected overrun component is a stub; its length = geodesic from the
  band pixels next to it to its farthest pixel, + 0.5 px, in thread widths w = 2h. `xing` = within 2 px of a
  foreign piece (a crossing next to the junction).
- m1 (master fd553cee2): A_3 159 junctions, 2 over 0.15 w, longest 0.178 w; A_4 166 / 4 / 0.217 w;
  A_6 164 / 1 / 0.192 w; L 159 / 0 / -.  7 flagged in all.
- Eye check (out/dbg/tips_m1_close.png, tips_m1_wide.png): A_4 j41 = a thread end's gap fade beside the body
  (not a stub); A_6 j36, A_4 j10 = tip on a continuous border (mask false positive); A_3 j6, A_3 j46 = a V
  where two borders meet in a sharp point, a pixel or two past the meeting; A_4 j74 = a '>' cusp at a tight
  corner (r 0.01); A_4 j120 = a '^' with a 1 px wide, ~4 px spike past the apex (tight corner, r 0.04), the
  only one that reads as a border running on. Sheets of 30 unflagged A_4 junctions and 30 of L: clean.
- So under five real stubs in all: per the brief, the class is already gone on today's master.
- Positive control: p0 = fe139583d (140abd573~1, before K1588's junction rule; Levi's note was 11-23, K1588
  landed 11-24), A_3 and A_4 as that build makes them (dark paper: census.py's ink threshold is now the
  histogram valley between the paper median and the ink mode, which reads master identically except A_4 j74
  drops to 0.1x w). p0: A_3 161 junctions, 11 over 0.15 w, longest 0.543 w; A_4 168 / 11 / 0.330 w. By eye
  (out/dbg/tips_p0_wide.png, stretched) the top ten are borders running into the body: the class, counted.
- Master with the same rule: A_3 2 (0.178), A_4 3 (0.217), A_6 1 (0.192); L draws no border ink in this capture
  (its threads are filled, no outline), so the class cannot occur there.
- The `xing` flag is too broad: most of p0's real stubs carry it. Do not split by it.
- Page for Levi: out/dbg/K1585_s1_levi.png (compose.py), p0's 4 longest over master's 4 longest.

## Tools
- run.ps1 / cap.ps1: serve a commit, capture (see headers). census.py: the count. sheet.py: contact sheets.
- corners.mts: `GF_SRC=<tree> npx tsx corners.mts <capDir>` -> corners_gf.json.
