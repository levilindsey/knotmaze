# K1805 s6: the build-time table, lazy calls, and the layer order

Plan: `docs/design/K1805_webgpu_port.md` (section 7). s2 landed the first
picture under `gfb=wgpu` (cold first picture on A_4 6.35 s against 17.6 s
WebGL in the same hold; its Handoff and "Follow-up" are in
`docs/design/K1805_s2_brief.md`). s3 landed the build-time WGSL table
(`src/render/gpu_field/wgsl/`, `gfWgsl()`), unused so far. s4 (branch
`k1805-s4`, Handoff in `docs/design/K1805_s4_brief.md` there, kit
`.claude/probes/K1805/s4/`: `rw34.mjs`, `eager34.mjs`) found why pass A
draws 1.65x slower on WebGPU: naga's GLSL front end evaluates a call on
the right of `&&` / `||` on every pixel.

## This stage

Worktree `.claude/worktrees/k1805-s6 -b k1805-s6 origin/master`
(`npm ci`). In order, each committed before the next:

1. **Adopt the table** (s2's Follow-up lists the four steps):
   `GfWg.want` tries `gfWgsl(src)` first (the table imported dynamically,
   so the default page does not grow), the worker translation stays as
   the fallback on a miss and uses `wgsl/translate.ts`;
   `gf_wgpu_port.ts` goes. Log each miss. Say whether every program of
   A_4, D_1, L and the daily hits the table on this desktop, and what a
   miss costs.
2. **The lazy-call rewrite (`sc`)** as a GLSL pre-pass in
   `wgsl/translate.ts`, applied to the WebGPU route only (WebGL's
   shader text does not change). Unit test on the table build: 0 eager
   calls in every program's WGSL (s4's `eager34` count), 0 ifs the
   rewrite could not handle.
3. **Request the rest form's programs during the reveal**, as WebGL's
   `priority()` does, so no pipeline is first asked for when the reveal
   ends.
4. **The layer order**: gf's WebGPU canvas under a transparent Pixi
   canvas (the plan's layout), so the markers and Pixi's other layers
   draw over the threads as on WebGL.
5. Measure under the perf lock (fresh profile per load, interleaved,
   n >= 5): cold first picture on A_4 and the daily, the second visit
   (s2: 0.84 s slower than WebGL; the table should remove the
   translation), and no key against master (must not be later). Run
   `pwsh scripts/gf_same/gf_same.ps1` and report its counts before and
   after. Without the key: 0 px, `npm test` and `npm run build` green.

Land-ready when 1-4 hold, the no-key path is unchanged and the keyed
cold first picture is not later than s2's. Not in this stage: the
programs outside gf's passes (backdrop, ripple: s7), device loss and the
start gate (s8), the phone (s9), the default (s11).

Another agent works on the sameness kit in `.claude/worktrees/k1805-s5`
(`scripts/gf_same/`): do not edit those scripts; report what you need.

## Rules

- PowerShell only, absolute paths (in .NET file calls too); only your
  worktree. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min; wait
  for a held lock inside ONE blocking command and do unlocked work
  first. Run `npm test` outside a measurement hold.
- Never use Chrome's `--virtual-time-budget`. Never terminate the gf
  compile worker mid-link. Never show the old renderer. Never touch the
  phone. Delete only what your own kit created, by exact name.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: the
  tables, what is left, a `Ledger items` list and the handle fields.
