# K1805 s11e: the checks s11d left, on its branch

State: s11d (`k1805-s11d`, tip a5e3236ac, NOT merged; its Handoff is in
`docs/design/K1805_s11d_brief.md` on that branch) makes the field
passes' loop bounds opaque under WebGPU so the driver does not unroll
them: returning load 1.78 -> 1.53 s on A_4. It ran out of time before
four checks. A loop the driver can no longer unroll may draw slower,
so the drag is the one that decides the merge.

Work in the existing worktree `.claude/worktrees/k1805-s11d` (branch
`k1805-s11d`); change no src unless a check fails and the fix is
small. Compare 9b528f498's code against origin/master's (ef166d2a6).

1. **Drag frame time**, WebGPU, before against after, A_4 and the
   daily (s10's probe; `checks11d.ps1 -New 9b528f498 -Parts drag`):
   alternated, n as in s10. Bar: not worse than before beyond the
   run-to-run spread; give both GPU-side and main-thread numbers if
   the probe has them. Also a resting frame's cost.
2. **Drag pose**, gl against auto (`s11a/task3b.ps1 -Chg 9b528f498
   -Parts cap`): within plan 4.4; view the crops.
3. **Fallback faults and device loss** (`-Parts faults,loss`).
4. **Loads re-run on 9b528f498** (n 5 alternated, cold and returning,
   auto against gl, A_4 and the daily), on a quiet machine.
5. Report: one table per check, pass or fail against its bar, the
   crops viewed; `Ledger items`; handle fields. If the drag is worse,
   say by how much and which pass, and stop: do not tune.

Rules: those of the s7 brief; perf-lock holds under 25 min; never
tests or builds while holding the lock; do not touch the phone; do
not change the default. Stop when done or at 1 h 30 wall clock
(`Get-Date` now and at each milestone); then commit, append a
`## Handoff s11e` to the s11d brief on the branch and report.
