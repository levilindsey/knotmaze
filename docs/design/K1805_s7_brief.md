# K1805 s7: the backdrop and the ripple in gf's WebGPU canvas

Plan: `docs/design/K1805_webgpu_port.md` (section 1.2's program list, the
two-canvas shape (b), section 4.4's sameness bar, section 7's s7 entry).
State: s6 landed (`bd555297d`): under `&gfb=wgpu` gf draws the knot on
its own WebGPU canvas under Pixi's transparent WebGL canvas, from the
build-time WGSL table. Read the Handoffs of `docs/design/K1805_s6_brief.md`
and `K1805_s5_brief.md` (the sameness kit, `scripts/gf_same/`) first.

What is missing under the key: nothing draws below the knot (Pixi's
background is on the canvas above or not shown), and a pluck's ripple
does not displace the knot. So the kit's final-canvas comparison cannot
pass yet (K1837).

## This stage

Worktree `.claude/worktrees/k1805-s7 -b k1805-s7 origin/master`
(`npm ci` there).

1. **The backdrop.** gf's canvas draws, under the knot, what Pixi draws
   there today: the background effects (`background_shaders.ts`,
   `background_model.ts`, `background.ts`: the low-res effect texture,
   the blit, the fog backdrop; `hash2d.ts`), from the same model, clock
   and uniforms, WGSL through the s3 translator and the build-time table
   (no WGSL written by hand where the translator can make it; extend it
   where it cannot and add its cases to the table test). Under the key
   Pixi's background container is not drawn. Without the key nothing
   changes: 0 px on A_4, D_1, L and the daily, as s6 checked.
2. **The ripple.** gf's composite displaces the knot by the pluck
   ripple from the same uniforms Pixi's filter uses (`pluck_ripple.ts`
   exports them); Pixi keeps its filter for what stays on its canvas.
3. **Small fixes that ride along**: `scripts/gf_same.ps1` with a single
   `-Pairs` value (`$pairList = @($Pairs -split "," | Where-Object { $_ })`).
4. **Checks.**
   - `scripts/gf_same` with BAR=eps on A_4, D_1, L, the daily at rest,
     final canvas (both canvases composited as the browser shows them),
     each background effect at least once, the fog backdrop on a fog
     link. Report the counts against 4.4's bar and view the crops of
     every place beyond it.
   - A ripple frame: the same pluck at the same sim time on both
     backends, crops side by side, viewed.
   - The markers and the HUD above the knot under the key: one viewed
     picture (the coordinator has not seen s6's fix in a picture).
   - Cold first picture under the key, A_4 and the daily, against s6's
     (5.61 / 5.63 s; n 5, alternated, perf lock): the backdrop's pipelines
     must not delay it. Without the key: not later than master (n 5).
   - `npx tsc --noEmit -p .`, the gpu_field and render tests, `npm run build`.
5. Report: what was built, the sameness counts, the cold numbers, paths
   of the crops (the 3-5 that show the result best), what is left, a
   `Ledger items` list and the handle fields.

Another agent works on s8 (start, fallback, loss: main.ts's start block,
`context_loss.ts`, `gf_status.ts`, a new `gf_backend.ts`) in its own
worktree. Keep edits to main.ts and `gf_app.ts` small and local so the
two land without conflicts; do not touch its files.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools under `.claude/probes/K1805/s7/` tracked with
  `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min; wait
  for a held lock inside one blocking command.
- Never use Chrome's `--virtual-time-budget`. Never terminate the gf
  compile worker mid-link. Never remove a thread's border. Delete only
  Chrome profiles your own kit created, by their exact names.
- Stop when the stage is done or at 2 h wall clock (`Get-Date` now and at
  each milestone), whichever comes first. Then commit, append a
  `## Handoff` here and report. Neither a compaction nor context size is
  a stop; after a compaction re-read this brief and `git log`.

## Handoff

The s7 agent stopped at the 2-hour limit (14:00, 2026-12-12). The source
is built. The checks found four open differences (below). Two checks did
not run: the cold first picture and the 0 px check without the key.

**What was built** (branch `k1805-s7`):
- `f9d12c891`: the ripple's GLSL moved to `ripple_glsl.ts` (the filter's
  text is unchanged), plus `rippleUniformValues()`.
- `4a37f7f8e`: the backdrop and ripple sources are in the WGSL table. The
  translator learned a sampled float texture that filters, and its cases
  are in `wgsl_table.test.ts`.
- `64545ffbf`: `gf_wgpu.ts` draws the backdrop blit first, then the
  knot composite. When `rippleUniformValues()` has uCount > 0, the knot
  composite is the ripple-bent one (`rcompSrc`/`rlcompSrc`).
  `background.ts` `backgroundMirror` feeds it; `gf_app.ts` wires it.
  Under the key, Pixi's background container is not drawn.
- `gf_same.ps1` handles a single `-Pairs` value.
- Probes (`235101e66`, `1b623c9c3`) in `.claude/probes/K1805/s7/`:
  - `same7.mjs`: effects, fog, ripple and chrome, gl vs wg, on the final
    canvas;
  - `diff7.mjs`: counts, a diff map and side-by-side crops;
  - `run7.ps1` and `hold7.ps1`: the holds;
  - `quick7`.
- tsc, the gpu_field and render tests, and `npm run build` passed on
  `64545ffbf`.

**Sameness.** gl vs wg, BAR=eps, s5's masks, final canvas, whole frame
(`diff7`). Plan 4.4's bar is 99.99% of pixels within 2 levels.

| Scene | Within 2 | Beyond 2 | Bar |
|---|---|---|---|
| A_4 rest | 99.9822% | 683 | below |
| D_1 rest | 99.9582% | 1603 | below |
| L rest | 99.9730% | 1036 | below |
| daily rest | 99.9621% | 1454 | below |
| A_4, six effects at bgs=0 (vellum, mist, wash, silk, aurora, contours) | 99.9958-99.9959% | 158-162 | met |
| A_4, paper-x (bgsz 1.5) | 99.9821% | 688 | below |
| A_4, fog backdrop (xp=fog) | 99.8104% | 7269 | below |

- The wg canvas ran the backdrop in every effect shot: `bgPasses` 2,
  `bgComps` equal to `comps`, the same program id as gl, no misses, no
  fail.
- `cmp.mjs` classes inside the knot rect:
  - A_4: byte1 483, composite 154, tie 41.
  - D_1: byte1 812, composite 722, tie 62.
  - L: composite 675, tie 358, byte1 3.
  - daily: composite 1037, tie 411, byte1 2.

  s5's numbers on the same masks had no composite class: A_4 526, D_1
  838, L 351, daily 410.

**Open, in order:**

1. **Layers under the weave now draw over it** (the composite class).
   - Observed: in every scene, a cluster sits just outside the start
     marker's mask and spreads along the start run. The wg picture is
     lighter there, and the difference fades with distance from the start
     (max 8-24 levels):
     - A_4: 101 + 53 px;
     - D_1: 728 px;
     - L: 684 px;
     - daily: 1046 px.
   - In the code: `src/app/scene.ts:493` puts `fabric.underContainer`
     (the head glow sprite and the reveal `haloLayer`) under
     `renderer.root`. In gl, gf's composite covers that layer. Under the
     key, gf's knot is on the WebGPU canvas below all of Pixi's canvas,
     so the glow draws over the threads.
   - s6's comment at `gf_app.ts:969` calls the background "the one Pixi
     layer below the knot". That is wrong.
   - Inference, not tested. The cheap test: set
     `underContainer.renderable = false` in both builds and re-diff.
   - Fix: draw the under-weave layers in gf's canvas, between the
     backdrop and the knot. This is needed in any case, because in gl
     the halo shows through the gaps between threads.
2. **The ripple, wave look.**
   - Observed: wg drew the knot unbent, while gl's filter bent it.
     19,798 px are beyond 2 levels, max 242, all within the ripple's
     disc.
   - Checked in the ripple rect (device 520-860, 400-760), against the
     no-ripple shot of the same state (`a4hud`, same hash):
     - `ripw_gl`: 19,814 px beyond 2 (bent);
     - `ripw_wg`: 834 (unbent).
   - The glint look bends both by the same amount: 14,113 px (gl) and
     14,122 (wg) against the no-ripple shot. Its gl:wg diff is 677
     beyond 2, about the no-ripple pair's 687.
   - In the 800 ms after the wave was paused at t = 0.35 s, wg's
     `rippleComps` stayed at 0. Under the glint look it got 36.
   - Inference: the WebGPU composite does not run again when only the
     ripple's uniforms change, or it does not read the wave's uniforms
     while it is paused.
   - Next: read `gf_wgpu.ts` `composite()`'s trigger and `wantBackdrop`.
3. **The paper backdrop's grain.**
   - Observed: about 530 single pixels beyond 2 levels (max about 230),
     scattered across the frame, with paper (the default) and paper-x.
     The six other effects at bgs=0 have about 5 such pixels.
   - Inference: the grain's hash or `fract` precision differs between
     the GLSL and the translated WGSL.
   - Next: compare one such pixel's terms in both programs.
4. **The fog backdrop.**
   - Observed: 7,269 px beyond 2 levels (max 20). The fills of fogged
     threads are lighter on wg in bands (`fog_crop0.png`).
   - Not diagnosed. It may be the same layer-order class as item 1.

**Viewed** (in `.claude/probes/K1805/s7/out/same7/` unless noted):
- `kit/s7same/A_4_rest_crop0.png`, `D_1_rest_crop0.png` and
  `daily_rest_crop0.png`: item 1. The outline and fill near the start
  are lighter on wg.
- `ripw_rect.png`: wave, gl | wg | diff. The diff is red along every
  thread in the ripple's disc.
- `ripg_rect.png`: glint. gl and wg are the same; the diff is black.
- `paperx_crop0.png`: one speck in the paper.
- `fog_crop0.png`: a band of fogged thread is lighter on wg.
- `dailyhud_wg.png`: under the key, the start and finish markers, the
  menu and compass buttons draw over the knot, and the paper backdrop
  draws under it.

**Not run:**
- The cold first picture under the key (A_4 and the daily against s6's
  5.61 / 5.63 s).
- The no-key check against master (n 5).
- The 0 px check without the key on A_4, D_1, L and the daily.

To run them, use one hold:

```
pwsh scripts/perf_lock.ps1 -Owner '<who>' -What 'hold7' -Cmd "& '<wt>\.claude\probes\K1805\s7\hold7.ps1' -Chg <sha> -Kinds gl,wg,m"
```

Then run `node ..\s6\coldsum6.mjs out\cold7` from the s7 folder. hold7's
tail takes the no-key pictures.

**Perf lock incident.** The s7 hold ran from 13:10:53 to 13:52:00, 41
minutes against the 25-minute limit (the kit alone took 15 minutes).
- s8's waiter removed it as stale at 13:40:54, ran two cold daily loads
  until about 13:42:40, and then backed off.
- `paperx_gl` (13:41:43) was shot in that window. Its pattern matches
  the paper shots taken after the window (`ripg`, `a4hud`: 677 and 687
  beyond 2), so it is not read as interference.
- Next time, run the kit and same7 as two holds.

**Ledger items:**
- K1805 s7: item 1 (the under-weave layers on the WebGPU canvas).
- K1805 s7: item 2 (the wave ripple is not drawn on wg).
- K1805 s7: item 3 (the paper grain's precision).
- K1805 s7: item 4 (the fog).
- K1805 s7: the cold and no-key checks did not run.
- Repo hygiene: s6's comment at `gf_app.ts:969` is wrong; fix it with
  item 1.

**Handle:**
- branch: `k1805-s7`, worktree
  `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1805-s7`
- last commit: this handoff's commit (the source tip is `64545ffbf`)
- evidence: `.claude/probes/K1805/s7/` (tools tracked; outputs in
  `out/same7/` and `kit/s7same/`, untracked)
- next: item 1, starting with the `underContainer` test; then item 2.
  Then run hold7 for the cold and no-key checks.
- brief: this file

## Handoff 2

The s7b agent ran from 13:55 to 14:34 on 2026-12-12 (brief:
`docs/design/K1805_s7b_brief.md` on master). It fixed the wave ripple,
tested the under-weave cause and corrected the comment. Two holds, both
under the perf lock and both under 25 minutes: hold7 13:56-14:14 and
run7 + hold7 14:14-14:33. The machine was otherwise quiet.

**No key (observed).**
- 0 px, master `e81bd347e` (m) against the change `64545ffbf` (s), with
  capwg/cmpwg, view gate and physics hash equal: A_4 0, D_1 0, L 0, daily
  0 (max 0). Output: `out/cap7/`.
- Cold first picture, n 5, seconds to the full first draw
  (`out/cold7`, `out/cold7b`):

  | link | m (master) | gl (change) | paired gl - m |
  |---|---|---|---|
  | A_4 | 13.24 (12.85-13.75) | 13.30 (12.60-14.18) | +0.10, gl faster 2/5 |
  | daily, hold 1 | 12.63 (12.56-12.88) | 13.06 (12.76-14.12) | +0.46, gl faster 0/5 |
  | daily, rerun on `03e333016` | 12.69 (12.47-14.04) | 13.10 (12.60-13.28) | +0.03, gl faster 2/5 |

  The first daily hold's +0.46 did not reproduce. The no-key code path
  differs from master by +4.4 KB in the gf_app chunk and +0.5 KB in
  index, and adds no per-frame work (`backgroundMirror` and
  `rippleUniformValues` are read only by GfWg). Read: not later.
- Cold first picture under the key (`64545ffbf`, n 5): A_4 5.57 s
  (5.44-5.68), daily 5.63 (5.48-5.73), against s6's 5.61 / 5.63. Equal.
  wg - gl paired: -7.81 / -7.37 s, wg faster 5/5.

**Fixed: the wave ripple** (`37f3915fc`, `gf_wgpu.ts` composite()).
- Cause: the ripple composite was asked for at the first ripple. Its
  cold build (four composite evaluations, `rippleComp`) outlasted the
  wave's frames, so the knot was drawn unbent until it was built. The
  glint shot was served by the time it ran. Observed in s7: 0
  `rippleComps` in the 800 ms after the pause.
- Fix: composite() asks for this look's ripple composite after every
  composite (`want` is idempotent), so it builds once the first picture
  is up, just as Pixi's filter warms at load.
- Check (`out/same7b/ripw_*`, the ripple at t 0.35 s): 43 ripple
  composites in the window. gl:wg is 1,100 px beyond 2 (was 19,798),
  max 50. The same state without a ripple (`A_4`) gives 872. The
  ~230-px rest is two thin strokes along a thread's outline in the
  bend's steepest part (`ripw_crop2.png`): a sub-pixel offset of the
  bent edge, perhaps the half-pixel convention between Pixi's filter
  `px` and `gl_FragCoord / uDpr`. Not diagnosed.

**The under-weave layer: cause confirmed (observed).** `UNDER=0` in
same7 sets `fabric.underContainer.renderable = false` in both builds (2
children: the halo layer and the head glow). Same state, gl:wg, whole
frame, no masks:

| scene | layer drawn | layer hidden |
|---|---|---|
| A_4 | 872 beyond 2 | 534 |
| D_1 | 1,603 (kit, s7) | 871 |
| L | 1,036 (kit, s7) | 348 |
| daily | 1,454 | 408 |
| fog (xp=fog) | 7,269 (s7) | **2** |

- With the layer hidden, the start clusters are gone. The worst bins
  hold 2-4 px each, the paper grain's specks.
- The fog's bands (s7's item 4) are this layer too: 7,269 drops to 2. No
  separate fog fix is needed.
- `gf_app.ts:969`'s comment now names both Pixi layers under the knot
  (`03e333016`).
- Not drawn in gf's canvas yet. What it takes:
  1. A GLSL program in `gf_backdrop.ts`: the head-glow gradient (alpha
     0.9 at r 0, 0.4 at 0.35, 0 at 1, `headGlowTexture`) times each
     sprite's alpha and tint, for up to N sprites (uniform arrays). Or
     sample the same 128-px canvas texture, uploaded once with
     `copyExternalImageToTexture`, to match the bilinear lookup. List it
     in `wgsl/sources.ts` and the table.
  2. composite() draws it after the blit and before the knot
     (premultiplied over). A GfWg callback, like `bg`, fed by gf_app from
     underContainer's visible sprites: world transform to device px,
     world alpha, tint.
  3. gf_app hides underContainer while gf draws, the same way
     `backdrop(hide)` does, and gives it back on detach.

  About one stage. The gaps then show the glow, as in gl.

**Sameness table** (diff7, gl:wg, final canvas, whole frame, no masks,
`03e333016` except where noted). Plan 4.4's bar is 99.99% within 2
levels.

| scene | within 2 | beyond 2 | max | bar |
|---|---|---|---|---|
| A_4 rest | 99.9773% | 872 | 30 | below |
| daily rest | 99.9621% | 1,454 | 45 | below |
| D_1, L rest | (kit, s7) 99.9582% / 99.9730% | 1,603 / 1,036 | - | below |
| wave ripple, A_4 | 99.9714% | 1,100 | 50 | below |
| A_4, layer hidden | 99.9861% | 534 | 232 | below |
| D_1, layer hidden | 99.9773% | 871 | 22 | below |
| L, layer hidden | 99.9909% | 348 | 50 | met |
| daily, layer hidden | 99.9894% | 408 | 45 | below |
| fog, layer hidden | 99.9999% | 2 | 4 | met |
| six effects at bgs=0 (s7, `64545ffbf`) | 99.9958-99.9959% | 158-162 | - | met |

Once the layer is drawn in gf's canvas, what remains below the bar is
the paper grain's specks (about 350-870 px, max up to 232).

**Viewed** (`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1805-s7\.claude\probes\K1805\s7\out\same7b\`):
- `ripw_rect.png`: gl | wg | diff in the ripple's disc. Both are bent
  the same. The diff is black except two short red strokes on one
  outline.
- `ripw_crop2.png`: those strokes. They run along both edges of a dark
  outline in the bend. The two pictures look alike by eye.
- `daily_crop0.png`: the start thread's top is lighter on wg (the head
  glow over the thread). The diff is a red fan.
- `dailyu_crop0.png`: the same build with the layer hidden. Only single
  red specks (paper grain) remain.

**Safe to land behind the key?** Yes:
- without the key, 0 px against master on all four scenes, and the cold
  first picture is not later;
- under the key, nothing fails or falls back (no misses, `fail` null,
  backend wgpu in every shot).

It is not yet at plan 4.4's bar under the key: the head glow draws over
the start thread, and the paper grain has specks.

**Left, in order:**
1. Draw the under-weave layer in gf's canvas (above).
2. The paper grain's specks (s7's item 3): compare one speck's terms in
   the GLSL and the WGSL.
3. The wave ripple's edge strokes (~230 px): the `px` convention.

**Ledger items:**
- K1805 s7: the wave ripple fixed (`37f3915fc`). The under-weave cause
  confirmed, and it covers the fog. The no-key checks passed.
- K1805 s7 follow-up: draw the under-weave layer in gf's WebGPU canvas
  (item 1 above).
- K1805 s7 follow-up: the paper grain's specks (WGSL precision).
- K1805 s7 follow-up: the wave ripple's ~230-px edge strokes.
- Drop s7's item 4 (fog): it is item 1's.

**Handle:**
- owner: nobody since 2026-12-12 14:34 (s7b's stage done)
- branch: `k1805-s7`, worktree
  `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1805-s7`
- last commit: this handoff's commit (source tip `03e333016`)
- evidence: `.claude/probes/K1805/s7/` (tools tracked; outputs untracked
  in `out/same7b/`, `out/cold7/`, `out/cold7b/`, `out/cap7/`)
- next: left item 1
- brief: this file
