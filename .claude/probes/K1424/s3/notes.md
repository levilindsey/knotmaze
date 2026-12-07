# K1424 s3 notes (agent, started 2026-12-06 19:31)

Tools: copied from s2 (profile prefix k1424s3-); `serve.ps1` (vite preview of a build under
`$env:TEMP\k1424s3\<sha>`), `time_ab.ps1` (A B A B over -Pairs, each with the route walked, moves 8, and none,
moves 0). Builds: master 3529e02f4 on 5950, a60879da0 on 5951, branch HEAD 6621aa6e8 on 5952 (preview.ps1
-BuildOnly -Root `$env:TEMP\k1424s3`).

## Step 1, pass time

- Code (observed): e9112a3ed's lkMat adds one to q.x on an open chain with a leading extension (two dependent
  fetches), then lkColour and lkPaint each take it off again with the same two fetches. So the add and the two
  subtracts cancel; lkMat can read the look tables at the kept index directly with no extension test at all
  (fewer fetches than master's lkMat, which already ran the test twice through lkColour/lkPaint).

- t1 (19:33-19:45, perf lock, A_4 gf border, BIG, 8 s each, A B C A B C): GPU pass ms p50 / mean.

  | build | route (moves 8) r1 | r2 | none (moves 0) r1 | r2 |
  |---|---|---|---|---|
  | master 3529e02f4 | 9.019 / 12.36 | 9.017 / 12.19 | 8.669 / 12.01 | 8.661 / 12.24 |
  | a60879da0 | 9.004 / 11.88 | 9.019 / 12.10 | 8.661 / 11.99 | 8.644 / 11.80 |
  | HEAD 6621aa6e8 | 9.015 / 12.11 | 9.028 / 12.06 | 8.672 / 11.77 | 8.652 / 12.25 |

  Observed: the three builds are level today. Stage 2's rise (master 7.64 -> 9.01) does not reproduce:
  master itself measures 9.02 this session, so s2's master figure was that session's state, not the
  code. Nothing to attribute between a60879da0 and e9112a3ed. The lkMat change stays (fewer fetches,
  expected pixel-identical); t2 times it against master.
- cf5261b95: the lkMat change + s3 tools. 317d08e7b: step 2b WIP (band border).
- t2 (19:46-19:53, perf lock, same set-up, A B A B): master vs fix (cf5261b95, the lkMat change).

  | build | route r1 | r2 | none r1 | r2 |
  |---|---|---|---|---|
  | master | 9.030 / 12.05 | 9.013 / 11.89 | 8.649 / 11.84 | 8.669 / 12.24 |
  | fix cf5261b95 | 9.012 / 12.38 | 9.012 / 12.12 | 8.674 / 12.28 | 8.669 / 11.97 |

  Master's A-A spread over t1 + t2 (4 runs each): route p50 9.013-9.030, mean 11.89-12.36; none p50
  8.649-8.669, mean 11.84-12.24. fix: route p50 9.012 both (at or below), means 12.12 and 12.38 (0.02
  above the top of a 0.47 ms spread); none p50 8.674 / 8.669 (0.005 above), means 12.28 / 11.97 (0.04
  above). Every figure is inside master's spread or within 0.04 ms of its edge, with 4 samples a side:
  level. Timed again with the stage's final commit (t3) to add samples.

## Step 2, the corner

- (b) 317d08e7b (b1): the band carries its own border. In lkRoute, outside the inner wedge, the band's tube edge
  (bd = uH) gets form B's stroke (band2 of uH - bd, the field's own profile), max-ed into ink at the label
  site, and the border look's edge fade (0.7 ss(0.62, 0.85, bd/uH)) replaces lkE where the tube covers
  (weight = the tube's 1-ss(uH +- uAA)). Where the tube edge lies on the thread's own outline (along the
  arms) the two strokes coincide; across the third arm's mouth and the junction's bulge the band's stroke is
  the only one.
- (a) d7c9c01bd (b2): H5.y = the turn's arc d (0 when the band has no B). Within the turn (an arm's own pixel
  with along < d), outside the inner wedge, the arm's gold is multiplied by the tube's coverage: the gold
  that survived outside the fan disc (a disc smaller than d) no longer stands as a step past the tube with
  a paper notch between. Gold only; the fill look's colour is untouched.

## Step 1 verdict (20:28)

- fix cf5261b95 against branch HEAD 6621aa6e8, route walked (moves 8), BIG, gf: s7, A_4, L, A_4f each 0 px in
  the scene across on / on2 / off / nogold (pxdiff.py; s7's 316 px are the header build text, y 110-116,
  x 1120-1169). So stage 2's results hold unchanged on the three walks (and A_4f).
- Pass time level with master (t1, t2 above). **cf5261b95 is landable on its own** (npm test / build checked
  on the stage's last commit, which holds it unchanged).

## Step 2 (b): mouth (b3, d29c8e989) and sector (b4, 0fe1b61d0), 20:45-21:00

- b3: a tube pixel past the fan disc whose label is one of the disc's arms, within H1.x steps of the arm's
  root sample, joins the band as a fan pixel. b4: no band stroke inside the turn's sector (H4.w inT wedge
  between the two arm directions), where the inner wedge fills the band to the outline.
- Debug colours (dbg / dbg2 builds, A_4f ji109, `out/z/A4f_ji109_dbg*.png`): the pale wedge under ji109's
  hard vertical gold edge is NOT a mouth of this disc's arms. Its label is a chain that is none of the
  disc's arms, and its fanD is ANOTHER disc (the neighbouring junction's fan). So b3's test cannot fire
  there; the gate rejects those pixels (not armPixel, not inFan) and the gold stops on the label seam.
  A fix has to decide whether gold may cover a neighbouring junction's fan under the band's tube.
- b4 A_4 zooms (`out/z/A4_ji{109,16,108}_b4.png`: master today | stage 2 (fix) | b4):
  - ji16: the border now runs whole round the turn's outer side (stage 2 had a pale edge there), but a
    small dark hook ends inside the gold at the inner corner.
  - ji108: WORSE. A dark stroke crosses the gold where the band's tube ends on the upper arm (the round
    cap of the band polyline's end, inside the arm's gold). Stage 2 had continuous gold there.
  - ji109: no visible gain; the hard vertical edge and the wedge stay (cause above).
  Verdict: the (b) stroke as built is not landable. A fix must stroke only where the tube's edge faces
  paper: not at the polyline's end caps (needs the nearest point's segment param / end flag in the
  distance loop) and not where the next band or the arm's gold continues past the tube.
- (a) (d7c9c01bd) was never captured alone; it rides in b2..b4.

## (c) causes (not fixed)

- 8 % shortfall beside the turn: gf's band is a tube of half-width uH round the route polyline; today
  fills the corner out to the junction's outer outline. Falls out of neither (a) nor (b).
- Stem-colour notch at s7 151-153 and 159: the third (non-route) arm's stem colour shows at the band's
  inner side, where today has gold: the tube's inner edge stops short of the outline and the third arm's
  pixels between them keep their colour. Same family as the ji109 wedge (a pixel the gate rejects under
  or beside the tube). Not investigated further.

## Final state (21:00)

- Landable: cf5261b95 alone (step 1). Its page: `out/page/index.html` (an_final: today | master gf |
  cf5261b95 gf | mask diff, 24 rows, worst first; sheets an_final/sheet0-1 viewed).
- Not landable: 317d08e7b, d7c9c01bd, d29c8e989, 0fe1b61d0 (WIP, step 2).
- No route walked (moves 0), rest captures, gf: restF (cf5261b95) and restB2 (d7c9c01bd) each 0 px against
  restM (master) on A_4 and D_1 across on / on2 / off / nogold (pxdiff.py out restM restF A_4,D_1 gf).
- t3 not run: the landable commit is cf5261b95, timed in t2; the step 2 commits are not landable.
- run4 (b4 on s7, L, A_4f) stopped after A_4 at 20:58 (b4 judged on the A_4 zooms); its lock removed.

## b5 324172ba8 (21:00): no band stroke on the polyline's end cap

- The band's nearest point is the polyline's end vertex (|tau - tau_end| < 1e-4, A side vertex 0, B side
  vertex nv-1): that is the tube's round cap, which ends inside the arm's gold, so no band stroke or edge
  fade there. This is what drew b4's stroke across the gold at ji108.
- Captures run5 (perf lock, 20:59-21:08): b5 A_4, s7, L. Zooms `out/z/A4_ji{108,16,109}_b5.png`
  (master today | stage 2 | b5):
  - ji108: the stroke across the gold is gone; the band is continuous, and stage 2's pale glint at the
    inner turn is gone too. Better than stage 2.
  - ji16: the border runs whole round the turn's outer side (stage 2: a pale edge); b4's hook is gone.
  - ji109: the inner corner's step now has a border where stage 2 had a pale glint; the hard vertical
    gold edge and the wedge beside it stay (another disc's fan, see above). One short dark tick right of
    the vertical edge; not worse overall.
- an_f5 (today | stage 2 | b5 | mask diff; sheets 0-1 viewed): the coordinator's sheet0 row 3 and sheet1
  row 3 (stage 2 A_4 sheets) pale outer edges now carry the black border; sheet0 rows 3-5 and sheet1 rows
  1-3 likewise; s7 rows identical. Gold masks: s7 and L identical to stage 2 at every junction; A_4 +128 px
  (ji109 +186, ji16 -48, ji108 -15, the rest within 2 px).
- pxdiff stage 2 -> b5: s7 0 px in the scene (564 px = header build text, y 110-116); A_4 5142 px on/on2,
  0 px off/nogold. L differed all over (16 710 px even in nogold, y 52-1548): that L capture ran while
  `npm test` loaded the machine (21:03-21:06), so it is re-shot quietly (run7, build name b5L).
- npm test at b5: 264 files passed, 2 skipped (3314 tests); npm run build exit 0. Also green at 0fe1b61d0.

## b5 checks (21:07-21:24)

- Rest (moves 0), run6 under the lock: restB5 0 px against restM on A_4 and D_1, on / on2 / off / nogold.
- t3 (21:12-21:19, perf lock, A_4 gf border, BIG, A B A B): GPU pass ms p50 / mean.

  | build | route r1 | r2 | none r1 | r2 |
  |---|---|---|---|---|
  | master | 9.017 / 11.90 | 9.016 / 12.39 | 8.670 / 12.21 | 8.658 / 12.21 |
  | b5 324172ba8 | 9.024 / 11.88 | 9.035 / 11.98 | 8.664 / 12.27 | 8.660 / 11.68 |

  Master's A-A spread over t1-t3 (6 runs): route p50 9.013-9.030, mean 11.89-12.39; none p50 8.649-8.670,
  mean 11.84-12.24. b5: every figure inside it or within 0.03 ms of its edge (route p50 9.035, none mean
  12.27): level.
- L quiet re-shoot (run7) NOT done: k1646-s3 took the lock at 21:19:24 and run7 was stopped at the cap.
  L's gold masks match stage 2 at all 8 junctions; the loaded capture's differences cover the whole
  scene, off and nogold included (b5 only changes band strokes), so they read as load, not code; unverified.
- Page `out/page/index.html` = an_final5: today | master gf | b5 gf | mask diff, 24 rows, worst first;
  sheets an_final5/sheet0-1 viewed: master's jagged gold notches gone, the outer sides carry the border.
