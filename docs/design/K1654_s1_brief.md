# K1654 stage 1: a cheaper GfGapTable.values, exactly

Performance, exact. No look changes. `GfGapTable.values` (src/render/gpu_field/, find it with Select-String)
is the gap-window build: 19.5 of 22.7 ms an install on A in a drag on main (K1643 s5), 26 of 29 ms a bake in a
worker profile (K1643 s6), `dAt` 12.6 of that. Muse 30B's chunk AABB skip (cff03d480) took only 4-5 %; its
handoff is in `docs/design/K1643_s3_muse_brief.md`. Test links A, L, D and the timing tools are in the
K1643 briefs (`docs/design/K1643_s5_brief.md`) and, on branch `k1643-s4`, `.claude/probes/K1643s4/`
(read with `git show k1643-s4:<path>`; do not check that branch out or edit it).

## This stage

1. Profile first (a CPU profile of a drag on A; a Node microbenchmark of `values` on a frozen A scene is the
   fast loop): where inside `values` the time goes.
2. Then, in the order the profile says: (a) index the O(crossings^2) neighbour loop by chain; (b) `dAt` visits
   chunks nearest-first with an explicit (distance, first index) tiebreak so chunks before the nearest skip
   too; (c) whatever else the profile shows, allocation included.
3. **Done:** `test/render/gf_gap_digest.test.ts` at 0 differing floats, unchanged; 0 px on A and L against
   master; gwMs p50 on A down at least 30 % against master in balanced order (A B B A, with a master-master
   control: K1657's harness read +3.6 % for its second slot); `npm test`, `npm run build` green. Below 30 %:
   land-ready all the same if exact and faster; report the number and what the rest of the time is.

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1654-s1`
(`git worktree add -b k1654-s1 <path> origin/master`); `node_modules` as a directory junction to the main
checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1654/`. No other agent runs now. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1654/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

