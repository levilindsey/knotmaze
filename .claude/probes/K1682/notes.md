# K1682 s1 notes (diagnosis: L's 1-level crossing under rp=gf)

Tools (outputs in `out/`, untracked):
- `serve.ps1` serves `$env:TEMP\k1682p\<ref>` (vite build of each ref): 5850 master 2bc4dc994, 5851 pre-s14 182a1a6a4.
- `run.ps1 -Build master|pre14 -N 20 [-Busy ms] [-Fast] [-SaveTex]` = N loads of L through `cap.mjs`, then `sum.mjs`
  (one line per load: physics hash, view, steady pixel hash, px differing from the run's first load with the box).
- `cap.mjs` = K1643s14 exact_s.mjs + BUSY (rAF busy-wait) + FAST (vsync off) + the steady frame's draws
  (program, state, uniforms, sampled textures' content hashes) + gf tables/gw hashes. `cmpdraws.mjs` diffs two loads.

Established:
- A fresh Chrome profile's first load runs 3x slower (cold shader cache: c1 at 135 s, waitFrames 4869 vs 547). Discard
  the first load of a new profile.
- Two matching master loads (same steady pixels) still differ in the gf draw's `uFxPh` uniform and the `uD` and
  `uFx` texture contents: those are not the cause by themselves (noise floor of the draw record).
- Master run m20 (loads 1-16): all at physics 5de3ca76, one view, samples ab749a8c, 2 rebuilds, inhRows
  {tables 2, main 0}, gwV 0628548a. m20_4 differs from the rest: 25 px, max 1 level, x 1123-1127, readPixels rows
  88-95 (screen y ~804-811), light pixels next to a purple thread (-1 on R,G,B, or on B only at the thread edge).
- m20_3 (matching) vs m20_4 (differing), `cmpdraws.mjs`: every recorded gf input is the same (tables, gw, stats,
  every sampled texture's content incl. uD/uGw/uLk/uPt/uDyn/uRt/uFx, all non-block uniforms but uFxPh, GL state),
  AND the gf target uC (1600x900 RGBA32UI) that the composite reads is the same. So the 1-level difference arises
  after the gf draw or in an input the record lacked (vertex buffers, sampler/texture params). cap.mjs now records
  those (`tp`, `va`, `eb`) and, with env BOX=x,y,w,h, reads that rectangle of the default framebuffer after every
  draw of the steady frame (`box`), so `cmpdraws.mjs` names the first draw whose output differs.
- `px.mjs <dir> <A> <B> x0 x1 y0 y1` prints a box's pixels (and B - A) and B's steady draw list.
- Observed: 19 of 20 m20 loads draw a pixi ParticleContainer (#4, 19200 indices = AppearFxSystem's 3200 slots, the
  reveal's particle pool) in the steady frame, and its dynamic vertex buffer differs in every load (m20_17..20).
  `__knotPinClocks` (src/app/probe_hooks.ts) runs tickPaint at dt 0, so tickAppearFx(0) FREEZES whatever particles
  are alive at the pin; the capture recipe waits for `!fxLive && !revealOn`, not for the pool to drain.
- Observed, pre-s14 run p20 (cap.mjs meta.fx): frozen burn smoke particles at the capture, e.g. p20_1 two smoke
  motes at canvas (1123.1, 806.0) r 13.7 px alpha 1.3e-3 (t = 2.29/2.35) and (1120.3, 808.6) alpha 4.2e-4: exactly
  m20_4's differing box (x 1123-1127, y 804-811). Smoke alpha = 0.45 (1 - t)^1.6: a mote frozen at t <~ 0.95
  darkens a light pixel by >= 0.5 level (inferred threshold), so whether the crossing shifts 1 level depends on how
  long after the smoke's spawn the pin lands (wall-clock, frame-rate dependent).
- Tools added: `fxsum.mjs <dir> <prefix>` (per load: steady hash, frozen particles, box hash after each draw);
  cap.mjs FXTEST=1 (`run.ps1 -FxTest`: captures "nofx" = the container not rendered, and "young" = every frozen mote
  moved back to t 0.85, diffed against steady) and FXDRAIN=1 (`-FxDrain`: also wait for
  `__knotRenderer().appearFxAlive() === 0` before the pin = the proposed recipe fix).
- Dec 2 (resume). Observed, runs of Dec 1 evening (all physics 5de3ca76, samples ab749a8c):
  - p20 (pre-s14, 20 loads): 19 at 389138bf, p20_16 at c0335812 (47 px, max 1, x 1115-1121, screen y ~781-790).
    p20_16 froze a smoke mote at (1120.1, 785.8) alpha 4.47e-3; every matching p20 load's motes have alpha <= 2.05e-3.
    So pre-s14 differs too: the defect predates s14.
  - FXTEST on every load: the "nofx" capture (ParticleContainer renderable = false) is 389138bf in all 22 FXTEST
    loads (mfx 6 master, pbusy 6 + pfast 6 pre-s14, mdr 4 master), differing loads included.
  - mfx (master, 6): 6/6 at 389138bf, mote alphas <= 1.76e-3. mdr (master, FXDRAIN, 4): alive 0, 4/4 at 389138bf.
  - pbusy (pre-s14, BUSY 12 ms a frame, 6): 3/6 differ (52-58 px, max 1), each from its own nofx only at the crossing.
  - pfast (pre-s14, FAST, 6): 3/6 differ (520-1273 px, max 3, at the crossing and at a second spot x ~600, y ~790).
  - The threshold is exact, not inferred: pixi's Particle packs alpha as `(alpha * 255 | 0) << 24`
    (node_modules/pixi.js/lib/scene/particle-container/shared/Particle.mjs `_updateColor`), so a frozen mote paints
    only at alpha >= 1/255 = 3.92e-3. pbusy_4's `pa` shows it: one quad at alpha byte 1 (its 5.27e-3 mote), none for
    its 3.79e-3 mote; pbusy_3 has none.
  - `predict.mjs` over p20 + mfx + mdr + pbusy + pfast: "a mote with alpha byte >= 1" predicts "steady differs" in
    42/42 loads (7 paint and differ, 35 neither), and every painting mote's disc overlaps the diff box.
  - pbusy_3 vs pbusy_4 (`cmpdraws`, BOX 1085,84,60,41): the box is the same after gf, arm-strip, bg-blit, batch and the
    composite, and first differs after the particle draw (#5, 141 values, max 1).
  - uFxPh, the uFx texture and uKFx.xyz differ between loads (wall-clock residue of the burn's FX clock) but are
    gated off at the pin (uKFx.w = 0, gf_look.ts ~1733): nofx pixels are identical across all 22 loads.
  - Dec 2, 08:36-08:49 (perf lock): the drain wait (FXDRAIN) on pre-s14 under the two worst pacings: pfdr (FAST, 6)
    and pbdr (BUSY 12, 6): alive 0 at the pin and steady 389138bf in 12/12 (without it: 3/6 and 3/6 differ).
    `predict.mjs` over all 54 FXTEST/meta.fx loads: 54/54 agree.

## Stage 2 (Dec 2, from 08:51): the fixes
- 4798f308e: (b) `RibbonRenderer.clearAppearFx()` (new; clears `revealFx.appearFxSys`) called from `__knotPinClocks`
  (src/app/probe_hooks.ts) after the tickPaint wrap; (a) the drain wait (`appearFxAlive() === 0`, skipped on a build
  without the method) in K1643s14 exact_s / samples / today and K1650 exact.
- Tools: cap.mjs records `fx.preAlive` (the pool at the pin) and sum.mjs prints it; run.ps1 `-Build branch` (5852);
  serve.ps1 `-Branch <sha>` (5850 master + 5852 branch); exact_s2.ps1 = K1650's exact check with this profile.

- Dec 2 results (branch build 4798f30 on 5852, master 2bc4dc994 on 5850, perf lock):
  - npm test 259 files / 3277 tests passed (8 skipped); npm run build green; `git diff 2bc4dc994 --stat -- src test`
    = probe_hooks.ts +4, ribbon_renderer.ts +4, nothing in test/.
  - s2old (old recipe, no drain wait, FAST pacing, 10 loads): 10/10 steady 389138bf; the pool at the pin (preAlive)
    was 12-19 motes in 6/10 loads and 0 after the clear in all 10.
  - s2drain (drain wait, normal pacing, 6 loads): 6/6 389138bf, preAlive 0.
  - exact_s2 (K1650 exact.mjs + cmp.mjs, drain recipe): D (intro) hash 85774907 both, c1/c2/c3/steady 0 px, max 0;
    A (am=instant) hash 264ab6b7 both, 0 px everywhere.
  - Gotcha: exact_s2.ps1's `$Cases` param clashed with its `$cases` table (case-insensitive), so the first run
    passed a Hashtable as the case name; renamed to `$Which`.
