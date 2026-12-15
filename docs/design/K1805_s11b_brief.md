# K1805 s11b: the returning load, and the kit's unreached scenes

State: s11a measured the default switch (its Handoff in
`docs/design/K1805_s11a_brief.md`; tools in
`.claude/probes/K1805/s11a/`). Two things are left before Levi's go.

Worktree `.claude/worktrees/k1805-s11b -b k1805-s11b origin/master`
(`npm ci` there).

1. **The returning load.** A second load in the same profile is
   slower under `gfb=auto`: 2.03 s against WebGL's 1.45 s (A_4 and the
   daily, 5 of 5). Observed: WebGPU's three pass pipelines become
   ready one after another (about 970, 1275, 1490 ms). Find where the
   time really goes (trace it; the sequence is an observation, the
   cause is not yet shown), then close it: pipelines created together
   (`createRenderPipelineAsync` for all at once), nothing awaited in
   series that need not be, and whatever else the trace names.
   Target: the returning load under auto not later than WebGL's. The
   cold load must not get later (5.65 s) and the picture must not
   change.
2. **The unreached scenes**, gl against auto, the table as s11a's:
   pluck under the glint ripple, pluck with no ripple, the reveal
   pinned half-way, the panel open, a window resize; and on D_1, L
   and the daily: fog, both ripples, a pluck (`run11.ps1 -Only ...`).
   View a crop of every scene with a pixel beyond 2 levels.
3. **Checks**: no-key 0 px on A_4, D_1, L, the daily; s8's fallback
   and loss probes; cold and returning loads, auto against gl, n 5
   alternated; tsc, `npm test`, `npm run build`.
4. Report the tables, what is left, `Ledger items`, handle fields.

Rules: those of the s7 brief; perf-lock holds under 25 min; do not
touch the phone; do not change the default. Stop when done or at 2 h
wall clock (`Get-Date` now and at each milestone); then commit, append
a `## Handoff` here and report.
