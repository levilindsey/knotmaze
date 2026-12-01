# K1650 s1 notes (what is established)

Start 2026-12-01 05:27:52; 2 h cap about 07:28. Branch k1650-s1 from 61f4a451b.

## Where the waste is (read in gf_app.ts frame())

Before the switch-in, every frame runs: pending install (install(): snapshots lk/pt/gw/mk/dyn/rt and
pass.upload, the gap window ~16-22 ms on main), rebuild() on each updateCount change (worker post, or
in-thread build when no worker / no T), the reveal table bake (rvTab.build + pass.setReveal), and the look
block's key-gated re-bakes (lkTab/ptTab/gwTab/dynTab/rtTab/fxTab + pass.setLook). None of it is drawn: the
switch needs pass.drawReady() (the active full program) and comp.ready / comp.lookReady (KHR poll).
Flow on D keeps updateCount moving at rest, so cold D ran 182 builds in 10 s at 99.9 % main busy (plan, cD2).

## Compile priority needs the first frame's state

pass.priority() orders issues by lk (setLook), rv (setReveal) and cellCorners (pass.upload). So the first
frame must still build, install and run the reveal/look blocks once: that is the one build. After it, the
compile queue only needs pollPrograms + comp.poll + postCompileOrder.

## Design (gf_app.ts frame() only)

A wait gate after the renderer-change handling: when !switched && T && target && the pass cannot draw
(!drawReady || composite not ready), run only the compile poll, keep the reveal flag current
(rvDrawn -> setReveal(null) when the reveal ends, so priority() follows), count stats.waitFrames, and
return. When the poll makes it ready: gen++, pending = null, T = null, so rebuild() builds fresh in-thread
this frame, then the normal blocks run and the switch happens in the same frame (fresh at the switch-in).

GfComposite.poll uses COMPLETION_STATUS_KHR too, so an outside hold of getProgramParameter(0x91B1) holds
both pass and composite (exactness probe plan).

## State at 05:40 (after a compaction)

The gate is in gf_app.ts (stats.waitFrames; canDraw() and compilePoll() before `const frame`; the gate after
the renderer-change block; the switch block reuses canDraw()). tsc green. Not yet run: npm test, build,
exactness (exact.mjs: holds gf programs via getProgramParameter(0x91B1), releases at a frozen state,
reads back composites 1-3 and a steady frame), cold perf A B B A.

## State at 05:58

- Exactness A (am=instant): 0 px on c1, c2, c3, steady; same hash 264ab6b7, same view. Pre-switch: master 103 rebuilds, mine 1 (256 waitFrames).
- Exactness D (intro, waited out): same physics hash, but ~235k px differ on every capture because the root view differs by
  a few thousandths of a px (master s 22.237471950658126, mine 22.237578386213642), on a cold and a warm profile alike.
  Cause (camera.ts): the fit camera stops under K6-2's CAMERA gate anywhere within CONVERGED_PX (0.01 px) of its target,
  where the frames before it left it; the intro ran at a different frame rate on each build. The paint's grain turns
  a 0.002 px shift into 200k px (diffpng.mjs: the mask is the whole knot, stippled). Not a render difference.
  exact.mjs now runs 9 input frames (mouse moves at the corner) after the freeze: updateCamera recomputes the
  target from the frozen positions and snaps fitCur onto it, so both builds share one view (REFIT=0 skips it).
- Tools: exact.mjs + exact.ps1 (master then branch, cmp), cmp.mjs, diffpng.mjs (PNG + mask of a capture pair),
  k1650perf.mjs (K1643's k1643.mjs + a "switch" phase and the rest window's preSwitch flag), perf.ps1 (batch runner,
  PROFILE=fresh makes a new profile per run).
- npm test 3261 passed, 8 skipped; npm run build green (418bc8676).

## 06:06: exactness passes on D and A

- The refit alone left D at ~226k px with the view now equal: the rest was the flow clock (K1544), which tickPaint
  advances with real dt, so two loads freeze at different flow phases. exact.mjs now calls __knotPinClocks(100)
  and sets r.flowTime = 37 (env FLOWT; -1 leaves it).
- out/exact4 (D, intro waited out, programs held until after it): 0 px on c1, c2, c3 and steady, hash 85774907, same
  view. Pre-switch: master 231 rebuilds, mine 1 rebuild with 514 wait frames. out/exact3 (A): 0 px on all four.
- The camera note above stands as a probe fix (the views did differ by build at rest), but it was not the pixels' cause.

## 06:30: cold D perf (A B B A, three new profiles per arm; out/perf/cD*.json, log out/perf_coldD.log)

Rest window ~20-30 s after load, before the switch-in on every run (preSwitch true):
gf builds/s 19.3 -> 0.0; main busy 100.2 % -> 75.1 %; fps 19.3 -> 53.3; rAF p50 48.9 -> 19.7 ms; substeps 0 (asleep both).
Switch-in 262 s [242..284] -> 134.5 s [130.5..136.9]. Builds by switch+5.5 s 5603 -> 164; wait frames ~3700.
What still holds main on mine at rest: today's renderer's flow frames (loopBy FLOW every frame, appCost 25 ms per
loop frame at 29 loop frames/s; inferred from the numbers, not traced). fps in the 5 s after the switch-in:
38.8 -> 34.6 (mine switches 125 s earlier; cause not measured).

## 06:50: cold A, warm D, phw=0 (out/perf/cA*, wD*, cDb_phw0; logs out/perf_coldA.log, out/perf_warm_phw0.log)

Cold A (am=instant, knot still settling in the rest window, 17 substeps/s both): gf builds/s 5.8 -> 0; main busy
48.7 % [46.4..52.5] -> 47.6 % [38.1..55.2] (no gain: main is frame-bound by today's renderer drawing a moving knot,
and the freed time became frames); fps 40.0 [37.9..40.8] -> 44.7 [42.0..48.2]; rAF p95 65.8 -> 36.3 ms; switch-in
141.0 -> 122.6 s. Warm D: switch-in 9.1 -> 9.0 s; fps first 5 s 26.4 [25.0..26.6] -> 50.2 [48.0..50.2]; fps 5 s
after the switch 39.6 -> 39.4 (so cold D's post-switch dip goes with switching 125 s earlier, not the gate; inferred).
phw=0 cold D (mine, one run): 0 builds before the switch, main 57 %, fps 55.5, switch-in 128.4 s, no fallback.
