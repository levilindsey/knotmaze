# K1805 s11d: WebGPU's returning load, the pipeline second

State: s11c landed (its Handoff in `docs/design/K1805_s11c_brief.md`;
bench `.claude/probes/K1805/s11c/exp11c*`). Under `gfb=auto` a
returning load draws at 1.82 s against WebGL's 1.35 s. Observed: each
of the three pass pipelines takes 0.9 to 1.4 s to create on every
visit, 14 ms with the GPU sandbox off. Inferred: the AMD driver
compiles DXIL to machine code and the sandboxed GPU process cannot
write its cache.

Worktree `.claude/worktrees/k1805-s11d -b k1805-s11d origin/master`
(`npm ci` there).

1. **Where the second goes, per shader.** With `exp11c`, time each
   pass's pipeline alone and cut down: vertex against fragment, then
   the fragment shader's parts (bisect by stubbing functions, loops,
   table reads). Name the constructs that cost the time (long loops
   the driver unrolls, big switch chains, inlined helpers, array
   copies, texture reads in loops). Check what Chrome passes the
   driver (dump Dawn's HLSL/DXIL: `dump_shaders`), and whether Dawn
   toggles change it (`--enable-dawn-features`), as evidence only:
   players run default Chrome.
2. **A WGSL shape that compiles faster, same picture.** Apply what 1
   found to the WebGPU shader text only (WebGL's text must not change).
   Bar: gl against auto still within plan 4.4 on the s11a/s11b scene
   kit (rest, drag pose, fog, both ripples, pluck on A_4; rest on D_1,
   L, the daily), frame time under drag not worse (s10's probe).
3. **If 2 does not reach WebGL's time: a cheaper first frame.** Only
   if it gives the same picture: e.g. the passes a resting first frame
   really needs first and the rest behind it, or one pipeline in place
   of three. Say what a player would see; do not land anything that
   shows a different picture, report it instead.
4. **Checks**: returning and cold loads auto against gl, n 5
   alternated, before and after (target: returning not later than
   WebGL; cold not later than 5.3 s); no-key 0 px on A_4, D_1, L, the
   daily; fallback and loss probes; tsc, `npm test`, `npm run build`
   (never while holding the perf lock).
5. Report: the per-construct table, what changed, the load table, the
   scene table with the crops viewed, what is left; `Ledger items`;
   handle fields.

Rules: those of the s7 brief; perf-lock holds under 25 min; do not
touch the phone; do not change the default. Stop when done or at 2 h
wall clock (`Get-Date` now and at each milestone); then commit, append
a `## Handoff` here and report.
