# K1643 stage 13: the gap window on install, exactly cheaper again

Performance, exact (0 px, the same table values bit for bit). Files: the gap window's code under
`src/render/gpu_field/` (`gwSnap`, `GfGapTable.values`, `dAt`, `gapPointAt` and what they call). Stay out of
`src/geometry/` and `src/render/ribbon*` (another agent). Read first: `docs/design/K1643_perf_plan.md`
section "Re-measure, 2026-12-01" (item 2 and the attributions), then the handoffs of the two earlier gap
window stages (cff03d480's Muse run 30B and `docs/design/K1654_s1_brief.md`) for what is already done and
what was tried.

## Known (observed, stage 12, 0a030a6bc)

- Per install, main's gap window p50 is 8.5-20.8 ms: 9.3-10.4 ms a frame on D's flow rows (33-39 % of main,
  which is 96-99 % busy there), 58 % of main on A's drag (20.8 ms an install from a settled knot; 13.3 right
  after the load).
- Profile, gameplay D: `dAt` 4.1 ms self, `values` 3.9 self, `gapPointAt` 1.2.

## This stage

1. Profile the window on D at rest with flow and on A's drag from a settled knot (nomin build): where
   `dAt` and `values` spend, how many candidates each query visits, how much of one install's work
   repeats the last install's (flow moves every chain a little; a drag moves a few chains a lot).
2. Exact levers in the order your numbers give: what is recomputed that did not change (per chain, per
   crossing), queries a bound can answer, a better visiting order, memory layout. No approximation, no rate
   cap, no change to which install computes it.
3. **Done:** the window's p50 per install down at least 30 % on D at rest with flow AND on A's drag (A B B A
   under the lock, same stand), table values bit-identical on real scenes (a test), 0 px on A, L and D
   (`.claude/probes/K1650/exact.mjs`), `npm test` and `npm run build` green: land-ready. Less but exact
   and faster: land-ready all the same; report the numbers and what is left.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s13` (`git worktree add -b k1643-s13 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s13/`. One other agent runs on other files: share the perf lock. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5852; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s13/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


