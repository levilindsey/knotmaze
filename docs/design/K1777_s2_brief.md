# K1777 stage 2: the Pixel on branch k1777-s1 against master (cold load, frame gaps)

Stage 1 (branch `k1777-s1`, fix ceaa3b5e0, head 8a7ac2978; its Handoff is in `docs/design/K1777_s1_brief.md`
ON THAT BRANCH: read it first) changed gf's no-parallel-compile path so the page keeps ticking while a
program's first draw compiles. Desktop repro: longest frame gap 2.8 s -> 0.27 s. The phone decides.

Measurement only, with round 2's kit and rules (`git show origin/master:docs/design/K1740_round2_brief.md`
and its Handoff; kit in `.claude/probes/K1740/` on master; all its phone rules apply): build master
(`origin/master`) and `k1777-s1` with `scripts/preview.ps1` on two ports (5950, 5951), tunnel them with
`pwsh scripts/phone.ps1 -Ports 5950,5951` (wireless tunnel already set up; no input to the phone), and on
A_4 (`?4.FGH1HtvQeDjm6e4BII`) and `?daily=1`, cold (the kit's salted way), 3 interleaved loads each on A_4
and 2 on the daily: first pass, loader gone, longest frame gap after the first pass, the longest blocking GL
call and which program, when the last program was ready; then 3 warm loads each on A_4; then one drag run
each. One screenshot of A_4 at rest on the branch.

If the phone's Chrome does not answer or the screen is off: stop at once and report that; do not try to
fix it. Drive the phone ONLY through DevTools on one tab you open and close yourself; never wake, unlock,
tap or send input outside your tab's CDP, never restart Chrome, never change a setting. Keep serials, IPs
and Tailscale names out of tracked files and your report. Work in a new worktree
(`git worktree add -b k1777-s2 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1777-s2 origin/master`,
`node_modules` as a junction to the main checkout's); no desktop perf lock, no `npm test`; never push, never
edit LEDGER.md; stop your servers and delete your preview builds when done. `Get-Date` first; 1 h cap.
Append `## Handoff` to this file in your worktree, commit, and report in under 30 lines: verdict first
(does the branch remove the freeze on the phone, yes or no), the table, what could not be measured, the
screenshot path; then `Ledger items`.