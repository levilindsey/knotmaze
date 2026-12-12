# K1805 s2: a whole first picture through WebGPU, in the app, behind a key

Levi, 2026-12-11: "Port the renderer to WebGPU ... Proceed asap now."
Runs alongside s1 (the plan, `docs/design/K1805_s1_brief.md`, written on
branch `k1805`): this stage builds the thing the spike did not, an end
to end first picture in the real app, so the plan's stages rest on a
working path and a measured cold load.

The spike (S33: Handoff in `docs/design/K1456_s33_brief.md` on branch
`k1456-s33`, tip 92e3e7d5e; kit `.claude/probes/K1456/s33/` there, with
the WGSL for the three first-set programs, the dumped data and the
standalone page) measured the compiles only: 4.01 s cold for the set.

## This stage

Worktree `.claude/worktrees/k1805-s2 -b k1805-s2 origin/master`
(`npm ci` there). Take the spike's tools with
`git show k1456-s33:<path>`; that branch's `src/` is not master's, so
build on master's code.

1. **A link key `gfb=wgpu`** (off by default; WebGL untouched without
   it). With it, in the real app on A_4: a WebGPU device and its own
   canvas layer, the three first-set programs as WGSL pipelines created
   with `createRenderPipelineAsync` as early as K1803's prestart allows,
   fed from gf's live data tables (the same float rows the WebGL path
   uploads; write the texture/buffer uploader), drawing the gf passes
   the first picture needs, composed with the rest of the page as today
   (the loader, the DOM chrome, Pixi's non-gf layers: get them on screen
   however is quickest and say how; a second canvas stacked under or
   over Pixi's is fine for this stage).
   Use the fastest honest route for the shader text (the spike's
   translation path or its output), and say what was mechanical and what
   was hand-fixed.
2. If the key is set and WebGPU is absent, or the adapter would compile
   with FXC, or anything fails before the first frame: fall back to the
   WebGL path at once, visibly logged.
3. **Measure** (perf lock, fresh profile per load, interleaved with
   WebGL on the same build, n >= 5, in an open browser and right after
   launch): navigation to first full picture, on A_4 and the daily; the
   second visit; the timeline (device ready, each pipeline ready, first
   draw). Then at rest and in the standard drag: frame time and fps
   against WebGL.
4. **The picture**: WebGPU against WebGL at rest on A_4, D_1, L, the
   daily (pixel difference, where, how much; view the crops yourself and
   say plainly what is missing or wrong, e.g. passes not ported yet).
5. Report: what works end to end, the cold table, the picture
   comparison with crop paths, frame cost, what is still WebGL-only
   (programs outside the first set, effects, explore, readbacks), and
   what you learned that the plan needs (the seam that worked, the
   shader route's pain points).

Land-ready (it may land behind the key if): without the key nothing
changes (0 px, load not slower, `npm test` and `npm run build` green),
and with it A_4's first picture is complete enough to compare. If not
land-ready at the cap, leave it on the branch.

Other agents are working in other worktrees (k1805 the plan, k1808 gf's
drag scheduling, k1815 a shader spike, k1816 and k1817 physics): never
touch them.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked
  (never commit a copied `dxcompiler.dll`).
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min; wait
  for a held lock inside one blocking command.
- Never use Chrome's `--virtual-time-budget`. Never terminate the gf
  compile worker mid-link. Never show the old renderer. Never wake,
  unlock or send input to the phone. Delete only Chrome profiles your
  own kit created, by their exact names.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report as step
  5 says, with a `Ledger items` list and the handle fields.

## Handoff

(K1805 s2 agent, stopped at the 2 h cap, 2026-12-12 ~01:00; the follow-up run (01:05-02:30) added the
landing checks, the cold table, L and the daily: see "Follow-up" at the end. Branch `k1805-s2`, worktree
`.claude/worktrees/k1805-s2`, never pushed. Probes: `.claude/probes/K1805/s2/`, outputs untracked under its `out/`.)

### What works end to end (observed)

- `gfb=wgpu` draws gf's first set through WebGPU in the real app (A_4 and D_1 reached
  `__knotGfBackend` "wgpu", gf passes > 0, no `fail`, no context loss). Without the key nothing in
  `gf_wgpu*.ts` runs; `__knotGfBackend` reads "gl".
- The seam: `GfPass` keeps building and uploading its tables exactly as before and mirrors every upload
  (`wgUp`) into `GfWg`, which owns a device, one bind group per full program, rgba32uint targets per part
  (cj, half, out) and an overlay canvas (bgra8unorm, premultiplied, `position: fixed`, prepended to body,
  `pointer-events: none`). The composite (and the look composite) draw `out` into it. Pixi still runs
  everything else; the gf mesh's GL composite is skipped when WG drew the frame.
- Pipelines are made with `createRenderPipelineAsync` as soon as the GfPass knows its first set (the
  K1803 prestart point); timeline on A_4 (hold1 capture profile, warm-ish): adapter 0.9 s, device 0.9 s,
  comp 0.8 s, look comp 1.4 s, the three first-set passes 3.4 / 3.6 / 4.5 s, first draw right after the
  last. Three more pass pipelines arrived at 57-60 s (a later set wanted by `activeProgs()`; not
  investigated).
- Fallback: no WebGPU, a fallback adapter, an adapter without "subgroups" on Windows (inferred, not
  checked in Dawn: the FXC path), a translate or pipeline error, `uncapturederror` or device loss all
  call one `fail`, which logs `console.warn "K1805 gf wgpu: falling back to WebGL: <why>"` and hands the
  frame back to the WebGL path. Observed only for a translate error before the first frame (the
  `#ifdef` bug, twice, during the smoke: the warning, then GL composites); the other triggers are code
  paths not exercised on this desktop (it has WebGPU on D3D12 with subgroups).
- Shader route: all mechanical, no hand-edited WGSL. `gf_wgpu_port.ts` applies K1456 S33's port33.mjs
  rewrites (Loose std140 block at binding 0, GfU at 1, textures from 2 with one sampler, `#version 450`,
  precision dropped) plus one new rule (`wgResolve`: resolve `#if/#ifdef` first, SPLIT2's undefined
  uniforms broke the port otherwise); naga-wasm 31.1.0 translates to WGSL in up to 4 workers at runtime.
  Hand-written: the vertex stage (a full-screen triangle), the y-flip of the frag-coord map
  (`[m0, m1, -m2, m2*H+m3]`) and of scissors, and the uploader.

### The picture (observed; capwg.mjs + cmpwg.mjs, one profile, view gate + physics hash equal)

| link | pair | px | over 24 | max | where |
|---|---|---|---|---|---|
| A_4 | master vs change, no key | 0 | 0 | 0 | - |
| D_1 | master vs change, no key | 0 | 0 | 0 | - |
| A_4 | GL vs WebGPU | 30,743 | 467 | 236 | start marker (398), finish marker (69) |
| A_4 | same, both markers masked | 29,812 | 0 | 4 | thin, along thread edges, whole maze |
| D_1 | GL vs WebGPU | 33,841 | 29 | 119 | finish marker only |
| D_1 | same, both markers masked | 33,572 | 0 | 5 | thread edges |

What the crops show (viewed): in WebGPU the start and finish markers sit UNDER gf's picture: a dark
thread end and ring are drawn over the start disc, and the finish flag is half covered (A_4 crop1,
crop3; D_1 crop1). Everything else is the same picture to within 4-5 levels on thread edges (inferred:
precision/AA rounding, ANGLE-D3D11 vs Dawn). Nothing else is missing at rest on A_4 and D_1.
L and the daily were NOT compared: capwg takes ~2.5 min a shot and hold1's 14-min cap ended it after
L's master shot. A rerun of them (hold2.ps1's tail) never got the lock.

### Frame cost (observed; wgframes.mjs, A_4, one profile, interleaved, 3 GL / 2 WebGPU counted loads)

At rest and in the standard drag both read the same: rAF median 18.0-18.1 ms, p95 18.2-18.3, ~55 fps,
gf passes 55.5/s, WebGPU draws 55.5/s. Inferred: this desktop's frame is display-paced here, so this
stand cannot see a GPU cost difference at this size; K1805 s4 measures the draw cost itself.

### Cold table: measured in the follow-up (below); this was the state at the cap

hold2.ps1 (fresh profile per load, GL / WebGPU / master interleaved with the order rotated by round,
launch + open browser + A_4's second visit, A_4 and the daily, coldsum.mjs to sum) is written and
parse-checked but never ran: the lock went to other agents (K1808, K1805 s4, K1805 s3) from 00:18 to
past the cap, and its one turn (00:47) refused because K1805 s5's server held port 5986 (hold2.ps1
now takes `-Port`; use a free one). The only load times are hold1's capture profile (not cold, not
interleaved, n = 1; do not use as a result): A_4 first gf pass 5.8 s WebGPU vs 15.6 s master / 16.6 s
change under GL; D_1 8.7 s WebGPU vs 1.9 s / 17.3 s, order-dependent.

### Land-ready bar (at the cap; superseded by the follow-up's verdict below)

- 0 px without the key: observed on A_4 and D_1 (L and the daily not shot).
- npm test / npm run build: NOT run. hold1 skipped them (past 18 min of its hold); hold2 runs them
  first but never got the lock. So the change is NOT type-checked: `preview.ps1` builds with vite
  alone, and only that build is known to succeed.
- Load not slower without the key: NOT measured (the cold table above).
- Entry bundle: 1745 KB -> 1746 KB; the change adds `naga_bg.wasm` (2,069 KB) and a 14 KB worker,
  fetched only by the WebGPU path (inferred from the code; not checked on the wire).
- So the bar is NOT shown to hold: leave it on the branch.

### Still WebGL-only or missing under the key

- The start and finish markers draw under the overlay (observed); the head and every other Pixi layer
  above gf must too (inferred, not shot): the overlay sits over Pixi's whole canvas.
  The fix needs gf's output inside Pixi's layer order (a shared canvas, or the markers moved to a layer
  over the overlay).
- No tier route and no region draws: WG draws every full program over the whole rect each pass.
- Ripple bend, explore, effects, readbacks, the second program set's split programs: GL only.
- Under the key the GL path still uploads its tables and compiles its GL composite (wasted work).
- Possible latent bug (inferred, not observed): a program's Loose buffer is written with
  `queue.writeBuffer` before the encoder is submitted, so a program drawn twice in one frame would draw
  both times with the last write.

### Learned for the plan

- The seam that worked: mirror the GL path's uploads into the WebGPU backend (one `wgUp` per table
  upload) rather than a second data path; the pass logic stays shared.
- Translate at build time, not at runtime: naga-wasm costs a 2 MB wasm per load and worker start-up;
  the port is mechanical, so a Vite plugin can emit WGSL beside the GLSL.
- A second canvas is quick but breaks layer order (markers); the real port needs Pixi's other layers on
  the same device or gf composited inside Pixi.
- PowerShell variables are case-insensitive (`$k` clobbered `$K` in a probe script).

### Follow-up (2026-12-12 01:05-02:30): landing checks, cold table, L and the daily

**Landing checks (observed, on 06cc6dee9, outside the lock).** `npm test` exit 0 in 196 s: the type
check (`tsc`, `tsc -p notices`, `tsc -p tsconfig.tests.json`) passed; 289 test files passed, 2 skipped;
3520 tests passed, 9 skipped. `npm run build` exit 0 in 23 s. Source is unchanged from df7143fa0 (the
measured build) through HEAD: later commits touch only probes and this brief.

**Cold table (observed; hold2.ps1 under the lock 01:40-02:02, port 5947, builds df7143fa0 and master
d461f5164, a fresh profile per load, GL / WebGPU / master interleaved with the order rotated each
round, n = 5 per cell, s from navigation to the first FULL picture).** No load showed K1456 S22's quick
tier (it is opt-in, `gfx=quick`), so on every load the first gf pass is the full picture; wgcold.mjs
now waits for `compileLog.quick.full` whenever the quick tier shows. No load capped, fell back or
lost the device.

| link, visit | master, no key | change, no key | change, `gfb=wgpu` | WebGPU - WebGL (paired) |
|---|---|---|---|---|
| A_4, browser just launched | 18.48 [16.25-21.22] | 17.63 [17.19-20.02] | 6.35 [5.91-6.91] | -11.28 [-13.11..-10.99], 5/5 |
| A_4, browser open 6 s | - | 14.45 [12.37-16.44] | 5.61 [5.23-5.96] | -8.84 [-10.48..-7.14], 5/5 |
| A_4, second visit | - | 1.40 [1.31-1.43] | 2.24 [2.09-2.29] | +0.84 [+0.74..+0.89], WebGPU slower 5/5 |
| daily, browser just launched | 16.14 [15.78-19.22] | 16.45 [16.23-20.90] | 5.95 [5.76-6.69] | -10.47 [-14.23..-9.75], 5/5 |

- Without the key against master (paired, same round): A_4 +0.12 s [-3.59..+3.77], the change faster
  in 2/5; the daily +0.45 s [-2.78..+4.34], faster in 1/5. Both sit inside a ±3-4 s spread. Observed:
  no difference this table can see. It cannot rule out a slowdown under about 1.5-2 s.
- Bytes on the default page (built dist, observed): `gf_app` 436,667 -> 450,907 B (+14.2 kB: GfWg is
  imported statically), the entry +141 B. The worker (14.7 kB) and `naga_bg.wasm` (2.12 MB) are
  fetched only under the key (inferred from the code; not checked on the wire).
- WebGPU timeline, A_4 cold, medians (s): adapter 0.92, device 0.95, composite pipelines ready 1.26 and
  1.66, the three pass pipelines ready 4.00 / 4.63 / 6.32, first draw 6.34, first composite 6.40;
  request to WGSL (naga in the worker) at most 1.03. The daily's is the same shape (passes 3.83 / 4.67 /
  5.93). The second visit's: device 0.53, translation up to 0.62, passes 1.58 / 1.90 / 2.19.
- Inferred, not tested: WebGPU loses the second visit because it translates every program again on
  every load (naga's wasm in a fresh worker, about 0.6 s here), where WebGL's second visit reuses
  Chrome's program cache. A build-time WGSL table (K1805 s3) would remove that step.

**L and the daily (observed; capwg.mjs + cmpwg.mjs, one profile, view gate and physics hash equal).**

| link | pair | px | over 24 | max | where |
|---|---|---|---|---|---|
| L | master vs change, no key | 0 | 0 | 0 | - |
| daily | master vs change, no key | 0 | 0 | 0 | - |
| L | GL vs WebGPU | 53,171 | 165 | 126 | finish marker (71), start marker (35 + 19), ~37 px scattered (at most 3 a tile) |
| daily | GL vs WebGPU | 47,262 | 157 | 126 | start marker (60 + 58), ~39 px scattered (at most 2 a tile) |

Viewed crops (`out/cap2/<link>_s-swg_crop<k>.png`): the marker tiles show the marker-order issue above (a
thread end drawn over the start disc, a pink stroke across the finish flag). The two scattered tiles
viewed (L crop4, daily crop3, thread crossings) look the same side by side. The marker order is left alone (the plan puts gf's
canvas under a transparent Pixi; a later stage does it).

**The three pipelines wanted late (A_4's 57-60 s).** Observed on L and the daily under the key: three
more pass pipelines are requested 37.65 s (daily) and 119.85 s (L) into the page, about 2.4 s before the probe
saw the reveal done and its effects gone (`revealDoneAt` 40.13 / 122.22, a 200 ms poll), and they are
ready 3-7 s later. Inferred from the code, not traced live: under the key `drawWg` and `drawReady` ask
`wg.want` only for `activeProgs()`' full programs. During the reveal that set is `lprogs[1]` (the look
over the reveal form). When the reveal ends `rv` goes null, `activeProgs` switches to `lprogs[0]`
(the look's rest form), and its three full programs are requested only then. Meanwhile `drawSets`
falls back to the reveal form with `revealAllTex`, so no frame goes blank. WebGL differs: its
`priority()` compiles the rest form's full programs early, during the reveal. A fix (not applied: it
would change the measured build) is to want the rest set's fulls too while `rv` is set, mirroring
`priority()`.

**Against master's K1805 s3 (68c521575; observed with `git merge-tree`, git 2.33).** package.json and
package-lock.json carry byte-identical changes on both sides (`naga-wasm` 31.1.0), and vite.config.ts
(changed only on master) merges cleanly: no textual conflict.

Adopting `gfWgsl()` + `wgsl/translate.ts` in place of `gf_wgpu_port.ts` would take (read from the code,
not tried):
- Delete `gf_wgpu_port.ts`. `gf_wgpu.ts` imports `wgLaneKind`, `wgLanes` and `WgLayout` from
  `./wgsl/translate` (its header calls it a superset of the port's API).
- The texture binding takes `t.sample` in place of `t.u ? "uint" : "unfilterable-float"`. `WgLayout`
  gains `uboSize` and `sample`, and `smpBinding` is -1 only for the vertex shader. s2 keeps its
  hand-written vertex WGSL (entry `vs`), so that changes nothing.
- In `GfWg.want`, `await gfWgsl(src)` first. On a hit, build the module from `entry.wgsl` and
  `entry.layout` with no worker. On a miss, fall back to the worker.
  - Import `table.ts` dynamically, under the key only, so the key-to-URL map (about 2 kB) stays off the
    default page.
- The worker calls `wgTranslate(naga, src, "fragment")` (naga-wasm's browser entry after `init()`, the
  `WgNaga` shape) in place of `wgPort` + `translate()`. That adds `wgCheck`'s re-parse on a miss.
- Keys match only when the run-time GLSL text equals the build's. sources.ts builds with a 65536-byte
  uniform block and the halves. Under the key s2 sizes the block from the GL context's
  `MAX_UNIFORM_BLOCK_SIZE` (65536 on ANGLE D3D11) and takes the halves on Direct3D, so this desktop
  should hit (inferred). Another GPU could miss and translate at run time; pinning the block to 65536
  under the key would close that.
- Expected effect (inferred): cold and second-visit loads drop the request-to-WGSL step (up to 1.0 s
  cold, 0.6 s on the second visit), and no default page fetches the 2.1 MB wasm.

**Land-ready against this brief's bar: yes.**
- No key, 0 px: A_4, D_1, L and the daily (observed).
- No key, load not slower: no difference within the table's ±3-4 s spread, n = 5 (observed).
- `npm test` and `npm run build`: green (observed).
- With the key, A_4's picture is complete enough to compare: the same within 4-5 levels except the
  markers (observed).

The known gaps under the key stay: the marker order, the late rest-form pipelines, and the second
visit 0.84 s slower than WebGL.

### Next

1. Rebase onto master (K1805 s3) and adopt `gfWgsl()` as above, then re-run hold2.ps1's second-visit
   cell (`-Links a4`): whether the table closes WebGPU's +0.84 s.
2. Want the rest form's full programs during the reveal under the key (mirror `priority()`), then check
   the late requests are gone (capwg's `jobs[].at` against `revealDoneAt`).
3. The markers: the planned stage that puts gf's canvas under a transparent Pixi, then re-shoot A_4.
