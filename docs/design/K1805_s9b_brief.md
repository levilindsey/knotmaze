# K1805 s9b: the last WebGPU vs WebGL differences

State: s9a landed (`ff0011350`). Read the Handoff of
`docs/design/K1805_s9a_brief.md` and ledger item K1843 as quoted in
your prompt. Plan: `docs/design/K1805_webgpu_port.md` 4.4 and 7.

Worktree `.claude/worktrees/k1805-s9b -b k1805-s9b origin/master`
(`npm ci` there).

1. **The field pass's 1-level bytes** (A_4 529 px, D_1 871 px, 3-5
   levels on thread edges): take one A_4 edge pixel, read the field
   pass's output in both backends, and compare its terms in the GLSL
   and the translated WGSL until the first one that differs. Fix the
   translation (and its table test), not the look.
2. **The wave ripple**: reshoot on this build; then the edge strokes
   (756 px before s9a's tie fix), and the under-weave layer drawn
   unbent under a live ripple.
3. If time remains: the integer lanes (cj.w, half.w).
4. **Checks**: s7's kit and s9a's tools (`.claude/probes/K1805/s7/`,
   `s9a/`), each perf-lock hold under 25 min: the sameness table on
   A_4, D_1, L, the daily, the fog link and a ripple frame against
   4.4's bar, crops viewed; the no-key 0 px check; cold first picture
   with and without the key (n 5, alternated); tsc, `npm test`,
   `npm run build`.
5. Report: the table before and after, paths of the 3-5 crops that
   show it best (each scene's worst remaining place, large enough for
   Levi to judge "equal enough"), what is left, a `Ledger items` list
   and the handle fields.

Rules: those of the s7 brief. Stop when done or at 2 h wall clock
(`Get-Date` now and at each milestone); then commit, append a
`## Handoff` here and report.
