# K1648 s1 notes (WIP, 2026-11-30)

Builds (untracked, `builds/`): m = master 25c21fb03, sw = master + switch.patch (`__knotGfOpts.pluckLean`
forces lean during a pluck), fx = the fix (5b22253dc's tree, stamp e49f34ac4+).

## Established

- Switch test (sD `196lh5l&rp=gf&gfh=1`, rest, warm profile, under the perf lock, `sw_run.log`): master
  23.3/23.4/23.6/23.3 fps, rAF 40.5/40.3/40.1/40.7 ms; pluckLean 27.4/27.0 fps, rAF 34.1/34.7 ms. Cause confirmed:
  a live song pluck turned the whole update full.
- Fix (ribbon_renderer.ts: update() keeps `leanNow = this.lean` and fills `leanFull` from
  PluckOverlay.activeChains; the computeGapSlot facade solves in full each slot whose over or under pass is on a
  plucked chain, after `leanFlushChain(under.chain)`; the rest stay lean).
- Pixel lanes 1-2 (pluckshot.mjs, `&phw=0`, link A c0k10 + c3k6, A_4 c1k8, phases 0.08/0.35, rest, end, _ov):
  master vs master 0 px; fx vs master 0 px; today's renderer (GF=0) fx vs master 0 px. BUT the naive switch
  (sw + pluckLean) is also 0 px there: the link sits at flowStrength 0, so MOVE (flowTime += 3) moved nothing,
  and a static state cannot show a stale footprint (pluck() runs one full update first).
- Lanes 3-4 (px3.txt, px4.txt; MOVEFLOW=0.3 turns the flow on for the moved shots at both phases) are the
  sensitivity test: sw must differ from master on `_mv`, fx must not.
- npm test green after the lean_mode test fix (its stand-in renderer lacked leanFull): 3252 passed.

- Lanes 3-4 (moved shots set flowTime absolutely since 4e53ff751): every pair 0 px, master/master, fx/master
  under rp=gf and today's renderer (GF=0) fx/master; the move changes 447,762 px, the pluck 19,016. The pixels
  cannot see a stale footprint, so dc*.txt checks the data (DATACHECK: one full update, flowTime += 0.5, a lean
  update, the pluck's reads, a full update, the reads again): sw differs (A chain 3: 29 of 37 nodes, gap ids,
  windows; A_4 chain 1: 16 of 19, gap ids, windows) with the update lean (leanStale true); fx all equal.
  The last efxA rerun hung twice after "gf up" (killed); efxA's equal result is from the dc2 run, same sequence.
- Timing (ab.txt, sD rest, warm, under the lock, 04:2x): floor fM1/fM2 23.9/24.1 fps, rAF 39.6/39.3 ms;
  M1 F1 M2 F2 M3 F3: master 23.8/24.2/23.8 fps, rAF 39.7/39.2/39.7 ms; fx 27.3/28.1/28.1 fps, rAF
  34.4/33.3/33.2 ms. Without rp=gf (N1/NF1): 55.9/56.0 fps, rAF 11.3/10.8 ms. Stamps 25c21fb03, e49f34ac4+.
- npm test 3252 passed / 8 skipped, npm run build green.

## Left

- Residual: auto_audio's siteResolver -> pluckSiteTester -> leanFresh runs one FULL update per song note while
  the last update was lean (all chains' footprints, for a site test on one chain).
