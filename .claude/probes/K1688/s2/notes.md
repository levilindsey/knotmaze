# K1688 stage 2 notes (agent, 2026-12-03)

Brief: docs/design/K1688_s2_brief.md (origin/master c11fbc774). Branch k1688-s1, this worktree.

## Tools (s2)
- `cap.ps1`: s1's cap18.ps1 + `-CapTool` (dbg.mjs) + maze K (K1649's link D, `196lh5l`, SIMT 60).
- `dbg.mjs`: cap40pin.mjs + env PEEK=x0,y0,w,h: after the B2 shot reads the packed gf target's words there through
  a TEMP `__knotGf.peek` hook (gf_app.ts; removed before the stage lands) -> peek.json.
- `dpk.py <capDir> [refPng]`: peek.json's lanes as grids next to the shot's gray.
- `px.py`: gray means of s1's b/vb/vc A_4 around the twist.

## The dotted line (A_4 twist, x 836-863, y 676-695, s1's c state, hash 264ab6b7)
Observed (dbg capture `out/dbgc/A_4`, identical to s1's vc A_4 shot):
- the line's light pixels sit on the over thread's outer edge, where its border stroke is partial;
- some have lane w (lkSh) = 0 (e.g. (847,685) ink 0.56, shot 89; (842,688) shot 71): labelled pixels of the over;
- the others have lkSh reduced, 0.23-0.42 of 0.45 (e.g. (851,683) ink 0.35, lkSh 0.29, shot 164; (845,686)
  lkSh 0.28, shot 161): fringe pixels, lkSh = 0.45 g (1 - aS);
- the shadowed under thread beside them reads ~131, the stroke 22.
Inferred (and checked by the numbers): border look's interior is clear, so the shadow there is the composite's black
underlay over the background, at alpha (1 - o.a) * sh * cov. At the over's outer edge the stroke alpha is the
ink threshold (ink - 0.36) * 3.5, below the over's geometric coverage aS, so the part of the pixel the stroke leaves
gets the underlay at sh (1 - aS) (fringe) or 0 (labelled by the over): background shows through, 164 and 89 where
the shadow beside reads 131. Predicted with the formula: (851,683) 0.71 * 240 = 170 (shot 164), (847,685)
0.69 * 22 + 0.31 * 240 = 89 (shot 89).

## Fix (s2, WIP 11:37)
Observed after a first try (lane w.y = lkShB): the fringe pixels' lkSh was not eased by aS alone: lkCut's `inner`
term (ss(uH - aa, uH + aa, d)) eases the gap's cut itself by the over's coverage, on under-labelled pixels too
((851,683) w.x = w.y = 75 of 115). So the beneath-shadow of every pixel within an aa of an over's edge is eased.
Fix: lane w = (lkSh: the paint's darkening, unchanged; lkShB: the beneath-shadow; lkShE: 1 within an aa of an over's
edge above a gap: labelled gapped pixels with a piece above within uH + aa, fringe pixels with aS > 0, over-labelled
pixels a lower piece covers that the label does not fully cover inset one aa). The composite's border-look underlay
takes max(lkShB) over the 3x3 neighbours on lkShE pixels. Paint darkening and fill/both looks unchanged.
A_4 twist after: (851,683) 164 -> 128, (845,686) 161 -> 124, (849,684) 109 -> 80, (847,685) 89 -> 56 (predicted 56).

## Takeover (agent af52b1a9, 11:48; stop 13:48)
The first s2 agent died at 11:47 (context overflow). Its vite dev server on 5872 (this worktree, PID 20440) killed; no perf
lock left behind. run2.ps1 had never run (no run2.log, no bg/c dirs). 11:50 run2 launched under the perf lock
(-RefB 6f3c891cb -RefC 6c49612ae -RefA 0535092ed; log out/run2.log).
- `chk2.py`: run2's checks (bg vs b, cr vs c, c vs s1c footprint against a 3 px band on the shadow region's border, the
  speck scan for the dotted line on b, s1c, c) -> out/chk2.json.
- `sheet2.py places2.json dots2.json`: the page (master, stage 1 c, shadow at x3/x8; then x8 crops of the line's places).
- Point 4 (code read): gapLook reaches the old renderer only as `renderer.gapLook` (panel_wiring), which ribbon_renderer
  declares and never reads; rp=gf's gf_app is its only reader. Off gf the param does nothing (gaps cut to the background).

### 12:20 checks (chk2.py, final method)
- bg vs b: 0 px on A_3, A_4, D_1, L, K (same hashes, same views). cr vs c (same build, rep): 0 px on A_4 and K.
- c vs s1c: A_3 10081 px, A_4 10444, D_1 6724, L 0, K 0 (fill look untouched). Every moved px got DARKER (0 lighter; the first run's "lighter" was an int16 overflow in gray(), fixed). Outside both bands (3 px of G's border, 3 px of master's stroke edges): A_3 7 px, A_4 17, D_1 0; viewed: they sit 3-5 px from an over's edge where it meets the under drawn in the gap (A_4 2122,413) or fill a solid light line (A_3 869,600, max 109).
- Speck scan (the dotted line's pattern): an edge px (4-adjacent to a px master draws as stroke, gray < 70, and not one itself, >= 70 in the image) at least 12 levels lighter than the edge px on BOTH sides of it along one of 4 axes; inside G dilated 2 px. Counts b / s1c / c: A_3 98 / 691 / 144, A_4 105 / 800 / 158, D_1 88 / 532 / 133. Specks with another within 3 px (a line): s1c 53 / 57 / 27, c 0 / 0 / 0. c's remaining specks viewed (spsheet.py): single px at stroke staircase corners, like master's. The scan is blind to the fill look (no stroke < 70); L and K are 0 px between s1c and c, and a x9 view of K's crossing (1500,1302) shows no light line.
- Page: out/page/index.html (8 rows x3 + x8, 3 dot crops x8); all 19 pictures viewed. Row 8 is K1649's (730,460) in CSS px = capture px (1460,920) (device scale 2); the previous agent's row used it as capture px, bare paper.
