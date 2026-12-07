# K1713 stage 1 notes (agent, 2026-12-06)

Brief: docs/design/K1713_s1_brief.md (origin/master aaee56b65). Branch k1713-s1, worktree .claude/worktrees/k1713-s1.
Start 21:36 PT; stop rule 23:36.

## Tools
- `cap.mjs`: K1482 s40 cap40pin.mjs + PATCH also on the composite program (sources holding `uGapM`) + markers_<name>.json
  (marker occluders' device-px centre and radius).
- `cap.ps1`: mazes A_3..A_7, D_1, D_2, L; GF + FILL + B2 at DSF 2; -HashFrom/-PinFrom <tag> pin state and view.
- `run.ps1`: cap.ps1 sequences under scripts/perf_lock.ps1 (one blocking command).
- `dbg.json`: colour-by-source patch: lane w's free component tags the site that wrote the shadow (red = the labelled
  pixel's crossing gap, line 5 of the main site; blue = lkFringeCut; green = neither, sb from the 3x3 neighbour max).
- Servers: 5960 = vite dev of this worktree; 5961 = preview of master aaee56b65 (root $env:TEMP\k1713-prev).

## Code read (21:50)
- Border look's grey = composite (gf_look.ts LOOK_COMP_FS, K1688) black underlay `o += (1 - o.a) * (0,0,0, sb * cov)`,
  sb = lane w .y (lkShB) or its 3x3 max on lkShE pixels. lkShB comes from the crossing gap's coverage cut (lkg2.y on
  labelled pixels; lkFringeCut's g.y on fringe pixels). The marker cut (lkMarker) stays a cut, never a shadow.
## Cause, observed (22:05)
- `gsh=background` leaves the A_4 start patch unchanged (0 px in the start crops, border and fill): the K1688 shadow
  is NOT the patch. q.mjs with mag.json (magenta wherever lane w's sb or sw.x > 0) shows shadow only at crossings.
  The 21:50 inference above is falsified.
- q.mjs with src1.json (magenta where the composite's highlight lane hh.a > 0.002): the patch region under the A_4
  start marker is magenta, i.e. the border look's interior highlight `ia = hh.a * cov * (1 - c.w)`.
- src2.json (even x = hh.rgb, odd x = (hh.a, c.w, cov)): hh.rgb == hh.a (grey), hh.a 0.12 near the marker rising to
  0.47, c.w 0. With `plc=ff0000` hh.rgb turns red: the highlight is the PULSE (uPulseCol, lkPulseHi).
- Grey, not white: hh.rgb is premultiplied by hh.a and the border composite multiplies by ia again (o.rgb = hh.rgb*ia,
  o.a = ia), so a white pulse of alpha a composites as grey a over the paper.
- Today's renderer (no rp) at the same link: no patch (out/sheets/today_vs_gf.png).
- Why today shows none (22:20, tdy3/tdy4 patches on today's ribbon_shader): today's pulse hi is lit on the same stub,
  but its border-look `lookA` is multiplied by `1 - kJunctionCut` (K832, fused-end reach) and `1 - kJunctionSideCut`
  (K846, the wedge side windows from RANGES); the stub between the start and its junction lies wholly in a side
  window, so lookA = 0 there. gf has today's two cuts as `lkJCut` (K1459, FX texel 1 .z/.w margins) but applied them
  only under the reveal (uFxLive) and only to lkHi; K1447's `lkFanWin` reach (3 uH) ends short of the stub (the patch
  sits at fanD 3.1-6.8 uH). The pulse travels (plc), so the patch moves from frame to frame (out/sheets/q_time.png).

## Fix (22:30, revised 22:39)
- gf_look.ts look main site: `lkPulseHi *= lkJCut(lab, lq, p, lkFx(lab, lq, 1))` (pieces, lkv > 0). Only the pulse:
  gold route bands (K1424) and the rim ride the same lane at a junction, and a whole-hi cut there would cut them.
- gf_app.ts fxSnap: jnEntries also when threadLook === 1 (border); the per-frame look block re-bakes the FX table at
  rest when the border look's layout (lkPVer) changes (`fxJcKey`). Fill and both never read the hi lane.
- A_4 start after the fix: no patch in six frames 400 ms apart, 0 px frame to frame (out/sheets/q_time_fix2.png,
  q_wide_fix2.png before | after).
- Tests: gf_fx.test.ts (K1395 s2 text pin follows the jnEntries line; new pin on the pulse cut), gf_look.test.ts
  (K1447 pin follows the pulse line).

## Census (22:45-23:05; m0 = master aaee56b65 preview 5961, k1 = this branch e3722edf6, same physics hash per maze)
- Clocks pinned (paintClock 100, pulseBorn 0), so one pulse phase per maze; a travelling pulse elsewhere in its
  cycle meets other side windows (the cut applies to every window, as today's lookA cut does).
- Marker crops (crops.py, x4, start + finish per maze; out/sheets/cb_<maze>.png border, cf_<maze>.png fill), all
  viewed: border changes only at the A_4 start (1221 px: the grey patch gone) and the A_5 start (799 px: the pulse
  past the side window's line gone); every finish and every other start 0 px; fill 0 px on all 8 mazes.
- Whole scene (wdiff.py m0 k1, all 8 mazes, gf / gf_fill / gf_b2): A_4 2234 px in one region (833,147)-(882,227),
  the start stub; A_5 1511 px in one region (889,154)-(934,211), the start stub; A_3, A_6, A_7, D_1, D_2, L 0 px;
  every fill 0 px. Class of both: the pulse highlight removed inside today's junction cut windows. No shadow, no
  border, no crossing gap changed (out/sheets/wd_m0_k1_A_4_gf_b2.png, wd_m0_k1_A_5_gf_b2.png).
- Starts on A_3, A_5, A_6, A_7, D_1, D_2, L keep a light grey pulse wedge in the stub by the marker, on master and
  branch alike, ending at the cut line. Today's renderer draws the same wedge at A_5 (out/sheets/a5_today_vs_k1.png,
  unpinned clocks): parity with today, checked at A_5 only.

## Timing and cost (23:02-23:12, under the perf lock; 5961 = master aaee56b65 preview, 5962 = e3722edf6 preview)
- cap.ps1 x4 alternating (A_4, gfh=1, hash 264ab6b7 on all four, 0 context losses): cap.log's `tms` is the TABLE
  BUILD ms (stats.tablesMs), not the pass: med 15.5 / 15.6 (master) vs 16.8 / 16.1 (branch); builds counted in
  the capture 82 / 82 vs 109 / 111.
- q2.mjs x4 alternating (border look, phw=0, reads at 15 / 30 / 45 s after gf's first pass), GPU pass ms
  (__knotGf.gpuMs) at rest, asleep: master 5.26-5.31, branch 5.26-5.32 per pass: LEVEL.
- In motion (the load's settle, in-thread): master installed 434 / 448 builds by 17 s and slept before 32 s
  (774 builds); the branch installed 306 / 312 by 17 s, 612 / 619 by 32 s, still awake, asleep by 47 s (806
  builds). Observed: about 30% fewer builds a second while settling, and a later sleep. Inferred: every build in
  the border look now runs jnEntries -> rebuildFillets (rbf_expr.js: 6.9 ms median on A_4, 31 calls; master
  7.0, same code) plus the FX bake on main, and the in-thread settle budget (K147) hands the sim less time.
  Not measured on the worker host (phw=1) or the Pixel, nor in a drag.
- npm test: 264 files passed, 2 skipped; 3314 tests passed, 9 skipped (exit 0). npm run build: exit 0.

## Follow-up (cost), 2026-12-06 23:15-00:00

- Cause, observed in page (A_4 border, dev server, stats.jnMs / stats.fxMs, q3.mjs): every table build ran
  jnEntries' rebuildFillets (13.9 ms median on dev, 797 calls over the settle; 6.9 ms in a build) and the FX bake
  (3.4 ms median, 800 calls). Three pulses stay lit through the whole settle, so a pulse-only gate cuts nothing.
- Fix (86c67297b): bake only with a pulse lit AND lkPVer moved, at most FX_JC_DUTY (2%) of wall clock, or at once
  once the layout holds still FX_JC_STILL_MS (120 ms). Over a settle: 30 / 31 bakes, 27 / 28 rebuilds.
- ab3.ps1 (q3 x4 alternating, preview builds, perf lock 23:48:51-23:52:06), from gf's first pass:
  builds by +15 s master 408 / 402, fix 400 / 394; asleep (1 s samples) master 26.7 / 26.6 s, fix 27.7 / 27.7 s;
  gpuMs ring median master 19.17 / 19.09, fix 19.38 / 19.46; tablesMs median 17.6 / 17.9 vs 17.4 / 17.9.
- ab2.ps1 (q2, 23:37-23:40): master run 1 broken (gf first pass after sleep, b2 at 102 s); by ~17.5 s master 433,
  fix 425 / 423; all asleep by 32 s (766-773 builds); gpu median at 47 s 19.49 vs 19.05 / 19.47.
- Census k2 (bar.ps1, 23:41-23:48, hashes pinned from m0): m0 vs k2 = A_4 2234 px (833,147)-(882,227), A_5 1511
  px (889,154)-(934,211), 0 px elsewhere and in every fill; k1 vs k2 = 0 px everywhere.
- Mid-settle (mid.mjs, middiff.py): fix6 (moving: 148421 px between A and B) and fix10 (still: 0 px) show no
  patch at A_4's start in any shot; mas6 shows the master patch in both. View: out/mid_sheet.png.
- npm test 264 passed / 2 skipped files, 3314 / 9 tests; build exit 0 (gate.ps1 under the lock).
- Left: a residual about 2% fewer builds while settling and sleep up to 1 s later, by the duty cycle's design;
  FX_JC_DUTY is the knob (not measured lower).
