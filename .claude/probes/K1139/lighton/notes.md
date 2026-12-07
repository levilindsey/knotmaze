# K1139 light-on: notes

Brief: docs/design/K1139_lighton_brief.md. Branch k1139-lighton.

## Design (stage agent, 2026-12-06)
- Causes: emitAnimFrame declares no pulses mid-move (blackout, paint clock
  stops: no PAINT_AMBIENT); the pulse-key change resets the global fade;
  crests are head-relative, so they jump by the run length mod spacing.
- Global shift: both clocks get + pulseShift. On each pulse declaration
  change, old and new rows are matched on the same span (chain, cJ, cF);
  each matched row implies a shift; the mode wins (|shift| < 0.01 snaps
  to 0, so stills stay master's).
- A matched row whose implied shift differs, or whose world direction
  flipped (the side branches at the junction left or arrived at), gets
  XF: the crest train fades in over the floor while a GHOST train (old
  world direction and phase) fades out. Joined rows fade in whole; rows
  that left stay declared as OUT rows fading out, crests held in place.
- Row slots: T1.x born (on uKHead.y = paintClock - fadeBase + 1; 0 =
  settled), T1.y flags (+XF 32, GHOST 64, GHOST_IN 128, OUT 256), T1.w psi
  (ghost raw offset, one-ended rows only).
- The floor, the reach window and the crest ramp follow the moving dot:
  kDotDist(x, pf) = WALK ? |x - dot| : OUT ? x : x + dot (uKHead.z = drawn
  arc left to the new head; WALK 512 = the walked run's row and rows the
  tree reaches through it). Crest phase keeps the junction distance dG.
- __knotPinClocks settles every fade (OUT rows dropped), so stills pin.

## Status
- 13:55 today's renderer wired (pulse_match.ts, paint_state, glsl, mirror,
  fabric_maze_renderer emitAnimFrame + pulseArcBetween). tsc clean.
  Next: gf (gf_look bake texel 3 + shader + twins, gf_pass uKPulse2), tests,
  probes.
- Mid-move frames declare pulses (buildPulses) so the paint clock runs.
- 14:12 gf wired (8810fd914). Tests fixed: k320 budgets (+1,922 per section
  text, strips), paint_gameplay slices/ticks, gf_dyn fixture; new
  test/render/pulse_match.test.ts (9 cases). npm test 262 files green; build ok.
  Next: probes (stills vs master, rt fade/crest, strips page, perf).
- 14:30 probe tools: stills.mjs (no move, branch vs master, A_4 + L, both
  renderers, pinned), rt.mjs (fade per arm in real time; crests across a held-clock
  tap), strips.mjs (8 real-time x3 crops across fork3's 3rd / x4's last move),
  page.mjs (the page), run_all.ps1 (one perf-lock hold). Builds: preview dirs in
  %TEMP%\k1139lo-prev (branch 5930, master 5931). Stills and run_all queued on the
  perf lock behind k1646-s2.
- 14:35 stills on f724392bc vs master: L 0 px both renderers; A_4 today 942 px
  (max 16), gf 1702 px (max 63), all at the head's arms. Inferred cause: a
  same-tree re-declaration (dist0 drifting while the knot settles) went through
  the shift vote and drifted pulseShift. Fix 56f5c3ce4: matchPulses keeps
  master's rows and the shift when every row keeps key and orientation and
  dist0/dB move < 0.25 (SAME_TREE_DRIFT). New test; npm test 262 files green;
  build ok. run_all's first background run did nothing (-Steps not split: fixed).
- 14:46 preview 5930 = 56f5c3ce4 (stamp checked); run_all stills,rt,strips queued
  under the perf lock (out/run_all2.log).

## 15:06 - stills rerun on 6dfaead16, strips page, cause of the A_4 diff found

- 6dfaead16 (no vote on a re-declaration whose common rows hold, joined arms fade in, left ones fade out)
  changed nothing: A_4 today 938 px (max 16), gf 2437 px (over24 1329, max 214); L 0 px both. Exactly
  the same counts, so that was not the mechanism.
- `pulsestate.mjs` (A_4, both builds, frozen at sim 20, clocks pinned): the same 3 rows, all settled
  (born 0, fx 0), on both builds; the branch's `pulseShift` is 0.842 at rest with no move made. So the
  whole diff is a shift voted during the load, before any move. Which declaration voted it is not
  measured. Next: vote (and shift) only when the head changed between declarations; a declaration
  with the same head keeps k.shift whatever the rows do. Then rerun stills, then perf.
- rt (56f5c3ce4, both renderers, 5 moves): FADE min 1.000 on every arm lit before and after, 0 below
  0.95; CREST worst 0.001 world, 0 over 0.05. XF arms 0/1/3/4/6 per move (flipped side branches
  crossfade; "old crests to ghost worst Infinity" on e238/e167 is a probe readout, unexplained).
- Strips (56f5c3ce4): page out/page/index.html. Master drops every crest at the tap and brings them
  back 400-600 ms later (today and gf, fork3 and x4). The branch keeps crests in all 8 frames; x4
  today f1/f2 at full size: kept arms' crests in the same places. No pop, step or reversal seen at
  this frame spacing (about 140 ms); not checked frame to frame at 60 Hz.
- Perf not run.

## Stage 2 (brief docs/design/K1139_lighton2_brief.md; started 2026-12-06 15:10)

- Task 1, measured (votes.mjs; needs a TEMP trace in paint_state.matchPulseRows that pushes
  {clock, before, after, old, next, stack} to globalThis.__k1139Trace, removed before commit): A_4 today,
  load, no move: 5 declarations, 2 changed the shift. #1 (beginSettle -> update -> setPaint, clock 0):
  the tree re-declared with dist0 2.18 -> 3.35 past the head's run and the far arms out of reach
  (17 rows -> 3): shift 0 -> 1.171. #4 (frame tick, clock 0.283): back to 2.79 and the far arms in
  again: 1.171 -> 0.640. Both outran SAME_TREE_DRIFT 0.25, so the sameTree path did not catch them.
- Fix: the fabric renderer sets ribbons.pulseHead = `${head}|${arrivalEdge}` with every pulse build;
  paint_state passes k.moved = (pulseHead != the head of the rows in force) to matchPulses; with no
  move the shift is kept and rows match by key (kept rows master's, joiners fade in, leavers fade out,
  a kept row whose orientation flips crossfades). SAME_TREE_DRIFT is gone. votes.mjs after: 5
  declarations, 0 shift changes, final shift 0 (today and gf).
- Task 3, explained: rt's "ghost worst Infinity" was a REAL dropped pulse, not a doubled one and not
  only the probe. Every XF row with no ghost came from a pair with a two-ended row (e238: one -> two x2;
  e167: two -> two x1, two -> one x2): pulse_match gave such pairs XF with no GHOST, so the old crests
  vanished at the tap (the shader showed only the new train fading in). The probe also skipped TWO rows'
  trains (a tool limit), which hid it on kept arms.
- Fix: a pair with a two-ended row gets one ghost train, linear along the new row's gA. Its source is the
  old ghost while it dominates (fade < 0.5), a one-ended old row's train, or the larger side of a
  two-ended old row (ridge x_r = (dB + S - dist0)/2 >= S/2 -> side A, else side B as a one-ended arm from
  cFar with dist0 dB). kPulseV2 (GLSL, mirror, gf dyn + lk) passes the ghost psi on side A and
  psi + gA - gB on side B, so the ghost raw is gA + clk + psi on both sides; non-XF TWO rows pass 0.
  The TWO item's T1.z carries psi (was 0/cont). Tests: pulse_match (3 new), paint_gameplay (ghost one
  train along gA), gf_dyn (XF two-ended bake and dynPulseV vs kPulseV2).
- rt3 (worktree dev server 5932, under the perf lock): both renderers, FADE min 1.000 on every move,
  CREST kept-arm worst 0.001, 0 over 0.05; XF arms 0/1/3/4/6, old crests to ghost worst 0.0000 on every
  move (was Infinity on e238/e167). Residual: 3 crests on e167 sat on the smaller side of an old
  two-ended row and are not carried (they fade with the old train's other side). Also not carried:
  the old row's ridge fade (the ghost is unfaded at the old ridge), and OUT TWO rows ignore psi
  (pre-existing).
- Task 2 (scene capture): paint_state.ts `PulseCapture` + `capturePulse()` / `restorePulse()` (the matched rows with
  born, fx and psi; pulseIn, pulseShift, pulseFadeBase, pulseFadeEnd, pulseDot, pulseHead, pulseDeclHead, pulseKey) and
  `pulseUniforms()` (what tickPaintPalette writes); SceneCapture.pulse, captureScene and restoreScene carry it (restore
  before update()). test/render/pulse_capture.test.ts: a mid-fade capture (XF, OUT, shift, dot) restores to the same
  rows and uniforms, main's identical re-declaration does not re-match, and both pages continue alike (control differs).
- dd67cb385: k320 budgets (60,900 / 77,400 / 37,350) and paint_gameplay's head-carry text. npm test 263 files / 3312
  tests green, npm run build green (on dd67cb385, 2026-12-06 15:54).
- flipscan.mjs (stage 2, task 5's flip strip): walks x4's plan and lists, after each move, the declared rows with
  fx & XF (paintState.paintPulses; r.paintPulses does not exist). On the x4 shot (edge 174 -> node_378) 2 XF rows
  ([55,out,2], [64,in,1]); node_378's lowest-id choice, edge 120 -> mnode_26, 8 XF rows (chains 12, 55 x3, 64 x2,
  37 x2). strips.mjs stand `x4flip` walks the whole plan and shoots that choice; meta frames carry the XF count.
- Bar re-run on dd67cb385 vs master 59eb2e412 (previews 5930 / 5931, run_all.ps1 -Steps stills,rt under the perf
  lock, 2026-12-06 15:58): stills A_4 today 0 px, A_4 gf 0 px, L today 0 px, L gf 0 px (same physics hashes, 264ab6b7
  and 81a10242). rt today: FADE min 1.000 on every move, CREST kept-arm worst 0.001, 0 over 0.05, XF arms 0/1/3/4/6
  with old crests to ghost worst 0.0000.
- Perf (task 4), run_all.ps1 -Steps perf under the perf lock, 2026-12-06 16:08, A_4 rp=gf gfh=1, warm profile, one round
  (m1 = master 59eb2e412 on 5931, b1 = dd67cb385 on 5930). Rest window (10 s): GPU 89.1 vs 90.1 ms/s; gf pass time
  (gpuGf) mean 3.18 / p95 3.38 vs 3.17 / 3.37 ms; other GPU 0.43 vs 0.44; 247 vs 250 passes, 0 rebuilds both; physics
  asleep both (phys 0), the loop runs on PAINT_AMBIENT alone (the pulse clock) in both. Settle (60 s): GPU 517 vs 520
  ms/s, gpuGf mean 9.12 vs 9.20, p95 20.6 vs 21.0, tables 17.4 vs 16.5 ms, 274 vs 278 rebuilds. Level.
  K1649's region counters are not in the perf probe: region.mjs (this folder) counts them over a 6 s rest window and
  runs __knotGf.regionCheck() three times per build (out/region/m.json, b.json).
- Region redraw (task 4), region.mjs under the perf lock 16:14, same link, asleep 3 s, 6 s window:
  master 141 passes, 141 region, 0 misses, 0 rebuilds; branch 142, 142, 0, 0. Physics asleep both; the loop's only
  flags PAINT_AMBIENT (every frame) and GEOM 22 in both. regionCheck x3 (kept target vs a whole draw of the same
  state): diff 0 px, region true, on both builds (each check's whole draw adds one miss: 0, 1, 2). K1649 holds.
- Strips (task 5), shot 16:09-16:13 on 5930 = dd67cb385 (src-identical to HEAD 95b15707c) and 5931 = 59eb2e412,
  page out/page/index.html (+ out/review_*.png; out/grid/*.png = the same frames at 360x240, before/after rows).
  fork3 and x4, both renderers: master's pulses go dark at the move (f1-f3 plain, back by f4-f7); the branch keeps
  them lit through it (the walked run's and the side arms' bands carried from f0). Nothing pops, steps or goes dark
  frame to frame in the branch; it reaches master's f7 look (x4: the white glow on the arm right of the head) by f5.
  x4flip (edge 120 from node_378, 8 XF rows, the 1 s move): master shows no pulses f1-f7; the branch keeps the
  top-right teal arc lit f1-f2 and the lower-left blue/teal arms f5-f7 (today) / f6-f7 (gf), with f3-f4 (gf f3-f5)
  showing little. The walked purple run loses its bands at f1 in both builds (it is the route). The head dot hides
  under a crossing at gf f3 in both builds (pre-existing). Direction cannot be read from 8 stills ~150 ms apart:
  rt.mjs's crest numbers are the reversal check. The crossfade goes to Levi as built, with this strip.
- 16:18 correction to the x4flip line above, from the full-size frames (out/strips/x4flip_today_{m,b}/f2-f5):
  the branch shows NO pulse in the crop at f3 and f4 (master none f2-f5); the old ghost glow is at f2 only, the
  new lower-left band from f5. Cause of the dark interval not measured.
