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
