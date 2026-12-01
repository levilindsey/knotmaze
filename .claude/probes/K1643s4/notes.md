# K1643 s4 notes (agent, started 04:39; stop 06:39)

Established (reading, 04:39-04:50):
- Main's gap solve gates registered crossings only while `r.fxLive` (ribbon_renderer.ts ~1959-2002): a gated
  crossing (fxNow < tShow - GATE_LEAD) skips computeGapSlot, so its diagData x,y stays stale (zeros on a first load,
  the pre-replay binding point after a Replay). gf's posted gather reads diagData only in slotEmergent's dedupe.
- The channel (gf_worker.ts chanReq) writes every crossing's bindingPoint(over) into its diag: K1390.
- The channel was already closed while gfRevealing (fxLive && revealOn, K1383 s1). So K1390's window is the FX
  tail (fxLive && !revealOn, up to FX_TAIL 1.45 s after the reveal clock ends).
- gf takes over only after the first intro's fxLive drops (K1472 s3) unless `midReveal`; before the switch busy()
  is false and main runs update() anyway.

Change (gf_app.ts chanWanted, chanFrame, the channel comment): the channel is on unless `__knotGfOpts.chan ===
false`, opens only once gf has switched, and stays closed while `r.fxLive` (the whole window main's gate can act
in), so its tables equal the posted path's by construction. No worker-side replica of the gate: main does not
compute the gate while the channel is open, and a replica would be a second copy of the rule to drift.

Measured (outputs untracked under out/):
- chan_exact.mjs instant (b.FMKB4DIQ, phone viewport): rest via the default channel exact (88 chains, 93 table
  fields), frozen mid-drag via the channel exact, control 88/88 chains differ.
- chan_exact.mjs intro (196lh5l&fw=0, am default): mid-reveal (revealPin) posted, exact; FX tail posted (channel
  closed), exact; after fxLive drops the channel opens, exact. Probe fixes on the way: a still camera (the intro's
  fit moves aa/grid) and revealPin (advanceClocks alone does not stop the animator; pinning across the reveal's end
  never arms fxEnd).
- master 34fc63aec with {"chan":true}: the FX tail via the channel was exact too at that instant (K1390 latent).
- Pixels, L (cap_s4.ps1 = cap16's recipe on the physics worker, channel open in the branch: opens 1, builds 5):
  master vs master 0 px, master vs branch 0 px (gf.png, gf_b2.png). cap16.ps1 in-thread (phw=0): 0 / 0 px.
  A_4: the first tries timed out (cold profiles under load); redo.
- npm test (255 files, 3252 tests) and npm run build green on babf8d844.
- A cold profile needs 100-250 s for gf to switch; probes wait for stats.switchedMs >= 0.

Open: overlays (fabric_maze_renderer underClipBand/underGapVisibility/underCutCtrls) read r.underWindows, which
only main's update() writes; with the channel open main skips update() on awake frames, so they can lag the knot.
Timings: t_A/t_D/t_L.txt batches for ../K1643/run.ps1 under scripts/perf_lock.ps1.

After the rebase onto 751bbe613 (05:15): chan_exact instant (rest and drag via the channel) and intro (mid-reveal
posted, FX tail posted, after fxLive the channel) all exact again (out/exact_*_rb.txt).
uw_stale.mjs (A_4, am=instant): the overlays' under windows with the channel open in a 1.2 s drag, frozen, vs one main
update at the same state: 56 of 56 chains differ, max 0.57 ctrl (rest vs drag: max 10.3). The grab's pick runs one
full update, so the windows are as of the grab. Readers: drawYarn (underGapVisibility), drawTunnels and
setMoveProgress (underClipBand), the fire FX, teleport, explore keep-out. Pixels in a drag with yarn: not measured.

Servers: 5850 = working tree, 5851 = master (preview.ps1 -Root $env:TEMP\k1643s4-prev).
Master moved to 751bbe613 (cff03d480: gf_look gap window): rebase, rebuild both servers, redo the A/B.

THE CHANNEL'S LOOK WAS STALE (found 05:40, fixed ec973a62e). cap_s4 on the physics worker (ws4) differed from
master wm1 by 300154 px on L; same page, same frozen state, MAINSHOT=1 (cap_chan.mjs: shoot, chan off + update()
+ a posted rebuild, shoot again): channel vs main path 300154 px on L, 24900 on A_4, while every table, the samples,
kd/kcv... digests matched except r.updateCount. Cause: main skips renderer.update() while the channel is open, and
update() is what writes KGEOM (paintScene.writeGeom) and kcv (kChain) after sampling; the look positions, gold
paint and gap windows (lkSnap/ptSnap/gwSnap at install) walk those arc tables, so they sat at main's last update.
Fix (gf_app.ts, the channel install): after taking the samples, writeGeom + kChain per chain, flushGeom.
junctionArcCtrls are static ctrls (built at scene build), not stale. After the fix (ws9, any hash): channel vs main
path, same page, 0 px on L (hash 81a10242) and A_4 (66c0bada); digests differ only at updateCount.
npm test on ec973a62e: 256 files, 3261 tests passed. Cross-build ws8 with -HashFrom wm1 never reached 76dd6dd8
(worker host, K550): stopped after 350 s of reloads. Timings: not run (lock held by K1653-s1 from 05:50).

TIMINGS (06:10-06:20, perf lock, out/t/, out/t_table.txt; master 751bbe613 on 5851, branch ec973a62e on 5850):
L drag (channel): installs/s 15.7,15.0 -> 20.2,20.0; sub/s 114,114 -> 110,111; mainBusy 53.4,54.9 -> 65.9,65.7;
lat p50 32 -> 42 ms; gwMs/install 13.3 -> 20.6. A drag (channel): installs/s 14.9 -> 25.6,26.1; sub/s 59.3,58.5 ->
57.8,57.9; mainBusy 58 -> 82.9,81.9; lat 30.5 -> 40 ms. D (daily design, flow): posted on both, identical.
chan_exact after the fix: instant exact (rest, drag, as left); intro exact (the after-fxLive state stayed posted
for the probe's 8 s wait this run). npm run build green. Verdict: not ready (main busier, substeps down a little).

## Stage 5 (brief docs/design/K1643_s5_brief.md; from 06:21)

Rebased onto 7e0e2b975 (HEAD dd765b135). Servers: 5850 branch build, 5851 master, 5852 branch UNMINIFIED
(out/nomin, for line-level profiles). Tools: lines.cjs (self ticks per source line), selfms.cjs (self ms per
function), alloc.mjs (typed-array allocation bench at rest and in a drag), gctrace.mjs (V8 GC trace events on main
in the drag), p_L.txt / p_nomin.txt (profile batches for ../K1643/run.ps1).

BLOCKER 2 (cost), first measurements. Minified L drag: gwMs/install 14.2 (master) -> 18.7 (branch); main busy 55 ->
63.1%. Unminified branch, channel on vs off, same drag: installs 307 vs 237, tablesMs equal (22.6 vs 22.3). Self ms
on vs off: values 1663/1126, dAt 1530/270, gapWindow 1512/643, march 195/852 (dAt inlined into march only when
off). gapWindow's typed-array allocation lines: 1497+1029 ticks on vs 321+223 off (3.6x per install); its chunk
loop's ticks per install are equal (same work). alloc.mjs: 50k Float64Array allocs cost the same on and off (no
heap-wide slowdown). gctrace.mjs: scavenges 100 (on) vs 99 (off), 28 vs 23 ms over the drag: GC is not the cost.
Leading hypothesis: different optimization (deopts / polymorphism) of gapWindow/dAt on the channel's inputs.

BLOCKER 2, cause (07:00, unminified 5852, L drag, perf lock; batches p_copy/p_base/p_split/p_gw2/p_ack/p_pool*):
the hypothesis above is wrong. Ruled out: the sample objects' shape and transferred buffers (chanCopy 1-3: copy
positions/tangents/arc arrays on install, no change), GC (above), input size (work.mjs: 85 chains, 24255 samples,
349 crossings in both modes), joints 0.21 / inherit 0.35 / crossing map 0.01 ms. The split of gwSnap per install:
values() 15.3 (chan) vs 10.4 (posted). A second, warm values() call right after reads 12.7 vs 10.2. Sending the
channel's ack AFTER install (ackLate) puts values() at 10.5-10.7 (= posted) and installs/s at 18.2 (= posted):
the extra cost is CPU contention. The ack goes out before install, so the worker's next build (gf worker + 8 slice
workers) runs during main's install; that overlap is both the rate gain and the slower main.
Slices per channel build (poolN; 0 = the gf worker alone), L drag:
  poolN  inst/s  values ms  main ms/inst  install ms/s  busy%  sub/s
  8      25.7    15.4       19.2          493           66.2   118.1
  6      26.8    13.4       16.9          453           62.3   118.4
  4      26.0    12.9       16.3          424           60.1   118.4
  3      27.1    11.9       15.1          408           58.6   118.6
  2      26.9    11.5       14.5          389           56.2   118.3
  1      24.1    11.0       13.9          335           49.4   117.9
  0      25.8    10.9       13.8          354           51.7   118.4
  posted 18.1    10.4       12.4          226           50     118.2
A drag: posted 15.2 inst/s, values 18.4, busy 58.7, sub/s 56.4; chan poolN 0: 23.4, 19.5, 69.5, 60.3; poolN 2:
24.6, 20.2, 74.5, 60.1; poolN 8: 25.0, 23.4, 83.0, 57.3. On A the install itself (values 19.5 ms) times the higher
rate is what is left: +54% installs costs +11 points of main even with no contention.

BLOCKER 1 FIXED (07:30): chanGaps() in gf_app.ts runs update()'s crossing pass (all of update() but the sampling,
extrude, g3 and reveal tips) on the channel's samples at each channel install, before fabricFollow(). uw_stale.mjs:
0 of 56 chains (was 56/56, max 0.52 ctrl; the noGaps control still 56/56). trail_px.mjs (A_4, 3 and 10 moves
walked, touch held, physics frozen mid-drag, paint clocks pinned as cap_chan pins them): channel vs posted 0 px.
That check does not discriminate: the stale control also read 0 px (the visible yarn and markers in this view do not
sit at a moved window); the windows check is the discriminating one. Without pinned clocks the shots differ by
~1900 px of pulsing yarn tip and hint glow on both builds (time, not windows).
BLOCKER 2: channel builds now run in the gf worker alone (pool false unless chanPool), no slices beside main's install.
FINAL TIMINGS (07:44-07:46, perf lock, t5.txt, out/t5/; master 7e0e2b975 on 5851, branch final minified on 5853):
  L: installs/s 18.0,18.2 -> 25.3,26.0 (+42%); main busy 50.8,50.8 -> 55.2,52.4; sub/s 118.2,118.4 -> 117.9,118.3;
     main ms/install 12.6 -> 14.4,13.6.  PASSES (busy +4.4 / +1.6, substeps -0.25 / -0.1%).
  A: installs/s 15.4,15.2 -> 23.5,24.0 (+55%); main busy 59.0,58.8 -> 71.0,71.7 (+12.4); sub/s 59.4,59.1 ->
     60.4,59.5; main ms/install 21.2 -> 22.8,22.7.  FAILS the busy bar.
  D: 18.3 -> 18.4 installs/s, busy 56.1 -> 56.9 (posted on both).
A's split: master = 15.3 installs x 21.2 ms (32.4 pts) + 26.5 pts other; branch = 23.75 x 22.7 ms (54 pts) + 17.3
pts other (no update()). values() (gap windows) is ~19.5 of the 22.7 ms. With no contention left, A's install
itself times the higher rate is the cost; meeting the bar there needs the gap-window build off main (in the worker,
which holds the samples) or fewer installs (a trade the brief rules out).
Exactness on the final code: chan_exact instant on A_4 and L exact (rest, drag, as left; the channel builds
without slices give the posted path's tables). chan_exact instant on its default b.FMKB4DIQ never switched in 257 s
on a cold profile, master too (gfdiag.mjs: compileWorker "compiling", 0 programs issued after 100 s): environment.
npm test 256 files / 3261 tests passed; npm run build green.
Stage 4's checks on the final code (07:47-07:53, 5852 dev and 5853 build): chan_exact instant on A_4 and L exact,
chan_exact intro exact; cap_s4 MAINSHOT=1 (5853, tag s5f) channel shot vs main-path shot on the same page 0 px on L
(hash 81a10242) and A_4 (264ab6b7), digests differ only at r.updateCount (chanGaps leaves it alone on purpose).
What the fabric overlay reads from the renderer (fabric_maze_renderer.ts this.ribbons.*): from update()'s crossing
pass underClipBand, underCutCtrls, underGapVisibility (under windows, chainCuts: rebuilt by chanGaps, uw_stale 0)
and exploreGapState/exploreVisAt/exploreShownAt/exploreUpdatePending (explore windows: rebuilt by chanGaps via
applyExploreGaps; not probed, the links run xp=off); from the samples arcForCtrl, markerWorld (the channel's
installed samples, exact per chan_exact); the rest are setters, paint or style.

## Stage 6 (2026-12-01, start 02:02)

- Merged origin/master (c1acaac75). Design S: the channel's gap windows (GfGapTable.values + gfInheritGw)
  bake in the gf worker after T (gf_worker.ts chanGw, called in reply() before postMessage; V transferred).
  Main installs them in install() via gwTake() when its look numbers (fillHalf, margin, fade, jointClear)
  equal the bake's and gwTab.wins === null; else gwSnap() as before. `__knotGfOpts.chanGw=false` = stage 5 split.
  Probe: `__knotGfOpts.chanGwVerify=true` bakes on main too and pushes differing-float counts to stats.chanGwDiff
  (-1 main baked none, -2 gi/texels/nPos mismatch).
- Stats: chanGw (worker-baked installs), chanGwMain (fell back), chanGwMs (worker bake ms), chanGwErr.
- Worker bundle 131 KB -> 282 KB: gf_look pulls pixi (paint_model, ribbon/crossing_gaps). To verify it loads.
- Exactness (02:20-02:45). gw_verify.mjs (chanGwVerify; per install, worker windows vs main's gwSnap at that
  install, bits over 4*texels floats; split by whether main's crossings hash equals the bake's, gfGapCrossingsHash):
  dev 5852 A: every install with equal crossings 0 floats (frozen mid-drag 1/1); live all 78 installs had other
  crossings (main's mirror a snapshot ahead of the channel's samples), each nonzero (max 15233). L: 23 equal-crossings
  installs at rest and live, all 0; 82 skewed, all nonzero (max 1741). So a live diff is crossings skew, tested: the
  worker's windows use the crossings of the samples they install with (stage 5's main bake mixed the two).
  Minified 5853 (worker 282.76 KB, loads and bakes, chanGwErr empty): gw_verify A pass (frozen 0); chan_exact instant
  A_4 and L exact at rest, drag and as left (gw worker N main 0), intro exact (posted, as master); uw_stale 0 of 56
  (control 56/56, 0.516 ctrl); cap_s4 MAINSHOT=1 (tag s6b, perf lock) channel vs main path same page 0 px on A_4
  (hash 264ab6b7) and L (81a10242), digests differ only at r.updateCount. vitest gf_gap_digest 9/9.
  A first cap_s4 try with -HashFrom wm1 -PinFrom wm1 read hash 66c0bada six times on A_4 (killed); without the pin
  the first load read 264ab6b7. Not followed up.
- Timings (02:30-02:58, perf lock, t6.txt, out/t6, sum6.ps1): master 5851 (0c2d69a94 preview) vs the branch 5853
  (minified preview of 805c724d4), A B B A per maze, then master-master A B B A controls. installs/s = gfRebuilds
  over the drag's wall time.
  | maze | master inst/s | branch inst/s | master sub/s | branch sub/s | master busy | branch busy |
  | L | 18.1, 18.0 | 13.7, 13.8 (-24%) | 118.5, 118.5 | 113.9, 113.1 (-4.2%) | 50.0, 49.9 | 21.7, 21.1 |
  | A | 15.3, 15.4 | 10.3, 9.8 (-35%) | 59.1, 59.3 | 51.0, 51.6 (-13%) | 59.1, 60.1 | 21.0, 20.3 |
  | D | 18.3, 18.3 | 18.2, 18.2 | 106.6, 106.6 | 106.4, 106.1 | 55.9, 56.0 | 56.0, 55.9 |
  Controls (master in every slot): cL 18.0 17.9 18.1 18.1, sub 118.2-118.5, busy 50.0-50.4; cA 15.2 15.5 15.5 15.1,
  sub 58.5-58.9, busy 58.7-60.2: slot bias within about 2%.
  Bars: installs +20% FAIL (L -24%, A -35%); substeps within 1% FAIL (L -4.2%, A -13%); busy +5 max PASS (about
  -29 and -39 points); D unchanged PASS.
- The split (same branch build, 5853): chanGw on vs off (t6g.txt, `{"chanGw":false}` = stage 5's main bake):
  A off 23.2 inst/s, sub 59.6, busy 70.4, tables 28.9 ms, latency 47; on (t6 sA) 10.05, 51.3, 20.7, tables 43.8,
  chanGw 35.4, latency 123. L off 26.1, 118.4, 53.6, tables 23.9; on 13.75, 113.5, 21.4, tables 33.8, chanGw 18.7.
  Main's own bake (gwMs) is 20.8 ms on A and 11.2 on L. So moving the bake into the worker turns main's 21 ms,
  which ran in parallel with the worker's next build (main acks before install), into 35 ms on the worker's serial
  path, and the substep loss comes with it (off: substeps at master's).
  chanPool exploratory (t6p.txt): T on the 8 slices, bake in the gf worker after T: A 12.8 inst/s, sub 52.0, busy
  22.9, tables 17.3, chanGw 30.8; L 15.4, 113.6, 24.9. Still below master, substeps still down.
- Worker CPU profiles (wprof.mjs, dev 5852 unminified, 200 us sampling, A drag 80 moves at 50 ms, out/wprof):
  per build, off: gfBuild 41.1 ms (buildTables 26.7, gfKeysFor 12.4 of which gfInheritRows 11.7), chanReq 6.1;
  on: gfBuild 43.1 (buildTables 28.1, gfKeysFor 12.7), chanReq 6.4, chanGw 29.4 (values 26.3, of it dAt 12.6 self;
  gfInheritGw 2.1, rows from T; gfJointArcs 0.2). gf worker GC 2.4% off, 2.0% on; idle 13.6% off, 11.4% on.
  So in the profile T does not slow down (+2 ms) while the stats' tablesMs rises 15 ms on the minified build: not
  reconciled. The physics worker is 100% busy in both (applySegmentCollision 83%).
- Arithmetic (inferred from the measured cycle): even at main's bake cost a serial bake cannot pass. A's stage 5
  cycle is 1000/23.2 = 43 ms; + 20.8 ms = 64 ms, 15.6/s against master's 15.35 (bar 18.4). L: 38 + 11.2 = 49 ms,
  20.3/s against 18.05 (bar 21.7). The windows have to bake in parallel with the next T build: on another worker
  (a slice, or a dedicated gw worker, with T's buffers handed on), or split across slices (design P).
- Why substeps fall with the bake in the gf worker: not isolated. GC is not it (2.0-2.4%, measured). Inferred only: the
  bake's working set (values/dAt over the samples) contends with the physics worker for a core or cache.
- npm test (03:04-03:07) green at c3152fba0: 256 files, 3261 passed, 8 skipped; npm run build green (gf_worker 282.76 kB).
- Stopped per the brief's bar rule (installs and substeps fail; a serial bake cannot pass). Task 4 not done.

## Stage 7 (2026-12-01, start 04:31)

- Merged origin/master 6280b77d0 (K1654) into k1643-s4: c6b3d9d44 (the conflict was in the s6 brief, not gf_look.ts).
  Landing candidate 391fb09c8: gf_worker.ts and gf_look.ts back to master's (stage 6's chanGw, gwTake,
  gfGapCrossingsHash out), gf_app.ts = stage 5's plus the probe getter `gw`. The candidate's gf worker bundle is
  byte-identical to master's (gf_worker-CWT7l4iE.js, 131.12 kB). Stage 6's bake stays on local branch k1643-s6-gw
  (c6b3d9d44 = stage 6 merged with K1654), not in the candidate.
- Exactness on the candidate (5853 preview of 391fb09c8, 04:34-04:41): chan_exact instant A_4 and L exact at rest,
  drag and as left (controls 89/89, 85/85 chains differ); chan_exact intro exact (posted path while revealOn/fxLive,
  as master); uw_stale 0 of 56 chains (control 56/56, 0.519 ctrl). npm test green (256 files, 3261 passed,
  8 skipped); test/render/gf_gap_digest.test.ts unchanged against master.
- Pixels (perf lock, 04:41-04:43): cap_s4 MAINSHOT=1 -Tag s7m on 5853: channel shot (gf_b2) vs main-path shot
  (gf_main) on the same page and frozen state 0 px on A_4 (hash 66c0bada) and L (81a10242) (pxdiff.py); digests
  differ only at r.updateCount (18 | 250, 18 | 251), as in stages 5 and 6.
- Fallback (s7_fallback.mjs, perf lock, 4:58-5:00, 5853): default host worker, chan "open", opens 1, drag
  chanBuilds 31 = rebuilds 31; &phw=0 host in-thread, chan "unavailable", opens 0, drag chanBuilds 0, rebuilds 29
  (posted); physics_worker requests aborted (2): the host fell back ("physics worker off (onerror: worker failed to
  load)"), in-thread, chan "unavailable", opens 0, chanBuilds 0, rebuilds 29 (posted). CHECK fallback: pass.
  (The first run's FAIL was the probe reading __knotPerf().kind; it is host.kind.)
- Timings (perf lock, t7a.txt 04:46-04:53 and t7r.txt 04:54-04:58, out/t7, sum6.ps1). master 5851 = preview of
  6280b77d0, candidate 5853 = preview of 391fb09c8, warm profile. t7a's A block had a broken query (PowerShell's
  $a/$A are one variable) and was re-run in t7r with the control.
  | maze | master inst/s | cand inst/s | master sub/s | cand sub/s | master busy | cand busy |
  | L | 19.5, 19.3 | 26.0, 25.6 (+33%) | 118.5, 118.3 | 118.5, 118.5 (+0.1%) | 44.8, 44.9 | 42.9, 42.1 (-2.4) |
  | A | 17.4, 17.5 | 23.3, 22.6 (+32%) | 59.2, 59.2 | 59.8, 60.4 (+1.5%) | 53.6, 53.7 | 55.2, 54.9 (+1.4) |
  | D | 18.8, 18.6 | 18.8, 18.7 | 105.5, 106.7 | 106.8, 106.8 | 48.1, 48.0 | 48.3, 47.3 |
  Controls (master in every slot, A B B A): cL 19.2 19.2 18.9 19.3, sub 118.3-118.6, busy 44.3-45.0; cA 17.3 17.6
  17.7 17.5, sub 58.7 59.4 59.2 59.0, busy 53.6-54.1. Slot bias (slots 2+3 vs 1+4): A substeps +0.76%, so A's +1.5%
  is about +0.7% beyond the bias, and it is a gain, not a loss.
  Bars: installs +20% PASS (L +33, A +32); substeps within 1% PASS (L +0.1; A +1.5 raw, +0.7 bias-corrected, above
  master); busy within +5 points PASS (L -2.4, A +1.4); D unchanged PASS.
  Busy split, A: candidate 22.95 installs/s x 16.1 ms main per install (gw 13.8 of it) = 37 points of 55.05, the
  rest 18; master 17.45 x 14.9 ms (gw 13.3) = 26 points of 53.65, the rest 27.7 (main's update() and gather, which
  the channel skips). Against stage 5 (busy 70.4 on A): K1654's cheaper values (gw 20.8 -> 13.8 ms) closed it.
- npm run build green (gf_worker-CWT7l4iE.js 131.12 kB, physics_worker 202.54 kB).
- Done holds (05:02).
- Task 4 (bf81a631c): chanGaps() left gf_app.ts. RibbonRenderer.update()'s head moved verbatim into private
  updateHead(main) and its crossing pass into private updateGaps(); update() calls them in the old order, and the new
  public chanUpdate() runs updateHead(false), updateGaps() and the lean bookkeeping (no updateCount, no kData: the
  install already wrote kd/kcv). gf_app.ts's install calls r.chanUpdate(); ChanGapsHost, chanGaps, GATE_CTRL_EPS and
  the imports only it used are gone. Diff vs master: gf_app.ts 50 lines, ribbon_renderer.ts 79.
- Same checks after, on 5850 (preview of bf81a631c): npm test green (256 files, 3261 passed, 8 skipped);
  chan_exact instant A_4 and L exact (controls 89/89, 85/85); chan_exact intro exact (posted); uw_stale 0 of 56
  (control 56/56, 0.519). Perf lock 05:13-05:17: cap_s4 MAINSHOT=1 -Tag s7t4, channel vs main-path shot 0 px on A_4
  (hash 264ab6b7) and L (76dd6dd8), digests differ only at r.updateCount (17 | 250, 19 | 252); s7_fallback pass
  (default worker, open, chanBuilds 34; phw0 and blocked in-thread, "unavailable", 0 opens, 29 posted rebuilds).
  Timings t7c.txt (perf lock 05:17-05:20, out/t7c), master 5851 vs moved 5850, A B B A:
  | maze | master inst/s | moved inst/s | master sub/s | moved sub/s | master busy | moved busy |
  | L | 19.4, 18.9 | 25.9, 25.9 (+35%) | 118.6, 118.5 | 118.5, 118.5 | 45.3, 44.5 | 42.1, 42.0 (-2.9) |
  | A | 17.8, 17.5 | 23.4, 22.8 (+31%) | 59.1, 59.2 | 60.0, 60.0 (+1.4%) | 54.2, 53.6 | 55.6, 54.6 (+1.2) |
  Same as the candidate 391fb09c8 within noise. npm run build green (gf_worker 131.12 kB, identical name/size).
