# K1745 plan: gf becomes the only thread renderer

Stage 0 (inventory, read-only) of K1745. Levi, 2026-12-08: "we should delete the old rendered logic entirely. It is
unusably broken". Base: origin/master ab0325234. **O** = observed (file:line), **I** = inferred (not checked in code).
"Today's" = the pixi ribbon renderer (`RibbonRenderer` full mode).

## 0. The fact that shapes every stage

gf is not independent of `RibbonRenderer`. Under `rp=gf` the renderer keeps running in LEAN mode and is gf's data model.
- O: `gf_app.ts:601-640` attach hides `root.children[0..1]` (base fills, fan layer), nulls `r.filletLayer`, sets
  `r.lean = true` and `r.pluckHost.plucks.gfLook = true`; `ribbon_renderer.ts:505-552` lean mode; `:572-583` `leanFresh`
  before pick/pluck/pluckSiteTester.
- O: gf reads `r.chainSamples, paintState, borderColor/Width, cornerRoundShare, flow*, gapLook, threadLook, cuspRadius,
  style, K, T, explorePieces, exploreBurn, fxLive, updateCount, resolution, root, rebuildFillets, pluckHost` (gf_app.ts
  `:788, 894, 908-915, 924-931, 964-990, 1097-1109, 1422`).
- O: `FabricMazeRenderer` reads 30 members of it (`this.ribbons.*`: arcForCtrl, exploreVisAt x10, setPaint, setTelegraph,
  setRim, markerWorld, underClipBand, underCutCtrls, underGapVisibility, exploreGapState, pulseDot, webFade, ...).
- O: app/ui/audio read ~60 members (pickThread, pluck, plucks, pluckSiteTester, beginReveal, revealFx, setSectionRuns,
  recolor, setWidths, update, resize, markerWorld, tugSpan, ...).
- So the deletion is a SPLIT: keep a "thread model" (samples, paint state, under-crossing windows, reveal/explore clocks,
  joinery data, pluck host, picking) and delete the drawing (meshes, fans, strips, gap-mask GPU tables, section shaders).

## 1. What gf does not draw itself under rp=gf

| piece | file(s) | drawn by | after K1745 |
|---|---|---|---|
| start/finish/head markers | fabric_maze_renderer.ts, marker_mesh.ts, marker_glyphs.ts | pixi, own shader (O: imports pixi, glyphs, clip_band only) | stays |
| yarn / trail / gold web / telegraph | fabric_maze_renderer.ts, trail_paint, walked_gold, telegraph_route, web_fade | pixi meshes; paint goes into `setPaint/setTelegraph` → paint_state → gf | stays; paint data path moves to the thread model |
| fog of war | fabric_maze_renderer.ts, fog_arc.ts, displacement filter | pixi | stays |
| appear particles | appear_fx.ts via ribbon/reveal_fx.ts | pixi Graphics/particles | stays; reveal_fx moves to the thread model |
| pluck strip + base collapse | pluck_overlay.ts (2433), ribbon/pluck_host.ts | pixi + own shader; `uPluckGf` at `pluck_overlay.ts:1444` | stays; its shader imports gap_mask, paint_glsl, fabric_sdf, explore_glsl (O) so those GLSL libs stay until stage c ports it |
| pluck ripple | pluck_ripple.ts | pixi | stays |
| confetti | confetti.ts, confetti_model.ts | pixi ParticleContainers | stays |
| backgrounds | background*.ts | pixi blit + effect shaders | stays |
| explore (thread reveal) | gf draws it (gf_explore.ts); visibility CPU from explore_view + ribbon/explore_gaps `exploreVisAt` (markers, fog read it) | gf + CPU | CPU half of explore_gaps stays; its GPU half (imports junction_field, arm_strip, ribbon_shader, O `explore_gaps.ts:50-62`) goes |
| loss effect | loss_fx.ts | pixi | stays |
| debug overlays | debug_renderer.ts | pixi Graphics | stays |
| hit testing (pick, pluck sites, tug span) | ribbon_renderer.ts pickThread/pluckSiteTester | CPU over chainSamples | stays in the thread model |
| samples / arc tables | ribbon/sampling.ts (228, pure; gf_look, gf_worker, pluck_overlay import it, O) | CPU | stays (move next to the model) |
| under-crossing windows | ribbon/crossing_gaps.ts (1587): slot solve feeds overlays' underWindows/chainCuts; gf imports CUT_BIAS (O) | CPU | CPU solve stays; its GPU upload goes |
| junction records / routes | ribbon/joinery.ts (2977): fans (TriFanMesh, arm strips, O `:49,86`) + records/routes gf reads (`jnEntries`, routeSrc `gf_app.ts:983`) | both | split: data stays, fans go |
| paint tables | paint_model.ts (508), paint_math.ts (2172), paint_const.ts, float_rows.ts | CPU; gf reads kStatic/knotUniformValues (O gf_look) | stay |
| scene export | field/{scene_export, scene_export_hook, scene, corner_cf, geom, lean_input}, ribbon/corner_share | CPU, gf's input | stay |

## 2. Where today's renderer is chosen or fallen back to

| switch | where (O) | today | proposed |
|---|---|---|---|
| `rp=gf` link flag | frame_loop.ts:221; renderer_toggle.ts:29-30; url_state `urlOnlyFlags` ~2515 | off by default: today's draws | gone; gf always |
| `gfh=1` (home look borders, K1729) | frame_loop.ts:224 `__knotGfHome` | off unless in link | **on always** (closes K1729/K1730); cost +0.3 to +1.5 ms per gf pass (K1729) |
| `gfk=0` | frame_loop.ts:227 `__knotGfKRetry` | retry on unless 0 | keep as a probe flag, read without `rp`/`gfh` |
| panel "New renderer" box | tweakpane_panel.ts:1161-1172 (TEMPORARY), renderer_toggle.ts | toggles `rp=gf&gfh=1` | deleted |
| THE HOLD's escape | gf_status.ts:112-160 `dropGfHold`; gf_hold_note.ts `GF_HOLD_BUTTON` "Show it with the old renderer" | loader up until gf draws; button drops to today's | hold stays, button goes |
| gf `fallback(why)` | gf_app.ts:729-738 (status off, warn "rp=gf off", release) | today's keeps drawing | error card (below) |
| fallback sites | worker spawn/channel/error gf_app.ts:476-477, 502, 535; compile failed 1203-1204; no WebGL2 1226; loss guard 1227; exceptions 1507; module load failure frame_loop (`gfx=load`) | today's draws | error card |
| lost context | gf_app.ts:740-749 onGlLost; context_loss.ts:102 GfLossGuard (limit per tab session) | first loss: gf recovers (diag_1206 O); over limit: rp=gf off | first loss recovers as now; over the limit: error card. Load-time loss reload (K1550) unchanged |
| `gfx=` fault hooks | gf_status.ts:38-45 (compile, nogl2, lost, worker, load, hang) | each forces a fallback | keep: each now shows the card; they become the card's tests |
| `rp=sdf` (K8 G3-2 SDF ribbon) | main.ts:428, app/scene.ts:367, shader_warmup.ts:481 | old-renderer variant | deleted |
| `gln=0` (taperLean) | app/scene.ts:374 | old-renderer option | deleted |
| label ink (K868) `lbi`/`lbp` | frame_loop.ts:239-240 label slot; label/ | default off (url_state.ts:1403-1404) | deleted |
| field band (K1040) `fbb` | frame_loop.ts:213,239; field/field_b_app.ts | default off (url_state.ts:1407) | deleted |
| wave 1 at load | shader_warmup.ts (wave 1 gates first frame, 15 s cap); program_registry.ts | compiles section-rgb, arm-strip, junction-field (I: three of K1744's six are today's) | stage c: drop today's programs; measure first (K1744: skipping six was slower on k1738-exp). Stage a leaves wave 1 alone: lean from frame 0 stops today's draws under the hold (gf_app.ts:1241 says today's draws until gf's first program is ready), not its compiles |

**Proposed behaviour when gf cannot draw (ONE look; Levi picks):** the loader stays up (THE HOLD already does this) and
its note turns into a plain error card: "This device can't draw the maze." + one line of why ("WebGL 2 is off",
"the graphics driver stopped", "the shaders failed to build") + a **Reload** button. No automatic retry loop and no
second renderer. The 3 s "Preparing the new renderer, N s" note stays for slow first visits, minus its old-renderer
button. A loss after the maze has shown (over the guard's limit) brings the loader back with the same card. Why: with
today's renderer gone, "off" leaves markers and trail over an empty field (I), which reads as a bug.

## 3. What else depends on today's renderer

**Tests** (direct imports, scratch import graph; line counts O):

| verdict | tests |
|---|---|
| delete (today's drawing) | ribbon_inner (211), ribbon_lean (66), ribbon_round (652), thread_look (69), k320_slim (357), explore_strip (224), sdf_explore (57), sdf_gap_bind (322), samp_table (426), tip_stadium (140), joint_mask (86, I: fans) |
| delete (label/ + field B) | test/render/label/** (13 files incl. fixtures, ~1,935), test/render/field/{band_b, form_b, label_b, label_b_tent, label_b_tentv, label_b_upload, depth, g2, k883, field_core, oracle.manual, cap19_continuity, corner_continuity, corner_solve, label_yield, lib} (~4,250) — none imported by a gf test (O) |
| rewrite onto the thread model | lean_mode (338), pulse_capture (116), pulse_match (288), paint_gameplay (1539: drop its paint_glsl text pins, keep paint_state), explore_gates (296), explore_incremental (85), joint_pairs (94), gap_mask (520: keep the slot-solve half), paint_explore (491) and explore_cut (855): drop shader-text pins of deleted GLSL |
| edit | program_registry (186), shader_warmup (419): remove today's programs |
| untouched | physics goldens `test/physics/byte_identity.test.ts` (no physics change), K87 plan identity, golden dailies, gf_* tests, paint_math/G2 mirror pins (paint_math stays), corner_share, scene_export, rim_curve (I: rims are paint data) |
| re-freeze | `test/ui/param_codec.test.ts` once codec keys go (`CODEC_VERSION` 10 → 11, param_codec.ts:689 O) |

**Params and link keys** (helper scan of `PARAM_DEFAULTS`, url_state.ts:1072-1408, 271 keys):
- Delete, read only by today's variants (O): `labelInk` (lbi), `labelGpu` (lbp), `fieldBand` (fbb). All three are in
  `CODEC_PARAMS` → codec removal → version bump. Link-only flags: `rp`, `gfh`, `gln`.
- Keep (I, reach gf through `paintState`): pulseColor, pulseWidth, hoverColor, frayColor, frayWidth, goldWidth,
  goldTexture, goldTextureStrength, flowSpeed, pulseSpacing. Check each against gf's paint read before any removal.
- `hcl` (main.ts:226) and `gcr` (main.ts:232): not traced; check in stage b.

**Scripts/probes:** `scripts/label_pops.ts` (977), `scripts/label_pops_page.ts` (299): delete with label/.
`scripts/diag_screenshot.mjs` finds the stamp by `/^P\d/` (CLAUDE.md), no renderer flag (O: no `rp`/`gfh` match in
scripts/ except the next): renderer-agnostic. `scripts/phone_pass/k539_g31.mjs:8` documents `QHEAD="rp=sdf"` A/As:
comment-only, update. `app/probe_hooks.ts` exposes renderer stats (GAP_UPLOAD_STATS etc., I): prune hooks of deleted parts.

**Rules/docs:** `.claude/rules/render-ribbon.md` (506; paths are all today's files) → shrink to a thread-model file or
delete; `render-gaps.md` (271) → keep only the under-crossing solve; `render-field.md` (81) → drop form B/label B;
`render-shaders.md` (245), `render-paint.md` (407), `render-explore.md` (978), `render-pluck.md` (804),
`render-routes.md` (138), `render-gpu-field.md` (378), `probes.md`, `render.md`, `gameplay-moves.md` → edit mentions
(counts of today's file names: 18, 7, 5, 6, 6, 6, 5, 4, 4, 3, 1, 1). `docs/lore_index.md` rows; CLAUDE.md "Rendering:"
line and Project Structure (ribbon_*, junction_field, arm_strip, gap_mask, paint_glsl, samp_table, fabric_sdf).

**pixi stays** (O): gf composites through a pixi `RenderContainer` (gf_app.ts imports), and markers, trail, fog,
backgrounds, confetti, appear_fx, pluck overlay/ripple, loss_fx, debug overlay are pixi. Removing pixi is not in scope.

## 4. What gf lacks against today's renderer

| gap | evidence | status |
|---|---|---|
| first visit cold wait | gate 2: 100.3 s desktop cold vs 30 s bar, warm 1.77-1.88 s (diag_1206_parity.md); K1456, K1744 (+3.5 s beside today's six programs) | open, this week's focus; with no escape button the wait is the whole experience |
| phone drag rate | K1369: sim/wall 0.29-0.32 under gf vs 0.62-0.71 today; gf build 22.7 ms in the worker, tables 20.0 ms → about 44 builds/s cap (K1386) | **phone unmeasured under the hold (K1740, waits on Levi's go)**; known: the Pixel's limit is CPU, not GPU (gf_default_gate.md gate 3); the build runs in the physics worker (phw on by default), so the main thread is not the bound (I) |
| high-contrast crossings | thin grey seam vs today's wide black gap; fix named: `gapLook: () => "background"` in `HIGH_CONTRAST_OVERRIDES` (ui/accessibility.ts) | open, one line |
| rainbow reveal front | white bulbs, dark blots (diag_1206); reveal parity K1395/K1472; reveal ink 1.10-1.31x (K1431) | open |
| route bands | K1424 IoU 0.366 vs 0.7 bar | open |
| pulse mask | K1447 0.61-0.80 vs 0.8 | open |
| home build / review page | K1523, K1583 | waiting |
| flow | drawn in gf's shader (K1649) | I: parity unmeasured |
| hover/choice pulses | none | unmeasured |
| ends bar | K1624 (K1315 ends bar to gf) | open |
| look residuals | K1587, K1419, K1432, K1462, K1463, K1478, K1504, K1518, K1642, K1387 (overlays at under-crossings) | open |
| context loss twice while compiling; load-time loss | diag_1206 "not exercised" | untested; the card covers both |
| modes, schemes, devices | diag_1206: 22 rows / 30 loads, nothing today's draws is missing on desktop; markers identical; trail continuous; pluck draws; worker off works | parity on desktop |

## 5. Stages

Each lands alone with `npm test` green and the site working. Lines are rough (I).

| stage | what | files | lines | checks | Levi's eyes | waits on |
|---|---|---|---|---|---|---|
| a0 dead variants | delete today's off-by-default variants: label ink (K868), field band (K1040), `rp=sdf`, `gln` | src/render/label/** (9, ~3,430), field/{band_b*, checks, depth, field_b_app, form_b, g2, geo_group, label_b*, oracle} (17, ~12,390), ribbon/ribbon_sdf (706), program_registry ribbon-sdf* entries, frame_loop label slot (kind always gf or none), main.ts:428, scene.ts:367/374, url_state + codec (lbi, lbp, fbb; CODEC_VERSION 11), tests above, scripts/label_pops*, render-field.md | −18k | suite; codec pin re-frozen; diag_screenshot of a maze under default and rp=gf unchanged | none (nothing visible moves) | nothing |
| a flip | gf is the only path, today's renderer becomes lean from frame 0 (never draws): drop `rp`, imply `gfh=1`, delete renderer_toggle + panel box, hold escape → error card, fallback() → card, GfLossGuard limit → card | frame_loop.ts, gf_app.ts (fallback, attach), gf_status.ts, ui/gf_hold_note.ts, ui/renderer_toggle.ts (del), tweakpane_panel.ts, context_loss.ts, lifecycle.ts, url_state urlOnlyFlags, their tests | ±400 | suite; diag_screenshot daily, ordinary maze, knot, explore, fire, minotaur; each `gfx=` fault shows the card; Reload works | the card's look and words; `gfh=1` borders everywhere | **K1740 phone measurement** + Levi's go; cold wait (K1456) acceptable without an escape |
| b delete drawing | split `RibbonRenderer` into a thread model; delete ribbon_mesh, strip_pass, thread_pass, ribbon_shader, junction_field, arm_strip, samp_table, fan code in joinery, GPU halves of explore_gaps and crossing_gaps; move junction records (`recordData`, `MAX_ROUTES`) out of junction_field; prune probe hooks | ribbon_renderer.ts (2985 → ~1,200 I), ribbon/* , render/*.ts above, app/scene.ts, scene_ref.ts, fabric_maze_renderer.ts (type only), tests above, rules + lore_index + CLAUDE.md | −9k | suite; byte_identity untouched; gf parity probe (diag_1206 rows) before/after, pixel-identical gf frames (I: nothing gf reads changes) | none if pixel-identical | stage a |
| c load + leftovers | wave 1 / warm-up without today's programs (measure cold wait, one at a time, perf lock); port the pluck overlay's shader off gap_mask/paint_glsl/fabric_sdf, then delete those libs (gap_mask GPU half, paint_glsl 1149, fabric_sdf 262); `paint_math` imports from gap_mask → move the shared constants | shader_warmup.ts, program_registry.ts, pluck_overlay.ts, gap_mask.ts, paint_glsl.ts, fabric_sdf.ts, explore_glsl.ts, paint_math.ts, tests | −3k | cold/warm load measured (K1456 method), pluck parity shots | pluck look | stage b; perf lock |

Stage a0 can land now. Stage a is the one that waits for the phone (K1740) and for the cold wait; b and c follow it.

## Risks

1. **No escape from the cold wait.** Today's "Show it with the old renderer" is how a first visit sees anything in under
   ~100 s (desktop). Stage a removes it. K1456 must land first or Levi accepts the wait.
2. **Phone.** Drag at half today's sim rate (K1369) with no fallback; unmeasured under the current gf (K1740).
3. **Lean from frame 0.** Today lean starts at attach; before it the full renderer draws under the hold. Anything gf
   reads that lean skips before attach (leanFresh covers pick/pluck, O) would surface as a blank or stale first frame (I).
4. **The split's size.** ~60 renderer members used outside it; joinery (2977) and crossing_gaps (1587) mix data and
   drawing. Stage b should go file by file with gf frames pixel-compared at each commit.
5. **Pluck overlay** keeps today's GLSL libs alive until stage c; deleting them earlier breaks the pluck strip.
6. **Codec bump** (10 → 11) changes what old links with lbi/lbp/fbb mean: accepted pre-launch, name it in the commit.
