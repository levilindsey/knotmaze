# K1649 s1 notes (region-only redraw for the pulses)

## Established (step 1, from the code)

- gf_app.ts frame(): `if (r.paintState.paintPulses.length > 0) dirty = true;` forces a whole pass every frame
  while any pulse arm is declared. Every other input has its own dirty source in frame(): o.redraw, a build
  install / rebuild, the home fade (`lookFade(r)` vs pass.homeFade: the fadeLength slider, NOT a clock), the
  reveal (every revealing frame + its end), lkGate/lookKey, the explore key, paintKey, dynKey (the pulse arms'
  declaration), routeDeclKey, dynTeleAtU (the riding telegraph end), rimKey, lookGap/lookFade (gap windows),
  setLook(null), compile poll, the switch, the camera key.
- The fog's wobble is NOT drawn by gf: fabric_maze_renderer.tickFog moves a Pixi displacement sprite (and the
  fog backdrop's origin). gf's target is untouched by it; the Pixi stage renders every frame anyway (the
  composite is a RenderContainer), so no gf pass is needed for it.
- The pulse clocks reach the pass only as uKPulseU (uKPulse: travelIn, travelOut, spacing, fadeIn) and
  uKReachU (reach, reachFade, uKPaint[3] hover breath, uKHead[0]). Both are read only in lkCrest/lkReachWin,
  called only from lkPulse, called once (look main line): lkv changes lkCo.rgb and lkPulseHi (fan pixels).
  lkPulse is 0 unless the label's dyn flag >= 16 (GfDynTable: a sample inside a pulse arm's span
  cJunction..cFar). So a pulse-only frame changes only pixels labelled on an arm's samples: within the
  label reach (rc = h + W + 2aa; corner reach kRmax + W + 3aa, thru kRV + W + 4aa) of those samples.
- Clocks per frame (paint_state.tickPaintPalette): uKPulse[0], [1], [3] (fade-in), uKPaint[3] (hover
  breath). Everything else it writes is steady at rest (and is in the guard below anyway).

## Design (as built)

- gf_app frame(): pulses no longer set dirty; `pulsing` lets a frame through to the draw with nothing dirty.
  The clip is used only at rest: `!dirty && flights.size === 0 && !o.freeze && (chanOn || builtCount === count)`;
  any other frame draws whole. The clip = the world box of the samples each arm flags (GfDynTable.values' rule,
  +-2 samples; `gf_pulse_region.ts` pulseSampleBox), inflated by pulseReach (max(rc + h, 2 (kRmax|kRV + W + 4aa))
  + W + 4aa over every corner the tables hold), through the map to target pixels, +-4 px, on even pixels.
- The box is computed per dyn table in dynSnap (WeakMap on the values array) and shown with it in dynShow, so the
  box always matches the samples the shown table flags (worker flights snapshot both at post time). dynShow bumps
  dynVer, which is in the pass's signature, so a new box always gets a whole draw first: no union with the last
  clip is needed.
- GfPass.draw(..., clip): keeps a signature (regionSig) of everything the draw reads but the four clocks (target,
  size, map, rect, programs, an uploads counter bumped by upload/setReveal/setExplore, look/rim/marker values,
  explore/reveal/home state, the steady uniforms). Region only with a clip AND an unchanged signature; else whole.
  A test pins the list of uniforms draw() sets, so a new one fails until it is added to regionSig.
- Counters: `__knotGf.stats.regionPasses` / `regionMisses` (a clip offered but the signature moved: drew whole),
  `stats.px` (pixels drawn per pass). Probes: `__knotGf.regionCheck()` (kept target vs a whole draw of the same
  state on a spare target, RGBA32UI readback: diff count + rect; it resets the signature, so the next frame draws
  whole) and `__knotGf.pulseClip` ({clip, box, reach}).
- Fog wobble: Pixi displacement sprite, untouched by gf. Home fade: `pass.homeFade = hf; dirty = true` (whole).
## Measured (exactness, pexact.ps1 under the perf lock)

- A (old branch build 6c65a0613 on dbd46367a): m1 vs m2 0 px at clocks 100, 100.37, 101.3, 103.71 (pulses move
  441-571 px between clocks); regionCheck diff 0 with region passes running; m1 vs b 4 px at [593,196..594,198],
  the same at every clock and outside the clip. Cause: that branch base lacked K1656 (21845e385, gf_look's eased
  named-inherited cut), which master d2f8e1513 has. Rebased to d2f8e1513 (c27326ea3) and re-run.
- D (same old branch): m1 vs m2 0 px, m1 vs b 0 px at all 4 clocks; regionPasses 190-263, misses 0-3, check 0.
- Tools: pexact.mjs (one capture set), pcmp.mjs (compare), pexact.ps1 (m1, m2, b per case; -Reuse keeps a master
  pair), pmove.mjs (live fog/pulse/home-fade frame pairs), ptime.ps1 (L at rest, m/b interleaved via K1643s12).
- Rebased branch c27326ea3 (on d2f8e1513), exact2 run 11:55-12:02 under the perf lock: A, D, Dfw0 all 0 px master
  vs branch at clocks 100, 100.37, 101.3, 103.71 (master pair 0 px each; pulses move 421-571 px between clocks);
  branch regionCheck diff 0 at every clock, regionPasses ~190-255 per load, regionMisses 0-3 (one per probe
  regionCheck reset). L (hash 5de3ca76): m1 vs m2 0 px, m1 vs b 0 px at all 4 clocks, check 0.
- npm run build and npm test (260 files, 3285 tests) green on c27326ea3.

## Measured (timing, ptime.ps1 under the perf lock, 12:10-12:11; K1643s12 rest window 10 s, L, asleep)

- GPU ms/s: m1 413.5, b1 31.7, m2 404.9, b2 32.4 (master-master control 2%). fps 55.2 on all four (rAF interval
  p50 18.0 ms both). gf pass GPU p50: master 13.1-13.4 ms, branch 0.7 ms; passes/s ~31 on both (same cadence).
  rAF p50 0.6 ms both. `node .claude\probes\K1643s12\sum12.mjs out\time` summarizes.

## pmove (fog wobble / home fade frame pairs)

- Runs 1 and 2 read 0 px with every pixel blank (nonBlank 0) on BOTH builds: the readback after a rAF callback
  that drew nothing to the default framebuffer reads it cleared, continuous loop or not. pmove.mjs now tracks
  draws to the default framebuffer (wrapped drawArrays/drawElements with framebuffer null) and reads only after
  a callback that drew. Run 3 under the lock.
- Run 3 (12:16-12:17, every frame non-blank): fog pair (L&xp=fog, 0.63 s) branch 16138 px, 3934 outside the
  pulses' clip; master 16362. Fade pair (fadeLength x1.6, home.fade 0.14 -> 0.224) branch 26320 px, 25453
  outside the clip, then regionCheck 0; master 26278. Plain pulse pair branch 419 px, 0 outside; master 412.

## Left (12:20)

- Nothing for the stage: cleanup done (servers, preview builds and their worktrees, profile, out\exact captures,
  temp logs); handoff in docs/design/K1649_s1_brief.md.
