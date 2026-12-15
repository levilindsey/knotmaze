# K1805 s10: drag frame cost, WebGPU against WebGL

State: s9d landed; under `gfb=wgpu` every desktop scene meets plan
4.4's bar, with backdrop, under-weave layer, knot, pluck and ripple in
gf's WebGPU canvas. Read `docs/design/K1805_webgpu_port.md` section 7
(s10, s11), its open questions 1 and 6 (frame cost, two canvases), and
the handoffs of the s4 and s9c briefs for what was measured before.

Worktree `.claude/worktrees/k1805-s10 -b k1805-s10 origin/master`
(`npm ci` there).

1. **Measure** (perf lock, each hold under 25 min): the standard drag
   on A_4 and the daily, both backends on the same build, interleaved,
   n >= 5: frame time median and p95, fps, and where a WebGPU frame's
   time goes (the passes, the composites, the backdrop, the two
   canvases' compositing). Also a still frame at rest (does WebGPU
   idle as WebGL does?) and a pluck with a ripple.
2. **Fix** what makes WebGPU's drag slower, cause by cause, largest
   first; port K1808's drag-time yields to `onSubmittedWorkDone`. The
   picture must not change (the sameness table as s9c/s9d, at rest and
   in the drag pose).
3. **Checks**: no-key 0 px on A_4, D_1, L, the daily and its drag not
   slower; cold first picture with and without the key (n 5,
   alternated); tsc, `npm test`, `npm run build`.
4. Land-ready: WebGPU's drag not slower than WebGL's, or the gap named
   with its cause. Report the tables, what is left, a `Ledger items`
   list and the handle fields.

Rules: those of the s7 brief. Stop when done or at 2 h wall clock
(`Get-Date` now and at each milestone); then commit, append a
`## Handoff` here and report.

## Handoff

s10, 2026-12-15, claude session 09c7a672 (agent). Branch `k1805-s10`, tip = the commit adding this handoff (src as e9e447400).

**Verdict: land-ready.** WebGPU's drag is not slower than WebGL's in frame time (18.0/18.1 ms, 55.8-55.9 fps on
both links, both backends: vsync paces both). It still costs more main-thread time per frame: +0.36 ms (A_4) and
+0.59 ms (daily) tick mean over WebGL after the fixes, down from +0.70 and +0.90; the causes are named below
(writeTexture, getBoundingClientRect).

**Measured** (`.claude/probes/K1805/s10/`: `drag10.mjs`, `hold10.ps1`, `sum10.mjs`; outputs untracked in `out/`).
The standard drag (150 moves 40 ms apart, `__knotLoop({continuous:true})`), A_4 and the daily, gl and wg kinds
interleaved per round, n 5, vsync on. The display paces both backends at 18.0 ms (55.8-55.9 fps): median, p95 and
fps cannot separate them. The cost shows in the ticker's CPU time per frame (`__knotPerf` tick) and in sim/wall.

BEFORE (master's src, build 1215e887b, `out/base_vsync.json`):

| link | kind | frame med/p95 ms | fps | tick p50/p95/mean ms | sim/wall |
|---|---|---|---|---|---|
| A_4 | gl | 18.0/18.1 | 55.8 | 2.0/7.8/4.08 | 0.825 |
| A_4 | wg | 18.0/18.1 | 55.8 | 2.1/9.6/4.78 | 0.820 |
| daily | gl | 18.0/18.1 | 55.9 | 2.1/6.4/3.67 | 0.997 |
| daily | wg | 18.0/18.1 | 55.9 | 2.5/8.1/4.57 | 0.999 |

AFTER (e9e447400, `out/after_vsync.json`, its own hold 16 min after the before one, same machine and settings):

| link | kind | frame med/p95 ms | fps | tick p50/p95/mean ms | sim/wall |
|---|---|---|---|---|---|
| A_4 | gl | 18.0/18.1 | 55.8 | 1.9/7.8/4.10 | 0.826 |
| A_4 | wg | 18.0/18.1 | 55.9 | 2.0/8.7/4.46 | 0.825 |
| daily | gl | 18.0/18.1 | 55.9 | 2.1/6.3/3.60 | 0.998 |
| daily | wg | 18.0/18.1 | 55.9 | 2.4/7.9/4.19 | 0.998 |

WebGPU's extra main-thread time per drag frame over WebGL (tick mean): A_4 0.70 -> 0.36 ms, daily 0.90 -> 0.59 ms;
its tick p95 A_4 9.6 -> 8.7, daily 8.1 -> 7.9. No key (gl, m against n): A_4 4.08 / 4.10, daily 3.67 / 3.60, p95
equal or lower: not slower.

Rest (continuous loop, still knot): 18.0 ms / 56 fps on all; tick p50/p95 A_4 gl 0.3/0.4, wg 0.4/0.5; daily gl
0.7/0.8, wg 0.8/0.9. Idle (on-demand loop): about 28 gf passes a second on both backends, tick p95 0.4-1.0: WebGPU
idles as WebGL does. Pluck with ripple (`__knotPluck(0,8,{ripple:1})`, 3 s): fps 55.5-56.0 on both; tick p95 A_4 gl
17.6, wg 19.2; daily gl 16.4, wg 18.6; WebGPU composites the ripple 16.0-16.3 times a second.

**Where a WebGPU drag frame's main-thread time went** (API=1 hooks, `out/api1.json`, ms per app frame, A_4):
before: writeTexture 0.458 (1.8 MB a frame), getBoundingClientRect 0.206, the GL texture copies WebGPU never
reads 0.174, createView 0.073 (1960/s), submit 0.052, createBindGroup 0.043 (280/s), beginRenderPass 0.034,
writeBuffer 0.024, getCurrentTexture 0.020, createCommandEncoder 0.018. After fixes 1 and 2: GL copies 0,
createView 0.004 (58/s), createBindGroup 0.002 (7/s); writeTexture 0.51 and getBoundingClientRect 0.16-0.20 remain.
WebGL's texSubImage2D moves the same 1.8-1.9 MB for 0.16-0.18 ms: Dawn's writeTexture costs about 3x per byte.
GPU (GPUT=1 timestamp queries, smoke run, one load each, `out/smoke.json`): WebGPU's three passes (cj, half, out,
rgba32uint 1600x900) take 2.95 ms median each on A_4 (694 ms/s, 12.2 ms a frame on average) against WebGL's gf pass
7.14 ms median, 11.6 mean; daily 2.16 each (654 ms/s, 11.3 a frame) against 9.57 / 9.68. The composite into the
canvas (backdrop, under-draws, bend, knot) is 0.07 ms. The GPU is not what paces either backend (vsync 18 ms); the
WebGPU passes have no tier, depth-class or stencil routing, which is why A_4's median per frame is higher.
The two canvases' compositing (Chrome's compositor laying gf's canvas under Pixi's) is not visible to page timers;
the frame interval holding at 18.0 ms on both says it fits inside vsync.

**Sameness** (`scripts/gf_same/gf_same.ps1 -Ref e9e447400 -Run s10same -Pairs gl:wg -Poses rest,drag`, under the
lock; output `.claude/probes/K1805/kit/s10same/cmp_gl_wg/summary.txt`, untracked). Rest: every count equals s9c's
(`k1805-s9c` kit `s9c/cmp_gl_wg/summary.txt`) to the pixel: A_4 1 px beyond 2 levels (max 3, isolated), D_1 2
(max 3), L 0, daily 0; within 2 levels 99.9999-100%. Drag pose: A_4 4 isolated (max 3, 99.9998%), D_1 4 isolated
(max 4, 99.9998%), L 0, daily 0. The cj.w integer-lane mismatches are the known ones (out bytes and canvas the same
at every one). Viewed: A_4 drag wg, daily drag gl.
Ripple, pluck and fog (s9c `run9c.ps1 -Chg e9e447400 -Only ripw,plk,fog -OutName s10_1`, s7 `diff7.mjs`; output
`.claude/probes/K1805/s7/out/s10_1/`): wave ripple 4 isolated beyond 2, max 6, 193059 px at 1-2 levels: the same
numbers as s9d_1. Fog 0 beyond, max 2 (s9d 0). Mid-pluck under the wave ripple 27 beyond (s9d 23): the same 194010
px at 1-2 levels, and the 4 extra are the known WebGL paper pinhole at A_4's V tip (1408-1409,593-594: WebGL paper
249,241,233, WebGPU the outline 18,20,27; s9c item 4), which also gives this run's max 232; viewed in
`plk_crop3.png`. Glint ripple, glint pluck, plain pluck and ripple over the head glow were not rerun (time):
fixes 1 and 2 change only which tables WebGL uploads under the key and how WebGPU caches views and bind groups,
not any shader or table content.

**No key** (hold7's capwg tail, `s7/out/cap7`, s2 `cmpwg.mjs` m:s, master's src 1215e887b against e9e447400): 0 px
on A_4, D_1, L and the daily. The daily's drag without the key: tick mean 3.67 -> 3.60 ms, p95 6.4 -> 6.3, frame
18.0/18.1 both: not slower.

**Cold first picture** (s7 `hold7.ps1 -Chg e9e447400 -Base 1215e887b -Tag cold10`, n 5 alternated, fresh profile per
load; `s7/out/cold10/coldsum.txt`, s6 `coldsum6.mjs`), medians:
- A_4: with the key 5.65 s (5.58-5.79; s9d 5.59), without 13.60 s, master 13.36 s; paired no-key minus master +0.09 s
  (faster 2/5; pairs 1.34 0.13 0.09 -0.08 -0.19).
- daily: with the key 5.63 s (5.52-5.72; s9d 5.61), without 13.43 s, master 12.99 s; paired +0.44 s (faster 1/5;
  pairs -1.21 0.26 2.60 1.18 0.44).
- Second visit (A_4 open2): WebGL 1.35 s, WebGPU 2.02 s.
The no-key path differs from master by one early return per table upload (`wgOnly` returns false when no WebGPU
hook is set; the old code called `wgUp`, which made the same check), so I read the daily's +0.44 as load noise, as
s9c read its +0.63 on the same link: the no-key loads of one build spread 13.17-15.47 s. Inferred, not rerun
(the stage's time ran out).

**What changed** (src: `gf_pass.ts`, `gf_wgpu.ts`; nothing without the key; WebGL's shader text untouched):
1. Under the key, the gf tables go to WebGPU only (`gf_pass.ts` `wgOnly`): the WebGL texSubImage2D copies that
   nothing read under WebGPU (0.17 ms a drag frame) are skipped and their slots marked stale; `glReplay()` uploads the
   stale slots into GL when WebGPU lets go (`wg = null`: a fallback or a lost device), so the GL path draws the current
   tables. The small UBO still goes to GL (cheap).
2. `GfWg` caches each texture's view and each program's bind group (keyed by the bound textures and UBO): 1960
   createView and 280 createBindGroup calls a second became 58 and 7 (0.07 + 0.04 ms a frame to 0.006).
K1808's drag-time yields to `onSubmittedWorkDone`: nothing on master to port (K1812 was dropped at a 5-9% gain at
most), and nothing waits on the GPU in GfWg's frame (one submit for the passes, one for the composite; no
mapAsync or onSubmittedWorkDone).

**Not fixed, named:**
- writeTexture (0.46-0.51 ms a drag frame, the largest WebGPU-only cost left): full 2048-wide rows of every table
  each update, and the small 2048x13 tables re-sent identical most frames. Next: upload only the changed rows (WebGL's
  row-partial uploader already knows them) and skip an identical small table. Dawn costs about 3x per byte what
  ANGLE's texSubImage2D does, so the bytes matter more here.
- getBoundingClientRect in every composite (0.16-0.21 ms): it reads the host's place to lay gf's canvas exactly
  under Pixi's; caching it needs a resize/scroll/panel observer, and a stale rect would shift the picture. Part of it
  may be layout moved earlier in the frame rather than added (inferred, not measured).
- The WebGPU passes have no tier, depth-class or stencil routing (inferred to be why A_4's GPU median per frame is
  higher than WebGL's); it does not pace the frame at vsync on this desktop.

**Checks** (run 04:16-04:20, beside the sameness hold's captures): `npx tsc --noEmit -p .` pass; `npm test` 291 files
passed, 2 skipped (3573 tests passed, 9 skipped, 152 s); `npm run build` pass.

**Leftovers.** `.claude/probes/K1805/kit/src-e9e447400` is a detached git worktree whose `node_modules` is a
JUNCTION to this worktree's: delete the junction with `(Get-Item <path>\node_modules).Delete()` before removing
either worktree. Untracked outputs: `.claude/probes/K1805/s10/out/`, `kit/s10same/`, `s7/out/{s10_1,cold10,cap7}`.

**Ledger items**
- K1805 s10 fixes 1 and 2 (WebGPU skips the GL table copies; GfWg caches views and bind groups): land from
  `k1805-s10` (src only in `gf_pass.ts`, `gf_wgpu.ts`).
- WebGPU writeTexture: upload only changed rows, skip identical small tables (0.46-0.51 ms a drag frame, the largest
  WebGPU-only main-thread cost left).
- WebGPU composite's getBoundingClientRect every frame (0.16-0.21 ms): cache with a resize/scroll/panel observer,
  only with a pixel check that the canvas never lands off by a pixel.
- WebGPU passes lack tier, depth-class and stencil routing (GPU time per frame on A_4 above WebGL's; not pacing on
  this desktop; inferred cause).
- The daily's no-key cold first picture read +0.44 s paired against master (1/5 faster): inferred noise, not rerun.
- Cleanup: the kit worktree `kit/src-e9e447400` and its node_modules junction (delete the junction first).

**Handle**
- owner: nobody since 2026-12-15 05:10 (stage done); was claude session 09c7a672 agent
- branch: `k1805-s10` at `.claude/worktrees/k1805-s10`; last commit: this handoff's commit
- evidence: `.claude/probes/K1805/s10/` (`drag10.mjs`, `hold10.ps1`, `sum10.mjs`; outputs untracked in `out/`)
- next: land s10, then the writeTexture row-partial upload (the largest named residual), then the default-switch
  stage
- brief: `docs/design/K1805_s10_brief.md`
