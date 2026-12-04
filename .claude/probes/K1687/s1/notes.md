# K1687 s1 notes (brief: docs/design/K1687_s1_brief.md)

Tools (this dir; outputs under out/, never committed):
- cap.ps1: K1688 s2's capture driver (maze table A_x/D_x/L/K), pins from this dir's out/.
- run1.ps1: captures from an already-served build; `-Port -Tag -Mazes 'A_5,A_3' [-PinFrom b] [-HashFrom b] [-Extra '&gsh=background'] [-Streams N]`. Run under scripts/perf_lock.ps1 (quote comma lists inside -Cmd).
- ovl.py: crop with the scene drawn on (centrelines, +-h edges, s labels, crossings, junctions).
- crop.py, scene_at.py, glchk.mjs, passms.mjs, dbg.mjs + peek_hook.ts.txt (temp GL readback hook, never lands).

Servers: master 5f1a9adf1 on 5870 (scripts/preview.ps1 -Root $env:TEMP\knotmaze-K1687s1-b).

## Step 1 (master)
- b (default shadow look): A_5 eb6b2ef9, view 21.0427 / 423.50,71.16; A_3 9df9cb02.
- bbg (gsh=background, pinned to b): same hashes.
- Jag (A_5, capture px): ~(1194-1201, 461-472). An upper stroke (chain 1's lower border) runs on; below it a dark
  notch block ~(1194-1201,461-469); a lower stroke starts abruptly ~(1195-1200,470-472) and runs right/down.
  Under gsh=background the notch block is a short grey cut-to-background fragment and the lower stroke still starts
  abruptly. Pictures: out/v/a5_x8.png, out/v/a5_bg_x8.png (b | bbg), out/v/a5_ovl.png (scene overlay).
- Scene (observed): j9 junction (world 7.748,7.825 ~ px 1170,469): chain 1 through at s 68.245, chain 24 end
  (s 0.9596). Chain 24 is a short bridge j73 -> j9. Chain 1 self-crossing at px (1190,437): over s63.45, under s69.27.

## Diagnosis (observed through corners.mts + dbgpatch.py on a copy of tables.ts, env GF_DBGJ=j9)
- j9's pair (arm 0 = chain 1's up-arm toward its own under pass at s69.27, arm 1 = chain 24's end arm), th 96.9 deg.
  The up-arm: L 0, Lcut -0.5006 (cut behind its root by chain 1's own oblique crossing, reach 1.13 > d 1.03), L0 2.998.
  Pass 0 skips (L 0); pass 1 (retry) extends it to Lcut + 1.5 h = 0.1, but V's foot on it is at 0.354: skip. No corner.
- So chain 24's right border and chain 1's up-arm right border meet at a sharp V (1197.4,470.0), each buried by the
  other's tube: the pinch/notch. k84 (j73's corner, r 42 px) ends at (1196.6,469.3), where the lower stroke starts.
- Fix candidate: extArm extends an arm with Lcut < 0 to its home extent. j9 gets k205: r 12.3 px (pass 2's KXB bound),
  ctr (1213.3,468.3), T a (1202.5,462.6) on chain 1, T b (1204.4,476.8) on chain 24 (s0.554: overlaps k84's s0.782).
- Caution: 9ee85c483 (a third try for arms cut at/behind the root, from 0.4 h + 1.5 h) added ticks at 19 places;
  backed out in edd983c0f. Count every changed place.
- Tools: pieces.py (pieces near a px), corners.mts (field corners near a px; GF_SRC=<tree>), dbgpatch.py.

## Narrowed (12:55)
cc0803375's rule (any retry with an arm cut behind its root reaches home) also moved 11 retry corners Levi already has (A_5 j69 r 6.8 -> 67.3 px, j107 12.4 -> 67.3) and dropped 2 (j17, j62). Now a second try (far) runs passes 1-2 again with the home reach only for a pair the first try left without a corner. kcount.mts (out/msrc = master src) over the b scenes: 195 corners added, 0 changed, 0 dropped (A_3 22, A_4 25, A_5 30, A_6 13, A_7 27, A_a 22, A_c 27, A_d 29, D_1 0, L 0); r 1.8-69.7 px, median 9.2. A_5 j9: r 12.3 px.


## c635657aa (kFar), 13:14
- a473cec42's far corners fed gfJointArcs (the gap room) and the tight-turn ball, so the shadow gap moved at places with
  no new corner (A_3 rows 8-10: hard steps in the shadow). c635657aa flags them (GfTables.kFar, only when one exists),
  gfJointArcs skips them and kTight reads 0 for them. `jacmp.mts out/msrc . out/b/<maze>...`: gfJointArcs' maps equal
  master's on all ten mazes (a473cec42's differed on A_3).
- npm test green (261 files, 3291 tests), npm run build green, on c635657aa.
- The a473 timing (out/lock_t.log, round 0 only, stopped): master 9.79 / fix 8.32 / masterB 8.27 ms p50 gpu pass.
- Captures: old c/cbg moved to out/c_v1, out/cbg_v1; new c, cbg from 5872 (c635657aa), pinned to b / bbg.

## The review (13:28): every row viewed, NOT as built
- Page: out/page/index.html (185 rows, the jag first; extra rows: the jag under gsh=background, K1694's A_3 (1042,1527)
  capture on master, default and gsh=background). Viewing sheets: out/page/sheets/s00..s30.png, extra.png.
  Classes: mkclasses.py writes out/classes.json (page.py reads it).
- Changed px at > 8 levels (b = master 5f1a9adf1, c = c635657aa): A_3 20 places / 916 px, A_4 23 / 1337, A_5 28 / 1641,
  A_6 13 / 931, A_7 27 / 1459, A_a 21 / 1296, A_c 25 / 1502, A_d 28 / 1748, D_1 0, L 0: 185 places, 10,830 px.
- Classes: 121 same kind (a square, notched or V corner now rounds; the jag A_5 #17 rounds), 63 side effects, 1 noise.
  The side effect, nearly always: the far corner rounds the INNER border only; the outer border still meets at a point,
  and where master had a rounded or bevelled outer corner it now meets at a point with a step or a nub (A_4 #0: a
  square loop end becomes a long tapered point; A_c #20: a round bevel becomes a sharp point). That breaks "a continuous
  stroke of the same width" and, at the bevels, trades a round for a point.
- The jag under gsh=background (out/bbg vs out/cbg, A_5): master's notch with its cut, the fix's under thread ends round.
- Same-build floor b vs b2: 0 px on A_4, D_1, A_5.
- Timing (out/lock_t2.log, A_4, gpu pass p50): round 0 master 8.243 / fix 8.316 / masterB 8.246 / fixB 8.318 ms.

## What a next stage would try
- Round the far corner's OUTER stroke too (offset the same arc by the width, so the stroke stays one width), or
- limit the far try to pairs whose borders meet at a notch (both tubes bury the other's border, as at j9) instead of
  every pair the first retry leaves without a corner. Both against the history: edd983c0f (a third try added ticks)
  and the pocket incircle (22 unnamed V points turned round).
- Timing round 1 (13:30): master 8.343 / fix 8.289 / masterB 8.275 / fixB 8.322 ms. Fix p50s 8.289-8.322, master 8.243-8.343: level (the fix's mean of p50s +0.03 ms, inside master's own 0.10 spread). Servers stopped, TEMP roots deleted 13:32.
