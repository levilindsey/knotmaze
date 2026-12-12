# K1456 S33: spike - does WebGPU compile the first set fast enough for 6 s?

Levi, 2026-12-11: "Can we not get more improvement? 6 would really be
better than 12..." (K1795). A measurement stage: nothing lands in `src/`.

## Where S32 stopped (`docs/design/K1456_s32_brief.md` on branch `k1456-s32`, Handoff)

About 11 of the 12 cold seconds are FXC compiling the three first-set
programs (alone: A 8.6, B 6.9, C 6.2 s); no exact route on WebGL gets
under about 9 s. Offline DXC compiled the same HLSL in 0.24-0.42 s per
program. Inferred, unchecked: Chrome reaches DXC only through WebGPU on
D3D12, so the route is porting gf's programs to WGSL.

## This stage

Branch `k1456-s33` off `k1456-s32`, worktree
`.claude/worktrees/k1456-s29` (kits `.claude/probes/K1456/s29..s32/`).
Everything goes under `.claude/probes/K1456/s33/`.

1. **Check the inference first** from primary sources (Chrome's flags
   and `chrome://gpu` on this machine, Dawn/Tint docs or source): which
   compiler does WebGPU use on this desktop (DXC or FXC), by default, in
   the installed stable Chrome? Is WebGPU on by default here and on
   Android Chrome? Say what share of players would fall back to WebGL
   (name the source for any number).
2. **Program A in WGSL, standalone.** Get A's real fragment source (the
   costliest: `layers`) into WGSL by the most mechanical means that
   works (hand port, or GLSL -> SPIR-V -> WGSL with glslang + naga/tint
   via npm or a downloaded binary; no installs outside the probe
   folder). Data textures become textures or storage buffers, whichever
   is the direct map. A probe page that feeds it the same data as a real
   A_4 scene (dump the uniforms and data textures from the app) and draws
   one full-screen pass.
3. **Measure, cold** (fresh profile, right after Chrome launch and in an
   open browser, n >= 5): time from `createShaderModule` to the first
   presented frame with `createRenderPipelineAsync`; the same warm. If A
   is under about 1.5 s, port B and C the same way (or as far as the cap
   allows) and time the three together.
4. **Is the picture the same?** Compare the WGSL pass's output with gf's
   own for program A's target on the same scene (px difference; exact
   equality is the bar, say where and by how much it differs if not).
5. **Frame cost:** GPU time of the WGSL pass against gf's A pass at rest
   on A_4.

Report whether 6 s is reachable by this route, what the port would be
(how many programs, what in the pipeline changes, what WebGL fallback
remains), and the risks seen. Do not start the port.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min.
- Never use Chrome's `--virtual-time-budget`. Never wake, unlock or send
  input to the phone. Delete only Chrome profiles your own kit created,
  by their exact names (and none of the older `k1456s3_hlsl_*` ones).
- Stop when the questions are answered or at 2 h wall clock (`Get-Date`
  now and at each milestone). Then commit, append a `## Handoff` here and
  report: step 1's facts with sources, the cold and warm compile table,
  the picture comparison, the frame cost, the verdict, a `Ledger items`
  list and the handle fields.
