# K1649 s2 notes (the flow's sway moves into gf's shader)

## Established (step 1, from the code)

- The flow is render-only: `RibbonRenderer.flowOffset(x, y)` = FLOW_AMP (0.38) * flowStrength * simplex
  noise3D(x * 0.22, y * 0.22, flowTime * 0.35) for x, and the same at (+61.7, +47.3) for y; the noise is
  simplex-noise 4.0.3's createNoise3D on `SeededRNG((flowSeed ?? 1) ^ 0xf10a)`. paint_state advances
  `flowTime += dt * flowSpeed`.
- `RibbonRenderer.update()` copies the physics positions to chainControls, adds flowOffset to every control,
  re-splines, tucks and writes chainSamples (+ KGEOM/kcv arc tables). Junction apexes come from the arms'
  samples (joinery), so they follow. CPU overlays that do not read chainSamples (markers via
  fabric_maze_renderer.pointFlowed, the ink reveal, hit-tests) add flowOffset to the physics points themselves.
- frame_loop: `Flag.FLOW` while flowStrength > 0 keeps the rest cadence at 30 ticks/s; `flowRender` runs
  renderer.update() + fabric.update() every other rest tick (flowParity). Under rp=gf each such update moves
  chainSamples, gf_app.moved() sees it, and the frame runs a whole gf build (tables, gap window, install).
  gf_app.chanWanted() also refuses the snapshot channel while flowStrength > 0.
- So D (fw 0.3) asleep: ~30 whole builds/s, all flow; fw=0: none.

## Technique (chosen)

- One place moves everything gf draws: the fragment's world point. gf_glsl main() computes
  `p = uMap * gl_FragCoord`; the flow inverts the displacement there: q with q + d(q) = p (one fixed-point step
  from p, then two Newton steps with the analytic noise gradient), and every table lookup and distance runs
  at q. Threads, borders, gaps, junction shapes and the trail move together because they are all read at q.
- The renderer keeps producing UNDISPLACED samples while gf draws with the shader flow on (a renderer flag),
  so flow frames need no update() and no build: a flow frame is a uniform change (uFlow t) and one pass.
  flowOffset itself is unchanged, so CPU overlays (markers, hit-tests, ink reveal) keep following the field.
- The seeded permutation table goes to the shader as `uvec4[16]` (256 bytes); grad3 is a const table.

## Measured offline (jac.mjs, inv.mjs)

- Inverse error, world units, max over 1e5 random points: one fixed-point step + two Newton steps:
  fw 0.3 5e-9, fw 1.0 2.7e-4 (fixed point alone after 3 evals: 2e-4 / 2.7e-2).
- What cannot match exactly: today's flow keeps every width (it displaces the centerline and extrudes a
  constant width); a warp of the plane scales widths across a thread by det(J)/|J t| (J = I + grad d).
  Width factor deviation: fw 0.3 rms 4.3%, max 16%; fw 1.0 rms 14.5%, max 54%. To be measured in px on D.

## Status

- 12:49 compaction; resumed in worktree k1649-s2. Done: gf_flow.ts, the warp in gf_glsl, gf_pass uniforms/regionSig/gridRect pad, renderer flags. Next: wire gf_app.ts (flowInShader decision, tFlowed, uniforms, rect pad, pulse reach, chanWanted), frame_loop flowRender skip, test/render/gf_flow.test.ts.
- 12:51 second compaction; gf_app.ts has the import and the flights/pending `flowed` field (WIP, does not type-check yet).
- 12:52 third compaction; gf_app.ts flowed/tFlowed plumbing through install, flights, in-thread, pending done. Next: chanWanted, per-frame flowInShader, draw uniforms, pulse reach, frame_loop skip, test.
- 13:00 gf_app: shader flow decision per frame (switched, no pluck/bend/fxLive, sflow!==false), flowSet (warp on while tables lack the sway: !tFlowed), gridRect pad, pulse reach + amp, chanWanted opens under shader flow, detach clears; ribbon: flowBaked includes plucks, markerWorld/pickThread apply the field when samples lack it; frame_loop flowRender skips update(); test/render/gf_flow.test.ts.
- 13:01 after compaction: npm test running; gf_home_glsl's program digest pin moves (the warp is new program text, on purpose: re-pin).
- 13:04 after compaction 2: previews up (5865 master 1d5a98816, 5866 branch 4d7e039ae); pflow.mjs (flow-clock same-state capture) written; next: build stamp check, npm run build, exactness batch under the lock.
- 13:08 after compaction 3: npm test + build green on 4d7e039ae; batch 1 (Dfw0, Lfw0, Afw0 exactness, pflow.ps1) running under the lock; tools pflow.ps1 (cases), pcrop.mjs (crops, diffs, tiles), ptime.ps1 (D rest timings), pdrag.mjs (picks, drag, move, marker A/B) written.
- 13:13 batch 1 (perf lock, pflow.ps1): flow 0 vs master, same frozen state: D 0 px (hash 85774907), L 0 px (5de3ca76), A 0 px (264ab6b7). Batch 2 (D flow 0.3: m1 m2 b s0; D1 flow 1.0: m1 b) queued after it (qbatch.ps1), batch 3 (pdrag on the branch, ptime m1 b1 m2 b2 f1) after that. Places for the page: places.json (crossing, junction, turn, border), ppage.mjs builds the page.
- 13:20 batch 2 (perf lock): D flow 0.3, same frozen state (hash 85774907), clocks 37 / 37.9 / 41.3: master vs master 0 / 0 / 0 px; master vs branch with sflow off live (s0, baked) 0 / 0 / 0; master vs branch (shader flow) 113074 / 113409 / 111068 px (max 127-129; 61461 px over 4 levels, 32694 over 16, 7067 over 48, 601 over 96 at clock 37): one-pixel edge rings on every thread and a thinner or wider crossing gap band, from the warp's Jacobian (widths breathe; centrelines match to 5e-9 world). D1 (flow 1.0): 173886 / 174785 / 170527 px (max 133; 77373 over 16, 44972 over 48).
- 13:21 batch 3: pdrag on the branch: picks on the drawn thread 4365 / 4922 shader, 4363 / 4922 baked (the misses are crossings); a 3 s drag rebuilt 57 times in 248 frames, crossings and gaps intact mid-drag and after (crops viewed); a move: head on its run mid-move (viewed); after the move, shader on vs off 112044 px (edges plus the walked run's paint, max 162), the head marker identical in the 4x crop. ptime D rest 10 s (fps cap 55.5 here): master m1 / m2 52.1 / 52.0 fps, main 87.1 / 88.4 %, 36.0 / 36.6 installs/s, ivP95 36 ms; branch b1 / b2 55.4 / 55.4 fps, main 9.9 / 10.0 %, 0 / 0.1 installs/s, ivP95 18.5; branch fw=0 (f1) 55.5 fps, main 8.4 %. GPU: master 555, branch 484, fw=0 69 (gpuS: a whole-frame pass per flow tick, 15 ms each, 31/s): the GPU cost stays.
- 13:24 batch 4 (perf lock): pdrag rerun with a control: after the move, shader on vs off 112081 px (max 162), on vs on again 0 px (max 0), every marker (start, head, exit, minotaur, sword) at the same screen point in both (0 px): the walked run's difference is the technique's edge breathing, not a clock. Drag: 58 rebuilds in 254 frames, the pointer's nearest drawn sample 1.13 px off at the end. ppage.mjs takes the drag dir and the look crops as args 4 and 5.
- 13:28 looks page built (out/pages/index.html, 31 images, every one viewed): D and D1 at 4 places x 3 clocks, x1 and x4; whole frame; the move and drag. A second inexact part found in the start lead (5x crop: its sheen sits ~2 px along the thread from master's): master re-splines the SWAYED controls (ribbon_renderer update, ~line 1900) so arc length, totalLength and controlArcLengths are the swayed curve's; the branch's tables carry the resting curve's, so paint placed by arc (pulse sheen, walked-trail fade) slides up to ~2 px. pcrop count reports levels over 2/4/8/16/48: start lead 833 px, 113 over 16; walked run 783 px, 120 over 16 (max 157). out/checks.json feeds the page's Checks card.
