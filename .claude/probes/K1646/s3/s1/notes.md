# K1646 s1 probe notes

Tools (copied from K1687/K1688/K1696 probes): cap.ps1 + run1.ps1 (captures),
winmap.mts (`npx tsx winmap.mts <src abs> <capDir> x y [half]`, the mirror's
winning term per pixel; env DROPK=k1,k2 disables corners), corners.mts,
pieces.py, ovl.py, crop.py, mk.py, page.py, kcount.mts, jacmp.mts, timing.ps1.
out/m0/{A_3,A_4,A_6} = K1696's master captures (src = bb270a0c5).

## Diagnoses (mirror, master captures; observed = winmap terms)

- Ring A_6 (2153,676): c55 starts at j160 (T on c73) and crosses c73 at j161.
  The eye between c55 s0..1.5 and c73 s7.6..9.4 is ~2h wide, so its inner
  borders are buried except a small opening. Ink there: c73 side -1, c55 side
  -1, kind6 vtx c55/c73, fillet arc k192 (j160). Corners k192 (j160) and k195
  (j161) coincide at (2149.9,682.4), r 0.2 px (tight).
- Specks A_3 (875,614): c64 is a 0.62-long bridge j138 (on c62) -> j73 (on c31).
  Speck C = fillet arc of retry corner k249 (j73, ext 1, r 6.2 px, T a on c64
  at s 0.055 = the far end near j138). Speck A = c62 side +1. With k249
  dropped the region fills with c31/c64 sides and k160 (j138).
- Spike A_4 (1838,661): c40 hairpin; spike = c40 side +1 only, no corner within
  30 px. Inferred: the two legs fold into one piece, no own-fold burial away
  from a junction, so the inner band past the cusp makes a miter spike.

## Spike experiments (mirror only, eval.ts; reverted, kept as foldcap_v5.patch)

Tools: mirimg.mts (mirror ink over a box -> .bin; env GF_CAPML, GF_CAPDBG,
DROPK), mirpng.py (capture crop beside .bin renders), grid2.py (x lost, N new),
mdiff.py (changed px + clusters, thr 8/255), pix.mts (per-piece terms at PIX),
segs.mts, rng.mts/rng2.mts (piece ranges), xdbg.mts (foldCap's X, r/L at PIX).
Full-image bases: out/v/{A_3,A_4,A_6}_base.bin (GF_CAPML=0).

- Observed: spike pixels (1837-1841,656-663) are c40 p0 band (d/h 0.624-0.68,
  inner edge 0.623) with no burial term: no other same-surface piece has pd<h,
  so neither the s27 loop nor foldD (inOther only) runs. The paper below it at
  (1837-1839,664-665) is a burial, not geometry: samples on the line p->X all
  stay band-deep (g/h 0.64-0.68), so a "paper between p and X" test finds none.
- v3, round cap where the mitre outruns 2W (local sin b * 2 < 1): spike gone,
  but A_3 clean Vs change: (1696,231) 53 px, (1899,1370) 5, (1550,1616) 2.
  local sin b: spike 0.335-0.453, A_3 Vs 0.38-0.50 -> no ML separates them.
- v4/v4b, gap test along p->X (thr h-W-2aa, then band edge, 1 px samples):
  0 px anywhere (see above).
- v5, mitre limit from the legs' angle at X (L = W/sin(a/2), cut r > L):
  spike 19 px lost, A_6 0, but A_3 (1899,1370) 5 px and (1699,232) 3 px lost
  (r/L 1.04-1.21; spike r/L 1.0-1.74). A margin of 1.3 L keeps A_3 but leaves a
  3-row stub (r/L 1.0-1.14 at y 661-663).
- Verdict: the s32 LONE FOLD note holds; no angle or mitre-length gate tells
  the spike from A_3's clean points. Spike stays this stage.

## Specks and ring experiments (mirror; tables.ts reverted, kept as kfeet_v2.patch)

Tools: k249.mts (env J: a junction's arms + solveGfCorners' corners), kfeet.mts
(corner list per scene; diff GF_KFEET=0 vs on), cinfo.mts, pagek.py (the
candidates page out/page/index.html + sheet1/2.png).

- Specks A_3: k249 = retry corner (ext 1, r 0.358 h) of j73's pair c64 arm
  (bridge, the whole chain j73 -> j138, L0 3.07 h) x c31 arm (cut at 1.74 h).
  Its foot on c64 sits 0.88 h from j138. Dropping it (no ext-2 corner there)
  removes the specks but shows a small TRIANGLE EYE: the field has a real
  hole (d > h) between c64, c31 and c62; k249's arc covers most of its
  outline and the rest are the specks. So: the specks are a tiny hole's
  outline, partly filled by a retry round.
- kfeet v1 (drop a retry corner whose foot is within h of its arm's next
  junction): drops many clean retry rounds (A_3 5+, A_4 3+, A_6 6+). v2 (only
  where the arm runs to its chain's open end): A_3 only k249, A_6 none, but
  A_4 j25 (r 1.39 h) and j130 (r 0.57 h) clean rounds go to points: misses.
- Ring A_6: the ring is the full border of a tiny real hole between c55 and
  c73 (a paper slit shows inside it, capture and mirror). Dropping k192 and/or
  k195 changes 0-37 px (a notch at its top-left), never removes it.
- Shared cause (inferred, checked on the two crops): both the ring and the
  specks are outlines of tiny enclosed holes (paper narrower than the border).
  The fix class is a hole-size rule (fill a hole too small to read solid),
  which needs hole detection: not a corner gate. That is a look call for Levi.
