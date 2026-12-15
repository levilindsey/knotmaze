# K1805 s9c: one ripple image under WebGPU

State: s9b landed (`679c45dd1`). Read the Handoff of
`docs/design/K1805_s9b_brief.md` and ledger item K1844 as quoted in
your prompt. Plan: `docs/design/K1805_webgpu_port.md` 4.4 and 7.

Worktree `.claude/worktrees/k1805-s9c -b k1805-s9c origin/master`
(`npm ci` there).

1. **The wave ripple's two lines** (248 px beyond 2 levels): under
   `gfb=wgpu` the pluck overlay is bent by Pixi's filter on Pixi's
   canvas and the knot separately in gf's composite. Draw the pluck
   overlay into gf's WebGPU composite before the bend, so one image is
   bent as in WebGL (Pixi's copy hidden while gf draws it). The
   technique is yours; the bar is 4.4's on the wave ripple frame, and
   the pluck must still look and move as it does on WebGL (view a
   frame mid-pluck in both).
2. **The under-weave layer under a live ripple**: place a ripple over
   the head glow; make the probe's hide work in both builds (gf_app
   `underHide` / `ulWas`); fix what the frame shows.
3. **Reshoot the glint ripple** (517 px, max 5, before s9b) and fix
   what is left if it is a translation.
4. **Checks**: s7's kit and the s9a/s9b tools, each perf-lock hold
   under 25 min: the sameness table on A_4, D_1, L, the daily, fog, the
   wave and the glint ripple; the no-key 0 px check; cold first picture
   with and without the key (n 5, alternated); tsc, `npm test`,
   `npm run build`.
5. Report: the table before and after, paths of the 3-5 crops that
   show it best (each scene's worst remaining place), what is left, a
   `Ledger items` list and the handle fields.

Rules: those of the s7 brief. Stop when done or at 2 h wall clock
(`Get-Date` now and at each milestone); then commit, append a
`## Handoff` here and report.
