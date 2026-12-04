# K1687 s2 notes (agent, started 2026-12-03 13:33)

Brief: `docs/design/K1687_s2_brief.md`. Branch `k1687-s1`, worktree `.claude/worktrees/k1687-s1`.
Stage 1's far try (a473cec42, c635657aa) is the base; master = 5f1a9adf1 (src copy in `out/msrc`, untracked:
`git archive 5f1a9adf1 src | tar -x -C out/msrc`).

## Tools (run from the worktree root, env GF_KRETRY=1)
- `notch.mts <srcMaster> <srcBranch> <placesJson> <capDir>...` (env NOTCH_JSON): per far corner of the branch,
  master's ink run along the bisector through V (runA), the branch's at the arc (runB), master membership and depth
  at V's feet (fA/fB), the nearest master corner tangent point to V (nT, in W), the s1 place index.
  Captures: `.claude/probes/K1687/s1/out/b/<maze>/` (scene_gf.json, sites_gf.json).
- `winmap.mts <src> <capDir> x y [half]`: ASCII map of the mirror's ink around a device point, each inked px
  lettered by its winning term (winKind: 1 side, 2 arc, 4 tangent disc, 6 vertex cap, 7 cut joint).
- `sheet.py <imgDir> <out.png> <maze#row=label>...`: stacks s1 page crops (before/after x3, x8) for viewing.

## Findings so far
- runA (master's ink run along the bisector through V) is about W (6.5-7.75 px) at every far corner but three:
  A_5 j9 (the jag) 1.75, A_5 j73 2.5, A_4 j11 0 (a clean V on master by eye: the far V is not master's V there).
- The pinch at j9: the borders meet with no ink in the vertex sector behind V. At clean V's that sector is inked
  by the vertex cap (kind 6) and/or a neighbour corner's tangent disc (kind 4); at j9 neither draws.
- nT (a neighbour corner's tangent point at V) does not separate: A_c j36 (0.01 W) and A_5 j4 (0.49 W) are clean.
- Side effects: most have one foot over at V (z > 0, not a full member: g -1 or ramp < 1).
- vfill (V inside another corner's fill: kR < |V - C'| < kRmax, in its sector, outside its arms' tubes by h - 2aa,
  eval.ts vtx's burial) is 1 at 3 of 195 far corners: A_5 j9 (holder k84 = j73's corner, margin 0.10 W), A_5 j73
  (holder j9's corner, 0.18 W), A_7 j41 (holder j42's, 0.08 W; s1 class side effect, a clean point on master).
  Mechanism at j9 (vtxwhy.mts): the vertex cap is buried by the holder's fill, but the holder's arc ends at its
  tangent point 0.22 W short of V and its tangent disc is buried by chain 1: nothing inks the vertex sector.
- A_7 j41's holder is in the far corner's own group (42), so the group test alone keeps it. Its foot B is 0.632 h
  up an over pass (eval memberAt: g -1); j9's feet are at z -0.224 and 0, j73's at -0.543 and 0 (members).
- Step 1's table: `python table.py out/notch3.json ../s1/out/classes.json 10` -> out/table1.txt (untracked).

## The gate (tables.ts farNotches, called first in assembleGfTables)
A far corner stays only when (a) its V lies in the fill of another non-far, non-thru corner of its group and (b)
the depth at V's feet on both chains is <= zt. Otherwise it is dropped and its ext 2 partner loses ext (master's
list). Offline (notch.mts -> out/notch4.json): only A_5 j9 and A_5 j73 keep a far corner. `tdiff.mts` (tables
field by field, master vs branch): 9 of 10 mazes identical; A_5 differs by the two corners.

## Step 3 results (2026-12-03, branch at 0f3500c16)
- Tools added: `run2.ps1` (s1's cap.ps1 into out/, s1's pins and profiles), `places.py` (s1's copy),
  `page.py` (s2 wording and classes; reads out/notch4.json, out/page_pairs.json, out/page_extra.json),
  `tbuild.mts <srcA> <srcB> <reps> <capDir>...` (median table build ms, alternating; env GF_KRETRY=1).
- Captures (perf lock, ports 5870/5872, shadow gap default): b = master 25b91eeec, c = branch; bbg/cbg the same
  under `&gsh=background`; b2 = master again (same-build pair). Ten mazes A_3..A_d, D_1.
- Changed places: A_5 only, 2 places (b vs c 44 px at (1197,469), 27 px at (1191,513)); the other nine 0 px.
  Under gsh=background 55 px, the same 2 places (jag 41 px, j73 14 px: a faint tip).
  Classes (out/classes.json): A_5#0 = the jag (j9, k201, r 12.3 px), notch fixed: master's borders step into
  each other with nothing inking the vertex; the branch rounds the corner, both borders continuous at one width.
  A_5#1 = j73 (k238, r 2.4 px), notch fixed: master's square step where chain 24's border ends against c44's
  becomes a round end. No miss rows.
- Same-build pair b vs b2: A_5 0 px, A_4 0 px. jacmp: SAME on all 10 (shadow gap and one-gap twist unchanged).
- npm test green (261 files, 3291 tests, 2 skipped files); npm run build green.
- gf pass timing on A_4 under the perf lock: level against master (out/passms_a4.json; A_4's tables are
  bit-identical to master's anyway, tdiff.mts).
- Table build (node, perf lock, median of 40; out/tbuild_lock.log, tbuild_split.log, tbuild_gate.log):
  master -> branch A_4 22.63 -> 23.94 ms, A_5 21.97 -> 23.26, D_1 19.38 -> 19.52, L 21.71 -> 21.95. The cost is
  stage 1's far try (the second solve), not the gate: master -> far try without the gate (out/nsrc, NOGATE=1)
  A_4 22.92 -> 24.52, A_5 21.81 -> 23.11; far try without -> with the gate A_4 24.26 -> 24.36, A_5 23.75 -> 23.60,
  D_1 19.48 -> 19.87 (noise). On A_4 every far corner the try solves is then dropped by the gate. A residual:
  a cheaper pre-test before the far solve (e.g. V in a same-group corner's fill from the first try's V) would save it.
- A_4 pass p50 (ms, 2 rounds x 2 orders, out/lock_t.log): master 8.54 8.27 8.22 8.23, branch 8.25 8.52 8.60 8.24; composite 0.116-0.117 both; no context loss.
