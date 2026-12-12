# K1805: porting the renderer to WebGPU (the plan)

Levi, 2026-12-11: "Port the renderer to WebGPU ... Proceed asap now."
Brief: `docs/design/K1805_s1_brief.md`. The parallel code stage s2
(`docs/design/K1805_s2_brief.md`, worktree `.claude/worktrees/k1805-s2`)
builds the first picture behind `gfb=wgpu`; this plan is written around
it.

Why port: the cold load is about 12 s on the desktop, and about 11 s of it
is FXC compiling gf's first set (A, B, C) through ANGLE on D3D11 (S32,
observed). Under WebGPU the same set compiles in 4.0 s cold, n=5
(S33, observed: Tint, then DXC, then the driver). The 6 s target (K1795)
is in reach only on that path.

Every claim below is tagged **observed** (measured or read in code, with
its source) or **inferred** (reasoned, not yet tested). Sections 1, 2, 3
and 7 were written first so code stages can be briefed from them.

**Waiting on Levi** (everything else is decided by the checks named in
each stage):

1. **A tolerance instead of 0 px.** The WebGPU picture cannot be made
   bit-identical to the WebGL one (section 4.3). The proposed bar is
   integer lanes exact, the final picture within 2 levels at 99.99% of
   pixels, and every pixel beyond that shown to you in crops before the
   switch (4.4). Is that the bar?
2. **The phone run (s9).** It needs the phone unlocked on its charger,
   with Chrome free to use, for about 20 minutes. When?

## 1. Inventory, and whether Pixi can carry it

### 1.1 What gf draws with (observed, code on master 0a9c841c7)

- **Programs.** One vertex shader, `GF_VS` (gf_glsl.ts:21-25), a
  fullscreen triangle from `gl_VertexID`. The fragment text is `gfSrc`
  (gf_glsl.ts:1029) composed in TS into forms: tiers (`GF_TIERS`, one
  tier and the full program behind it, routed by stencil), home and retry
  (gf_glsl.ts:119, 158), the halves (`gfHalves`, gf_halves.ts:353: the
  look program split into parts C, A, B), the UBO form (gf_ubo.ts), pack
  (`packForm`, gf_pass.ts:1520: one `uvec4` output), reveal, look,
  explore and quick (gf_reveal/look/explore/quick.ts), plus bench-only
  split and `gl_FragDepth` forms. The sets are built at gf_pass.ts:243-327
  (look, plain, reveal, look over reveal, quick), and that is the order
  `compileSources()` (gf_pass.ts:804) hands the compile worker; S33
  counted 26 entries, the first set being C, A, B. The halves and the UBO
  form are on by default only when the GPU name matches `/Direct3D/`
  (gf_app.ts:170-176). The text also depends on a device limit:
  `uboLen(MAX_UNIFORM_BLOCK_SIZE)` (gf_pass.ts:418, gf_ubo.ts:34) sizes
  the block. `gf_home_glsl.test.ts` pins the sha256 of the app pass's
  distinct sources against a fake GL.
- **Passes per frame** (`GfPass.draw()`, gf_pass.ts:1205-1400). Bind the
  target, clear it with `clearBuffer*` (a region redraw first sets a
  scissor, so the clear is scissored), route by stencil, then the halves
  in order: C into `cjT`; A into `halfT`, reading `cjT` on unit 2; B into
  the target, reading `halfT` on unit 1. Each is `drawArrays(TRIANGLES,
  0, 3)` on an empty VAO, then `invalidateFramebuffer(DEPTH_STENCIL)`.
- **Render targets.** `GfTarget` (gf_pass.ts:90): the main target is one
  RGBA32UI attachment plus DEPTH24_STENCIL8 (gf_app.ts:585). In its
  `uvec4`, x, y and z hold float bits (ink, cov, the look lanes) and w
  packed integers (hk, lkJb, ha, hi). The halves' targets are RGBA32UI too
  and share the stencil. Float and RGBA8 targets with MRT exist for the
  probe counts and bench forms (gf_pass.ts:103, 1229).
- **Routing.** Tier programs draw with stencil EQUAL 0 and INCR on pass;
  the last (full) program with EQUAL 0 and KEEP (gf_pass.ts:1287-1308).
- **Data textures,** all read with `texelFetch`, all uploaded by gf_pass
  itself with `texImage2D` on a size change and `texSubImage2D` otherwise:
  unit 0 the packed tables (RGBA32F, 2048 wide, `upload(T, K)`,
  gf_pass.ts:1117-1147), 5 reveal (RGBA32F), 6 look (RGBA32F), 7 sample
  positions (R32F), 8 gold paint (R32F), 9 pulse geometry, 10 reveal FX,
  11 explore, 12 gap window, 13 route bands (RGBA32F). Units 1 and 2 are
  the halves' RGBA32UI outputs. The `GfU` uniform block (std140,
  binding 7, up to 4096 `vec4`s) holds the Ch, KC and K tables. The other
  uniforms are loose `gl.uniform*` calls (gf_pass.ts:1343-1365).
- **Composite.** `GfComposite` (gf_pass.ts:1566, `COMP_FS` at 1475)
  reads the target at `gl_FragCoord` and draws onto the canvas inside a
  Pixi `RenderContainer` (gf_app.ts:869). The callback does raw GL on
  `renderer.gl` and then resets Pixi's shader, geometry, texture, state
  and buffer caches (gf_app.ts:895-899). When Pixi is drawing the world
  into the pluck ripple's filter texture, the composite draws into that
  texture with its Y flipped (gf_app.ts:860-886, K1454).
- **Sync and readback.** Fences hold the app from drawing while a new
  program is pending (`gpuBusy`, gf_pass.ts:749-759) and stand in for
  KHR where it is missing; `EXT_disjoint_timer_query_webgl2` times the
  draw. `readPixels` appears only in probes and stats (`counts()` and
  `regionCheck()`, gf_app.ts:1828-1898).
- **Compile.** The compile worker (gf_compile_worker.ts) links each
  program on a fresh OffscreenCanvas WebGL2 context only to put FXC's
  binaries in Chrome's disk cache; main's `gfPrestart` (main.ts ~271-330)
  starts it right after `app.init`. It must never be terminated mid-link
  (K1738: a 24 s GPU-process freeze). shader_warmup.ts warms the
  registry's programs; `gfRibbonOnlyProgram` skips the hidden ribbon
  meshes.
- **Loss.** context_loss.ts: a cover after 3 s, one early reload (K1550),
  and `GfLossGuard` turns gf off after two losses.

### 1.2 What Pixi draws (observed)

The stage, bottom to top (main.ts:429-482): the background container,
then the world `root` (which carries the pluck ripple's filter,
pluck_ripple.ts:351), then confetti, then the loss effects. Inside the
world, gf's `RenderContainer` sits at child 2, above the hidden ribbon
layers.

Shown under the gf look, all with GLSL only (no `gpuProgram` anywhere in
`src/`):

- the background: five effects and a blit into a low-res RenderTexture,
  plus the fog backdrop (background_shaders.ts; uses `fwidth`, `discard`);
- the fog sprite, with Pixi's DisplacementFilter;
- the markers (marker_mesh.ts: a custom Mesh shader, about 60 lines,
  `dFdx`, `discard`);
- the pluck overlay (pluck-blur, pluck-still, pluck-still-explore; it
  reads the gap_mask and fabric_sdf float tables through the
  `knot-gap-rows` uploader);
- the pluck ripple (a Filter with `glProgram` only);
- appear_fx particles and confetti (ParticleContainer, Pixi's own shader);
- Graphics layers: loss_fx, reveal_fx, the fabric overlays.

Hidden under gf: arm strips, junction fans, the ribbon base meshes. Dead
in the app (probe-only): the field/ and label/ raw-GL families.

### 1.3 Can Pixi v8's WebGPU renderer carry it? (observed in pixi.js 8.19.0 source; behaviour inferred)

- Pixi accepts an app's own device: `options.gpu = { adapter, device }`.
  It asks for no optional features or limits itself.
- `ExternalSource` wraps an app `GPUTexture` as a Pixi texture, and a
  Container's `render()` override (CustomRenderPipe) can reach
  `renderer.encoder.renderPassEncoder`. So gf's output can enter Pixi's
  frame either as a texture or as draws inside Pixi's render pass.
- `GpuProgram.from` takes WGSL only. A Mesh with no `gpuProgram` warns and
  draws nothing; a Filter with none is silently disabled. Every custom
  program in 1.2 would need WGSL.
- The automatic bind-group layout assumes filterable float textures, so
  any uint or unfilterable-float texture needs a hand-written
  `gpuLayout`.
- `BufferImageSource` re-uploads the whole texture on update: no row
  ranges. gf's uploads would stay gf's own (`queue.writeTexture`).
- Pixi creates pipelines with the synchronous `createRenderPipeline`,
  has no pre-warm hook, and hard-codes the colour target as `bgra8unorm`.
  Its stencil is depth24plus-stencil8; MSAA is 4x.
- Pixi probes WebGL before WebGPU by default, and a device request that
  fails after its probe rejects with no fallback.

Three shapes are possible:

- **(a) One device, Pixi on WebGPU.** gf and Pixi share a device; gf
  encodes its passes and composites inside Pixi's frame through a custom
  render (today's `RenderContainer`, ported). Layering and the ripple
  work as today. Cost: WGSL for every custom program in 1.2, custom
  layouts, Pixi's synchronous pipelines on the cold path, and trusting
  Pixi's WebGPU renderer (less used than its WebGL one) for Graphics,
  text and particles.
- **(b) gf owns its own device and the bottom canvas; Pixi stays WebGL on
  a transparent canvas above it.** gf's canvas draws the backdrop and the
  knot; Pixi's canvas draws everything that is above the knot today. This
  is s2's shape. Two things must move into gf's canvas: the background
  (it is the only Pixi layer below the knot) and the ripple's
  displacement of the knot (the ripple filter on `root` can no longer
  reach gf's pixels; Pixi keeps applying it to the rest of the world,
  and gf's composite applies the same displacement from the same
  uniforms). The browser composites the two canvases.
- **(c) gf's passes inside Pixi's WebGL renderer.** Not possible: a
  WebGL2 context cannot run WebGPU pipelines.

**Recommendation.** Build (b). It needs the fewest ports (the background
and the ripple displacement, against roughly a dozen programs and Pixi's
WebGPU renderer for (a)), it leaves the WebGL path the app ships today
exactly as it is, and it is the shape s2 is already building. The
fallback is then simple: no WebGPU means today's app, whole.
Revisit (a) only if a check calls for it: the second canvas costs
measurable frame time on the phone, or the WebGL context's own start
(Pixi's small programs through FXC) shows up in the cold timeline after
gf has left it. Stages s8 (the cold timeline), s9 (the phone) and s10
(the drag) below measure both.

Facts for (b) to respect (observed in the WebGPU spec defaults; whether
gf exceeds them is to check in s6):
`maxSampledTexturesPerShaderStage` is 16 (gf binds at least 12 units);
`maxColorAttachmentBytesPerSample` is 32 (an RGBA32UI target uses 16);
`maxUniformBufferBindingSize` is 65536, the same as ANGLE D3D's
`MAX_UNIFORM_BLOCK_SIZE`, so `uboLen` gives the same block.

## 2. Shader source strategy

**Pick: one source, translated mechanically.** gf's TS-built GLSL stays
the only source anyone edits. WGSL is generated from it:
GLSL ES 300, then regex rewrites to GLSL 450, then naga (naga-wasm
^31.1.0) to WGSL plus a binding manifest. This is the S33 route
(`.claude/probes/K1456/s33/port33.mjs` on branch k1456-s33), observed to
take about 0.1 s per program in Node and to produce pictures whose
integer lane matches WebGL exactly.

Why not the alternatives:

- **Hand-written WGSL.** 26 programs, each tens of thousands of
  characters, each composed from shared GLSL fragments in many forms, and
  the look still changes weekly. Two hand-kept copies drift, and the CPU
  mirrors (paint_math and the others) could guard only one of them.
- **A generator that emits both languages.** It means rewriting gf's
  GLSL builders to emit an intermediate form: weeks of work before the
  first WebGPU picture, and a risk to the WebGL path's 0 px pins.
  Revisit it only if section 5 finds costs that no source rule or WGSL
  post-pass can fix.

**Build time first, run time as the fallback.**

- The GLSL text is the key. The app keeps building GLSL exactly as today
  (same builders, same flags, `uboLen` fed from the WebGPU limit, which
  gives the same value as ANGLE D3D). It hashes the text and looks up the
  WGSL in a table built ahead of time.
- The table is built by a Vite plugin (Node: the translator module plus
  naga-wasm) for every source the default configurations produce: all
  26 sources in their tier, pack, reveal, look, explore and quick forms.
  Each entry is a hashed static asset fetched on demand, so the first set
  costs three small fetches on the cold path.
- A miss (a debug link flag, a rare variant) translates at run time in a
  worker that lazy-loads naga-wasm. Its wasm is 2.07 MB (observed), too
  big for the cold path, so a miss in the first set falls back to WebGL
  for that load instead.
- The translator module (pure TS: the 450 rewrites, std140 layout of the
  loose uniforms, texture binding map, `texelFetch` to `textureLoad`, the
  `gl_FragCoord` Y flip) lives in `src/render/gpu_field/wgsl/` so the
  plugin, the worker and the tests share it.

**WGSL-friendly source rules and a post-pass.** Section 5 lists the forms
that cost DXC time or frame time. Fixes go in one of two places: a rule
for the GLSL builders that leaves the WebGL output unchanged (or changes
it under the usual 0 px pins), or a rewrite of naga's WGSL, pinned by a
test per rewrite.

**What guards what.**

- The CPU mirrors keep guarding the GLSL builders' meaning, as today.
  Both backends derive from that text, so one set of mirrors covers both.
- A Vitest suite enumerates every source the default configurations build,
  translates each, validates it with naga, and fails when a source has no
  table entry (the same pattern as the program registry's pin). It runs
  in `npm test`, so CI blocks a build whose WGSL would not compile.
- naga validation is not Tint's. A browser check in the sameness kit
  (section 4) creates every table entry's module and pipeline on a real
  device and reads `getCompilationInfo`.
- The sameness kit compares the two backends' targets: integer lanes
  exact, float lanes within the tolerance of section 4.

## 3. The seam

### 3.1 A sibling pass, not a GL abstraction

gf_pass.ts is about 1,600 lines of raw GL interleaved with planning
(routing, tiers, `cornerPlan`, table versions). Putting an abstraction
under it would touch every line the WebGL path's 0 px pins guard.
Instead:

- WebGPU gets a sibling, `GfPassGpu` (new files under
  `src/render/gpu_field/wgpu/`), with the public surface gf_app calls on
  `GfPass` and `GfComposite`: set tables, set uniforms, draw the routed
  passes, composite, report stats.
- Planning code that both need moves out of gf_pass.ts into pure modules
  as it is needed, without change, so both siblings call the same code.
  Each such move is its own commit, checked by `npm test` and the golden
  pins.
- gf_app picks the sibling once, at attach, from the backend chosen at
  start (3.2). Without the key it never constructs a WebGPU object.

### 3.2 Choosing the backend at start

The choice is made before `app.init` and before `gfPrestart`, because
under WebGPU nothing of gf may compile through FXC: no compile worker, no
prestart, no gf programs in shader_warmup.

1. **Link key** `gfb`: `gl` forces WebGL; `wgpu` asks for WebGPU (and
   still falls back when it cannot run, logging why); absent means the
   build's default (WebGL until stage s11 switches it).
2. **Adapter checks.** `navigator.gpu` exists;
   `requestAdapter({ powerPreference: "high-performance" })` returns an
   adapter that is not a fallback adapter; the limits in 1.3 hold.
3. **FXC.** Dawn compiles with FXC when the D3D12 adapter lacks shader
   model 6.0 or DXC is disabled; under FXC, A alone took 36.8 s (S33,
   observed). JavaScript cannot ask which compiler Dawn uses. Inferred
   test: on Windows, Dawn exposes `shader-f16` and `subgroups` on D3D12
   only when it compiles with DXC, so an adapter with neither is treated
   as FXC and falls back. Stage s8 confirms this by launching Chrome with
   DXC disabled (the S33 FXC switch) and reading `adapter.features`.
4. **Remembered outcome.** A load that had to fall back, lost its device
   or took longer than the WebGL path's cold time writes a small
   localStorage record (build, adapter description, reason). The next
   load reads it and goes straight to WebGL. A `gfb` key overrides it.

### 3.3 Compiling without a second long wait

- Under WebGPU, `createRenderPipelineAsync` for the first set is called
  as soon as the device exists (0.20-0.28 s after the request, S33
  observed), in parallel with the page's start, as early as K1803's
  prestart is today. Dawn compiles off the main thread; its blob cache
  persists across launches (warm 44 ms, relaunch 1.2 s, S33 observed),
  so no compile worker is needed.
- Validation errors come early: `createShaderModule` plus
  `getCompilationInfo` took 191 ms for the set (S33, observed). The app
  checks it before waiting on the pipelines; an error falls back to
  WebGL at once, having lost about 0.4 s.
- A pipeline rejected after DXC (seconds in) also falls back, and that
  load pays the full WebGL cold wait. It must be rare: the CI translation
  test and the kit's browser check catch translator faults before a
  build ships, so what remains is a device fault, which the remembered
  outcome then avoids on the next load.
- No race. Running the WebGL compile worker alongside Dawn would put FXC
  and DXC on the same CPU cores and slow both, and a worker that is no
  longer needed cannot be stopped mid-link (K1738). WebGL starts only
  when WebGPU has failed.
- No timeout fallback. A slow WebGPU compile that is abandoned for WebGL
  costs its time plus 11 s. A slow load is recorded (3.2 step 4) and the
  next load decides.
- Pipeline state is part of the pipeline in WebGPU: each tier's stencil
  compare and pass op is baked in. Each first-set program must be created
  in the exact state it is drawn with, or a second pipeline creation (and
  possibly a second driver compile) lands on the first frame. Stage s2
  or s6 measures whether two pipelines from one module repeat the
  driver's 1.1 s (inferred: Dawn caches the DXIL per module, but the
  driver's pipeline creation is per pipeline).

### 3.4 Uploads, uniforms, frames and loss

- **Tables.** The CPU tables stay exactly as built (the gf build
  worker's `T` and `K` buffers, the look tables and their version
  counters). Where gf_pass calls `texImage2D` the WebGPU sibling creates a
  `GPUTexture`; where it calls `texSubImage2D` on a row range it calls
  `queue.writeTexture` on the same range. The Pixi uploaders
  (`knot-float-rows`, `knot-gap-rows`) stay as they are: their readers,
  the pluck overlay and the fabric SDF, stay in Pixi's canvas.
- **Program forms.** Today the halves and the UBO form are chosen by
  the GPU name matching `/Direct3D/`. Under WebGPU the backend chooses
  them, not the name. Whether DXC prefers the halves (three programs
  compiled in parallel) or one whole program is measured in s4.
- **Scissored clears.** WebGPU's `loadOp: "clear"` clears the whole
  attachment and ignores the scissor. A region redraw therefore clears
  its rectangle with a small clear draw (or redraws whole while that is
  missing).
- **Stencil.** `depth24plus-stencil8`, with `stencilStoreOp: "discard"`
  in place of `invalidateFramebuffer`.
- **Uniforms.** The translator's manifest gives each loose uniform an
  offset in one std140 uniform buffer per program; gf's existing
  `gl.uniform*` calls map to writes into that buffer through the
  manifest. The packed block (GfU) keeps the bytes gf_ubo already packs.
- **Frames.** gf draws on main's ticker in the same task as Pixi's
  render, so both canvases present on the same compositor frame
  (inferred; s2's drag check confirms there is no one-frame skew).
  `fenceSync` becomes `queue.onSubmittedWorkDone()`; GPU timing uses the
  `timestamp-query` feature where the adapter has it.
- **Probes.** `readPixels` becomes `copyTextureToBuffer` and `mapAsync`.
- **Loss.** `device.lost` feeds the same path as `webglcontextlost`: the
  cover, the one early reload, `GfLossGuard`. After a WebGPU loss the
  session falls back to WebGL (and records it, 3.2 step 4) rather than
  retrying WebGPU.

## 4. Sameness

### 4.1 What is known (observed, S33, A full screen on A_4's dump, AMD RX 6800 XT)

- The integer lane (w: hk, lkJb, ha, hi) is identical at every pixel.
- Floats differ at 310,012 of 1,339,500 pixels (23%): x (ink) at 87,407,
  y (cov) at 23,320, z (the look lanes) at 286,032.
- Largest differences: ink 0.00457, cov 0.000163, z 0.0362. Only one
  pixel has ink or cov off by more than 1/510, half of one 8-bit level.
- Small in value, not in ulp: of the 87,407 ink differences, 14,102 are
  within 16 ulp, 23,297 within 256, 42,066 within 4,096 and 7,942 beyond.
  The worst single value is in z: -0.273 against -0.309 at (838, 226).
- The differences are the same under DXC, under FXC and with robustness
  off.

### 4.2 Where the differences come from (inferred)

- Because they do not change with the compiler (DXC or FXC) or with
  robustness, they come from the text the compilers get. Tint's HLSL
  and ANGLE's HLSL order the same arithmetic differently: naga writes
  every GLSL expression as separate `let`s and `var`s (5,815 `let`, 1,663
  `var` in A's WGSL), Tint emits builtins its own way, and each
  compiler then reassociates and contracts what it is allowed to.
- Dawn compiles with IEEE strictness (`/Gis`). Offline, it barely changes
  A's DXIL (5,532 instructions with it, 5,528 without; DXC 1.6, observed
  in this stage, `.claude/probes/K1805/s1/`), so it is not the main
  source.
- The z lane carries continuous look coordinates; a few hundredths there
  only matter where B compares them against a boundary. Whether any
  final pixel changes is what the kit must show.

### 4.3 Can they be zero? (inferred)

No, not by construction. Neither API gives a page control over
contraction or reassociation, the precision of transcendental builtins
is implementation-defined on both, and nothing promises the same WebGL
code the same floats on the desktop's AMD and the phone's PowerVR
either. What can be exact, and already is for A, is every integer
decision: which thread owns a pixel, which junction, which half.

### 4.4 The bar

1. **Integer lanes of every packed target exact**, at every pixel, on
   every kit scene. A mismatch is a bug, never a tolerance.
2. **The final canvas (RGBA8):** no channel off by more than 2 levels at
   99.99% or more of the maze's pixels; every pixel beyond that is
   listed with its scene, position and lanes, and is isolated (no two
   adjacent).
3. **Not worse than WebGL against the reference.** Where the backends
   disagree by more than 2 levels, the CPU evaluator (GfEval in eval.ts,
   paint_math for the colour) computes the pixel in float64; WebGPU must
   be no further from it than WebGL is, plus one level.
4. **Seen by eye.** The kit's crops of every listed pixel's
   neighbourhood are viewed before a stage claims the bar; Levi sees the
   crops at the default switch (s11).

The float lanes themselves carry no bar: they are intermediate values,
and the bar is on what reaches the screen.

### 4.5 The kit (stage s5)

- **Scenes:** A_4, D_1, L and the daily at a fixed day number. Each at
  rest after the settle, and each in one drag pose: a scripted drag
  through the probe hooks for a fixed number of frames, then the sim
  frozen. The physics is bit-identical between runs (the golden pins),
  so both backends see the same pose. Later stages add a frozen
  mid-reveal frame and an explore frame.
- **Captures,** per scene and backend: each packed target raw (WebGL
  `readPixels` with `RGBA_INTEGER`; WebGPU `copyTextureToBuffer`), and
  the final canvas.
- **Reports:** integer lanes exact or the list of mismatches; per float
  lane the max difference and an ulp histogram; final canvas max level
  difference, the count beyond 2 levels and their positions; diff images
  and crops.
- **Pipelines:** creates every table entry's module and pipeline on the
  device and records `getCompilationInfo`, so a Tint rejection shows up
  before a player sees it.
- One command, results under `.claude/probes/K1805/kit/<run>/`, nothing
  written into `src/`.

## 5. Frame cost

### 5.1 What is known

Observed in S33 (S33 page, A full screen on A_4's dump, AMD RX 6800 XT,
timestamp queries):

| Route | A full screen, ms |
|---|---|
| WebGL (ANGLE, D3D11, FXC) | 3.06 |
| WebGPU (Dawn, D3D12, DXC) | 5.04 |
| WebGPU, FXC forced | 5.44 |
| WebGPU, robustness off | 4.87 |

- In the app at rest, the routed GL draw takes 0.296 ms.
- The drag frame is about 11 ms of GPU time (S32).

Observed offline in this stage (DXC 1.6 from the Windows SDK, `-Fc`
disassembly, the files in `.claude/probes/K1805/s1/`):

| Source | DXIL instructions | Texture loads | Allocas | Phis |
|---|---|---|---|---|
| Tint's HLSL, `/Gis` | 5,532 | 66 | 1 | 547 |
| Tint's HLSL, no `/Gis` | 5,528 | 66 | 1 | 549 |
| ANGLE's HLSL | 5,860 | 66 | 1 | 823 |

The text sizes differ much more than the compiled code:

- A's WGSL is 431,648 characters (from 118,356 of GLSL 450).
- Tint's HLSL is 222,503, against ANGLE's 84,025.
- DXC's DXIL is 45.6 kB from Tint's HLSL and 48.8 kB from ANGLE's.

### 5.2 Why A draws 1.65x slower (inferred)

S33 concluded that "the cost is in the translated code". The offline
counts above weaken that conclusion. Once DXC has optimised the two HLSL
texts, they become programs of the same size, with the same texture
loads and the same single scratch array. Forcing FXC under WebGPU is just
as slow, and robustness accounts for only 3%. Three explanations remain:

1. **The D3D12 driver path.** WebGL draws through D3D11 and WebGPU
   through D3D12, and on AMD each API has its own driver and its own
   backend compiler. If the D3D12 compiler allocates more registers for
   this shader, fewer waves run at once and the pass slows down, whatever
   the HLSL.
2. **Control flow.** Tint's program has fewer phis (547 against 823) and
   fewer branches (642 against 717), so its loops and branches are
   structured differently. The driver may unroll, flatten or schedule
   that structure worse.
3. **The measurement.** The two numbers come from different timers (a
   D3D11 timestamp query through ANGLE, and a WebGPU timestamp query on
   D3D12).

Stage s4 separates them in this order:

- **Timer check.** Time the same pair by wall clock over n back-to-back
  draws. This rules out 3.
- **Same API, same compiler.** Run WebGPU on Dawn's D3D11 backend
  (Chrome's `--use-webgpu-adapter=d3d11`, which compiles with FXC). That
  gives the same API and compiler as WebGL, and only the HLSL text
  differs. If A then draws at about 3 ms, the cost is the D3D12 path
  (1); if it is still about 5 ms, it is the text (2).
- **Registers and ISA.** Compile both programs with AMD's Radeon GPU
  Analyzer for RDNA2, ANGLE's DXBC on DX11 and Tint's DXIL on DX12, and
  compare VGPR counts, occupancy and ISA length.

This stage's attempt at the D3D11 check did not get an answer.
Observed, on 2026-12-11 at 23:40, under the perf lock, with the S33
page's `cmp` mode (`kit/out/` under `.claude/probes/K1805/s1/`):

- **D3D12:** two launches reproduced S33's number. A full screen took a
  median of 5.05 ms over 2 × 39 draws, all between 5.01 and 5.10 ms.
  The first draw of each launch took 15.4 ms, and was left out.
- **D3D11:** with `--use-webgpu-adapter=d3d11` alone, Chrome 158 gave the
  page no adapter, and `chrome://gpu`'s Dawn Info listed only the D3D12
  adapter.
- **Retry:** a run with `--enable-unsafe-webgpu` added gave up after
  25 minutes waiting for the lock, which other agents held.

That retry is s4's first step.

### 5.3 What would close it

- **If it is the text:** change the GLSL source where the driver suffers,
  never by hand-editing WGSL:
  - loop shapes that unroll (a constant bound, the condition alone, as
    the ANGLE lore already asks);
  - fewer live values across loops;
  - the halves split differently.
  Failing that, a WGSL post-pass for a named form. Each change is pinned
  by a test and checked with the kit.
- **If it is the D3D12 path:** fewer registers is the only lever a page
  has. The Pixel lore says the same thing ("the register footprint sets
  occupancy"), so the same work helps both. The halves are already a
  register split; a fourth part, or moving per-pixel searches to tables
  (the K1815 spike, running now), both reduce it.
- **Either way:** the K1815 spike's smaller shaders help both backends,
  so its result feeds s4.

### 5.4 The risk to drag fps (inferred)

- **At rest:** no risk. The routed draw is 0.3 ms, about 0.5 ms at 1.65x.
- **In a drag:** gf redraws far more each frame. If every gf pass slowed
  by the same 1.65x, S32's 11 ms of GPU per drag frame would become about
  18 ms, past the 16.7 ms of a 60 Hz frame.
- **What is unknown:** how much of the 11 ms is gf and how much is Pixi,
  and Pixi's share stays on WebGL.

Stage s10 measures the drag on both backends before the switch (s11). A
WebGPU drag slower than WebGL's blocks the switch.

## 6. The phone

### 6.1 What is known

Observed this stage, read-only over adb (`getprop` and `dumpsys`; no
input, no wake):

- Pixel 11 (`cubs`), Tensor G6, a PowerVR GPU (`ro.hardware.egl` and
  `ro.hardware.vulkan` are `powervr`).
- Android 17 (SDK 37, build CD1A.261005.003), Chrome 159.0.8154.58.

From the lore (`.claude/rules/render-gpu-field.md`, `probes-phone.md`):

- WebGL there is ANGLE on Vulkan.
- There is no GPU timer, and no `KHR_parallel_shader_compile` on ANGLE
  Vulkan (K319).
- The register footprint sets occupancy.
- `mediump` changes nothing.
- The GPU clock follows the governor (460 MHz for a short pass, 825-1100
  at the app's pacing).
- Desktop gains do not predict the Pixel.

Not known: whether Chrome gives this phone a WebGPU adapter at all.
Chrome first shipped WebGPU on Android for Qualcomm and ARM GPUs, and
which PowerVR devices it allows is a blocklist question that only
`navigator.gpu.requestAdapter()` on the phone answers. Also not known:
how long the first set takes to compile there under either API, and A's
draw cost under WebGPU.

### 6.2 What the port changes on the phone (inferred)

The desktop's problem is FXC. The phone has none: ANGLE turns GLSL into
SPIR-V for the Vulkan driver, and Dawn does the same through Tint. The
compile-time gain that justifies the port on Windows may therefore be
small or absent on the phone, while a translation cost like A's 1.65x
could make its frames slower. The phone gets WebGPU only if it measures
better.

### 6.3 What to measure, and how

Stage s9, only with Levi's go, because it needs the phone unlocked on
its charger with Chrome usable:

- **Route.** Tunnel with `scripts/phone.ps1` over Tailscale (adb at
  `100.88.68.65:5555`), and wait on `scripts/phone_pass/phone_ready.mjs`
  until the screen is on, the phone is unlocked, the launcher is in front
  and it has been quiet for 120 s. Then drive one new Chrome tab over
  CDP, and close it afterwards. Never wake the phone, unlock it or send it
  input.
- **Adapter.** Record `navigator.gpu`, the `requestAdapter()` result, the
  adapter's info, its features (`timestamp-query`, `shader-f16`) and its
  limits (sampled textures per stage, colour attachment bytes per sample,
  uniform buffer binding size).
- **Compile.** Use the S33 page (the kit under
  `.claude/probes/K1805/s1/kit/` holds a copy) with a new salt per load,
  so the caches miss: the first set's pipelines cold (n>=5), and then
  warm. Do the same for the WebGL set on the same page, for the
  comparison.
- **Draw.** A full screen and A at the app's size, with the same method
  on both APIs. There is no GPU timer, so time n back-to-back draws by
  wall clock, ending each API's batch with its own sync
  (`onSubmittedWorkDone` for WebGPU, a 1-pixel `readPixels` for WebGL),
  and record the GPU clock beside every number (the lore's
  `k1362s3_gpuclk.mjs`).

### 6.4 The plan for each outcome

- **No adapter, or an adapter that fails the checks in 3.2:** the phone
  keeps WebGL. Nothing else changes: the backend is chosen per device at
  start.
- **WebGPU present but slower** (compile or draw): the phone keeps
  WebGL. The start choice adds a platform rule (Android prefers WebGL
  unless the link says `gfb=wgpu`), pinned by a test.
- **WebGPU faster on both:** the phone joins the default switch, with its
  own sameness run (the kit's capture over CDP) and a drag check.

## 7. Stages

Each stage is one agent, at most 2 h, with a test that makes it
land-ready. Stages behind the `gfb` key land when, without the key,
nothing changes (0 px, load not slower, `npm test` and `npm run build`
green). **Parallel** marks stages that can run at the same time because
they write different files.

### Wave A: now (four at once)

- **s2 (running). The first picture behind `gfb=wgpu`.** Brief:
  `docs/design/K1805_s2_brief.md`. Owns the new WebGPU pass files,
  the float-rows uploader, the start hook in main.ts and gf_app's attach
  switch. Every later code stage builds on its seam, so it merges first.

- **s3 (parallel). The translator and the build-time table.** Files: new
  `src/render/gpu_field/wgsl/` (translator module), a Vite plugin under
  `scripts/` or `notices/`-style build code, `test/render/gpu_field/wgsl*`.
  Scope: harden port33's rewrites into a pure TS translator (GLSL ES 300
  to GLSL 450 to naga WGSL, plus a manifest of uniform offsets, texture
  bindings and sample types; `GF_VS` and the composite's `packComp` too);
  enumerate every source the default configurations build with the fake
  GL that `gf_home_glsl.test.ts` already uses to record `shaderSource`
  (all forms, the halves and UBO forms on, the default tiers, `uboLen`
  from 65536); build a table keyed by the GLSL text's hash into hashed
  assets; add the Vitest suite of section 2 (translates, validates,
  covers). If s2 lands its own translation first, s3 replaces it with the
  module rather than keeping two. Land-ready: `npm test` and the build
  green, the table in `dist`, nothing at run time reads it yet without
  the key.

- **s4 (parallel, perf lock). Why translated A draws 1.65x slower.**
  Files: `.claude/probes/K1805/s4/` only, until a fix is found. Scope:
  split the cause in section 5.2's order (the same wall-clock timer on
  both APIs; Dawn's D3D11 backend; Radeon GPU Analyzer's register counts
  and occupancy for ANGLE's DXBC and Tint's DXIL), then try the matching
  fix from section 5.3 as a GLSL rule or a WGSL rewrite, and measure A
  full screen n>=5 with the S33 page (copy in
  `.claude/probes/K1805/s1/kit/`) after each. Stop when A is within 1.15x
  of WebGL or each remaining cost is named with its size. Land-ready: a
  report in the brief's handoff and the rewrites as a list s3 or s6
  applies with a pin each. Uses the GPU, so it takes the perf lock.

- **s5 (parallel). The sameness kit.** Files: `scripts/gf_same/` (new) and
  a probe hook if one is missing. Scope: freeze A_4, D_1, L and the daily
  (a fixed day number) at rest and in one frozen drag pose; capture gf's
  packed target raw (uint lanes) and the final canvas on both backends
  (`readPixels` on WebGL, `copyTextureToBuffer` on WebGPU); compare
  integer lanes exactly, float lanes as max absolute difference and a
  histogram, the final RGBA8 against section 4.4's bar (max level
  difference, the pixels off by more than 2 levels with their positions,
  and the float64 reference for those); write a summary and diff crops; and
  create every table entry's pipeline on the real device, reading
  `getCompilationInfo`. Until s2 lands it runs against s2's branch.
  Land-ready: it runs from one command and reports on s2's first set.

### Wave B: after s2 merges (three at once)

- **s6 (parallel). The rest of gf under WebGPU, rest frame.** Files: the
  WebGPU pass files from s2. Scope: every tier with its stencil state,
  the look tables on units 6 to 13, the composite with the look, the
  packed forms; lazy pipelines for the forms not in the first set. Then,
  as s6b if the 2 h cap is reached: reveal, explore and quick forms.
  Land-ready: the kit (s5) shows integer lanes exact and floats within
  tolerance on all four mazes at rest, behind the key.

- **s7 (parallel). The backdrop and the ripple in gf's canvas.** Files:
  background*.ts (a WGSL form through the s3 translator), a new gf
  backdrop file, pluck_ripple.ts (exports its uniforms). Scope: gf's
  canvas draws the five background effects, the blit and the fog
  backdrop under the knot; gf's composite applies the ripple's
  displacement to the knot from the same uniforms Pixi's filter uses;
  Pixi's background container is not drawn under the key. Land-ready:
  the kit's final-canvas comparison within tolerance on the four mazes,
  and a ripple frame compared by eye in crops.

- **s8 (parallel). Start, fallback, loss.** Files: main.ts's start block,
  context_loss.ts, gf_status.ts, a new `gf_backend.ts`. Scope: section
  3.2 and 3.3: the adapter checks, the FXC test (confirmed by launching
  with DXC disabled), the remembered outcome, `device.lost` into the loss
  path, and no gf compile on the WebGL side under WebGPU (worker,
  prestart, warm-up). Measure the cold timeline under the key and note
  any WebGL-side compile still on it. Land-ready: Vitest cases for each
  check and each fallback reason; a forced-failure link per path, each
  showing the WebGL picture.

- **s9 (needs Levi's go, small). The phone's first measurement.** See
  section 6. Not an agent-heavy stage; it can run beside any of the
  above, but not beside a perf-lock stage.

### Wave C: the switch

- **s10 (perf lock). Drag frame cost across all passes.** Files: probes,
  then whatever s4's fixes touch. Scope: the standard drag on A_4 and the
  daily, both backends, frame time median and p95 and fps; port K1808's
  drag-time yields to `onSubmittedWorkDone`. Land-ready: WebGPU's drag
  not slower than WebGL's, or the gap named and Levi asked.

- **s11. WebGPU becomes the default where it is eligible.** Measured
  before the switch, on the desktop: cold load n>=5 in a fresh profile,
  on A_4 and the daily, at or under 6 s, interleaved with WebGL on the
  same build; the kit within the agreed tolerance on all four mazes, at
  rest and in the drag pose; drag fps not worse than WebGL; every
  fallback path showing the WebGL picture. The phone keeps WebGL unless
  s9 says otherwise. Levi gives the go on these numbers.

- **s12 (only if a check calls for it).** Shape (a) of section 1.3: Pixi
  on WebGPU sharing gf's device.

### The first stage

s2 is already briefed and running. The next three to brief now are s3,
s4 and s5; their paragraphs above are their scopes, and each brief adds
the usual stop rule and its worktree.

## 8. Risks, and what would stop the port

### 8.1 Risks

Each risk names its owner stage.

1. **Frame cost (s4, s10).** A draws 1.65x slower. If the cause is the
   D3D12 driver and fewer registers do not fix it, the drag may drop
   below 60 fps where WebGL holds it.
2. **The cold load is more than gf's compile (s2, s8).** S33 timed only
   the compiles. Several costs stay on the cold path: Pixi's WebGL
   context and its small programs (still compiled with FXC), the scene
   build, the device request (0.2-0.3 s) and three WGSL fetches. If they
   add up to more than about 2 s, the 4.0 s compile does not reach 6 s,
   and the next lever is shape (a) (s12) or a deferral of Pixi's
   programs.
3. **Wrong FXC detection (s8).** The test in 3.2 is inferred. A false
   "DXC" on an old GPU means a 36.8 s load. Defences: s8 confirms the
   feature test, and the remembered outcome sends the next load to WebGL.
4. **Players without WebGPU.** About 12-17% of browsers, by the public
   surveys (web3dsurvey, caniuse; not knotmaze data). They keep today's
   cold load. The port does not help them; the K1815 route (smaller
   shaders) does.
5. **Translator upkeep (s3).** The look changes weekly, in GLSL. The
   regex step before naga is the brittle part. When a change breaks the
   translation, CI fails, and the change has to fix the translator before
   it ships. That is the price of one source; a run-time fallback that
   hides the failure would be worse.
6. **Two canvases (s7, s10).** Possible costs:
   - an extra compositor layer, which matters on the phone;
   - a one-frame skew between the knot and the markers in a drag;
   - two context losses to handle;
   - the ripple's displacement implemented twice: Pixi's filter, and gf's
     composite.
7. **Pixi's WebGPU renderer, if shape (a) is ever needed (s12):**
   - pipelines compiled synchronously, with no pre-warm;
   - `bgra8unorm` hard-coded;
   - automatic layouts that cannot read gf's uint textures;
   - no fallback after its probe.
8. **The phone (s9).** Unmeasured, and possibly without an adapter. The
   per-device choice contains this risk.
9. **The sameness bar (s5, s6).** The z lane's 0.036 may flip pixels at
   look boundaries. Until the kit has measured the final canvas, this is
   open.
10. **Things that behave differently in a GPU process under Dawn.** The
    cold-load GPU hang (K1468) and the never-terminate rule (K1738) are
    ANGLE lore. Dawn's own failure modes on this machine are unknown;
    S33 saw none in its runs.

### 8.2 What would stop the port

- **The cold load does not drop.** Measured end to end under the key
  (s2, then s8), cold n>=5 on A_4 and the daily is not clearly below
  WebGL's, and the timeline names a cause outside gf that the port
  cannot move.
- **The frame cost cannot be closed.** s4 and s10 leave the drag slower
  under WebGPU, and no change to the source or the registers closes the
  gap. The fallback is a hybrid: WebGPU draws the first frames while the
  WebGL compile runs in the background, and the app then switches to
  WebGL. That keeps the cold-load gain and today's drag. It costs two
  backends for the whole session, and FXC's compile would run alongside
  WebGPU's frames.
- **The picture fails the bar.** An integer lane mismatch that cannot be
  traced, or final pixels Levi rejects in the crops.
- **WebGPU is unstable in use.** Device losses or hangs at a rate WebGL
  does not show, in the kit runs or in the first week behind the
  default.
