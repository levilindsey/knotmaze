# K1805 s11a: the numbers for the default switch (no switch)

State: s10 landed. Under `gfb=wgpu` every desktop scene meets plan
4.4's bar and the drag holds WebGL's frame time. This stage MEASURES
what plan section 7's s11 asks for, so Levi can give or withhold the
go. It does not change the default and changes no `src/` file unless a
check fails for a reason that is a plain bug (then fix it, say so).

Worktree `.claude/worktrees/k1805-s11a -b k1805-s11a origin/master`
(`npm ci` there). Kits: `.claude/probes/K1805/` s7-s10.

1. **The no-key daily cold load.** Three stages read it later than
   master (s9c +0.63 s, s10 +0.44 s paired, n 5) and one faster (s9d,
   5 of 5). Settle it first: this build's no-key daily against the
   pre-K1805 build (find the last commit before s1 with `git log`),
   n >= 12, alternated, fresh profile each load, perf lock. Report the
   paired differences, not only medians. If it is real, find which
   module-load or start cost carries it (the no-key path should run no
   WebGPU code and fetch no WebGPU chunk: check the network log and
   the bundle) and fix it.
2. **`gfb=auto` cold**, n >= 5 in a fresh profile, A_4 and the daily,
   interleaved with WebGL on the same build: first picture, the
   backend chosen and why. Target: at or under 6 s. Then a SECOND load
   in the same profile for each (what a returning player gets).
3. **The kit under `gfb=auto`** on A_4, D_1, L, the daily: at rest and
   in the drag pose, plus fog, both ripples, pluck, pluck under each
   ripple, ripple over the head glow, the reveal mid-way, a finished
   maze with confetti, the panel open, a window resize, a tab hidden
   and shown again. Table per scene: px beyond 2 levels, max.
4. **Every fallback path** (the `gfw=` faults, device loss, context
   loss) under `gfb=auto`: shows the WebGL picture, time lost, what is
   remembered, what the next load does.
5. **What `auto` would do where WebGPU is absent or blocklisted**
   (Chrome with `--disable-features=WebGPU` or its flag equivalent):
   cold time against WebGL, 0 px.
6. Report: one page Levi can decide from - tables for 1-5, each
   missed bar with its cause, the list of anything that differs to
   the eye with a side-by-side crop you have viewed. `Ledger items`,
   handle fields.

Rules: those of the s7 brief; perf-lock holds under 25 min; do not
touch the phone. Stop when done or at 2 h wall clock (`Get-Date` now
and at each milestone); then commit, append a `## Handoff` here and
report.
