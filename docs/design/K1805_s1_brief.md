# K1805 s1: the WebGPU port's plan (design doc, no `src/` change)

Levi, 2026-12-11: "Port the renderer to WebGPU ... Sgtm". Purpose: the
cold first picture (about 12.5 s on desktop, about 11 s of it FXC
compiling gf's three first-set programs; Levi: "6 would really be better
than 12"). WebGL stays as the fallback for browsers without WebGPU.

The spike (S33: Handoff in `docs/design/K1456_s33_brief.md` on branch
`k1456-s33`, tip 92e3e7d5e; kit `.claude/probes/K1456/s33/` there)
observed on this desktop, Chrome 158, DXC by default: program A 2.74 s,
the set of three 4.01 s cold, 1.2 s after a relaunch, 44 ms warm; pass A
draws in 5.04 ms against WebGL's 3.06; the integer channel identical,
floats slightly different at 23% of pixels; FXC-forced WebGPU 36.8 s.

## This stage: write `docs/design/K1805_webgpu_port.md`

Worktree `.claude/worktrees/k1805 -b k1805 origin/master`. Read, do not
build (small throwaway probes under `.claude/probes/K1805/` are fine
where a fact needs checking).

The doc answers, from the code and the spike's records (observed and
inferred kept apart):

1. **Inventory.** Every gf program and pass, its data textures,
   uniforms, render targets, blend state, readbacks, the WebGL features
   it uses, and everything outside gf that draws through Pixi (markers,
   particles, confetti, backgrounds, pluck overlay, fog): what each
   needs under WebGPU. Does Pixi v8's WebGPU renderer carry the non-gf
   layers as they are, and can gf's custom passes live inside it, or
   does gf own its own device and canvas?
2. **Shader source strategy.** One source for both backends or two:
   hand-written WGSL, a mechanical GLSL to WGSL translation at build
   time (what the spike used and how well it held), or a small shared
   generator (gf already builds GLSL from TypeScript: `paint_glsl.ts`,
   `gap_mask.ts`, `explore_glsl.ts`...). The CPU mirrors
   (`paint_math.ts`) and their tests must keep guarding both. Pick one
   and say why.
3. **The seam.** Where the backend switch sits (gf_app, gf_pass, the
   compile worker and its pipeline-creation equivalent
   `createRenderPipelineAsync`, float_rows uploads), how the choice is
   made at start (WebGPU available and DXC? adapter checks; the
   FXC-forced case must fall back to WebGL, it is three times slower),
   a link key to force either, and how a WebGPU failure mid-start falls
   back without a second long wait.
4. **Sameness.** The bar for the WebGPU picture against WebGL's (the
   spike's float differences: where they come from, whether they can be
   made zero, what tolerance is honest), and the test kit that checks it
   on A_4, D_1, L, the daily, at rest and in a drag.
5. **Frame cost.** Why pass A drew 1.65x slower in the spike and what
   would close it; the risk to drag fps.
6. **The phone.** What is known (Pixel 11, PowerVR, WebGPU needs Android
   16 / Chrome 139), what must be measured first and how (remote over
   Tailscale, never waking or touching the phone), and the plan if the
   phone's WebGPU is slower or absent.
7. **Stages.** An ordered list of bounded stages (each one agent, 2 h,
   with its own land-ready test), which of them land behind a link key
   while WebGL stays default, the point at which WebGPU becomes the
   default, and what is measured at that point (cold load n >= 5, 0 px
   or the agreed tolerance, drag fps). Name the first stage precisely
   enough to brief.
8. **Risks and what would stop the port.**

## Rules

- PowerShell only. Commit at milestones; never push; never edit
  LEDGER.md. Read code through the shell.
- Any timing under the perf lock (`scripts/perf_lock.ps1`). Never wake,
  unlock or send input to the phone. Delete only Chrome profiles your
  own kit created, by exact name.
- Stop when the doc is complete or at 2 h wall clock. Then commit and
  report: the doc's path, a half-page summary (strategy, seam, stages,
  the first stage), the open questions that are Levi's, a `Ledger items`
  list and the handle fields.
