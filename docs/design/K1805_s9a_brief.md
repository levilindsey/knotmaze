# K1805 s9a: the under-weave layer and the grain on gf's WebGPU canvas

State: s7 and s8 landed (`be1da72d9`). Read Handoff 2 of
`docs/design/K1805_s7_brief.md` (its steps for this layer) and the
ledger items K1838 and K1839 as quoted in your prompt.

Worktree `.claude/worktrees/k1805-s9a -b k1805-s9a origin/master`
(`npm ci` there).

1. **K1838.** Under `&gfb=wgpu`, draw `fabric.underContainer` (head
   glow, reveal halo) in gf's WebGPU canvas after the backdrop and
   before the knot, from the layer's visible sprites (position, size,
   alpha, tint, the same gradient), with the Pixi layer hidden while gf
   draws it. Without the key nothing changes (0 px on A_4, D_1, L, the
   daily).
2. **K1839, the paper grain specks** (about 530 px, up to 230 levels):
   compare one speck's terms in the GLSL and the translated WGSL, fix
   the translation (and its table test), not the look.
3. If time remains: the wave ripple's edge strokes (about 230 px).
4. **Checks**: s7's kit (`.claude/probes/K1805/s7/`: same7, diff7,
   hold7; the kit and the effect shots as separate perf-lock holds,
   each under 25 min): the sameness table against plan 4.4's bar on the
   four mazes, the fog link and a ripple frame, crops viewed; the no-key
   0 px check; cold first picture under the key against 5.57 / 5.63 s
   and without it against master (n 5, alternated); tsc, `npm test`,
   `npm run build`.
5. Report: the table before and after, paths of the crops (the 3-5 that
   show it best, each scene's worst remaining place included, large
   enough for Levi to judge "equal enough"), what is left, a `Ledger
   items` list and the handle fields.

Rules: those of the s7 brief. Stop when done or at 1.5 h wall clock
(`Get-Date` now and at each milestone); then commit, append a
`## Handoff` here and report.
