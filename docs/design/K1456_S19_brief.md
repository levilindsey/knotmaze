# K1456 S19: pass B is the wall (about 17 s in the browser); find what its compile is spent on and cut it

Levi's target for a cold first picture is 12 s; it is about 19 s on A_4 (desktop, Direct3D) and shows when the
slowest of the three first programs finishes. After S17 (unlanded, branch `k1456-s17`: pass A 11.0 to 9.8 s
offline at 94b765493, pass B 8.9 to 8.43 s at cf4a5e0ed) pass B is last: in-browser time is about 0.8 + 1.96 x
offline, so B at 8.43 s is about 17.3 s. S18 found B's compile is NOT driven by its texture reads (40% fewer
reads bought 0.17 s; C gained 1.9 s and A 1.2 s from the same change). S17 put about 5.7 s of B in `lkGap`.
12 s needs B at about 5.7 s offline.

Read first: `git show k1456-s17:docs/design/K1456_S17_brief.md` (both Handoffs: the variants tried, the tools,
`drive17.ps1`), `git show k1456-s18:docs/design/K1456_S18_brief.md` (Handoff), and S16's handoffs in
`docs/design/K1456_S16_brief.md` on master.

## This stage

Branch from `k1456-s17`'s part 2 (cf4a5e0ed) so the cuts stack: its pixels are unverified, so your 0 px checks
are against master and cover it too (if they fail, bisect between master, part 1 and part 2 first and report).

1. **Attribute B's offline compile time**, by ablation with the offline compiler (stub one function or loop at
   a time to a constant, keep the rest; also FXC's own flags if any report per-phase time): a table of where
   the 8.4 s goes (lkGap's parts, the inherited windows, the route cover, the corner mix, the fan arms, the
   shared text from pass A). Observed, 2 runs each, under the perf lock.
2. **Cut the largest term** by a change that keeps the pixels: candidates, not instructions: move lkGap's
   inherited-window trips to data the tables already know (a per-cell flag that skips them), bound loops by
   table-known counts so the compiler unrolls less, split B into two programs only if each is under 5.7 s and
   the extra pass costs under 3% of frame time, or compute a term once in pass A and hand it over in the
   existing target. Target B at or under 6.5 s offline; say what would get it to 5.7.
3. Say, with numbers, what the cold first picture would be if B were deferred (first picture drawn from A and
   C alone, B's look arriving when ready): is there a first-picture look without B that is the same pixels
   minus something small? Only measure and describe; do not build it (it is a look question for Levi).

K1762's corner work is in `cutJoin` (`gf_glsl.ts`, `eval.ts`), `tables.ts` and `gf_pack.ts`'s corner record on
master: rebase over it, keep out of those functions. Name every function you touch.

**Checks:** 0 px at rest on A_4, L, D_1 and the daily against master with a master-vs-master control
(`.claude/probes/K1745/a/cap_a.mjs`), plus one walked path; offline compile of the three first programs before
and after (3 runs, median and min); gf pass time at rest and mid-drag within 3% (K1762's `hold_d.ps1`, 5 runs
per build, interleaved: NOT S13's drag tool, which misbehaves since the flip, K1771); one cold A_4 pair;
`npm test` (only under the perf lock) and `npm run build` green; pins moved named; no golden re-frozen.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s19 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s19 cf4a5e0ed`,
then rebase it onto origin/master (S17's commits carry over; re-freeze only the pins your stack moves), work
ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe tools in
`.claude/probes/K1456/s19/`. Ports 5980 to 5984.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check). Offline compiler runs
are CPU timings: they need the lock too.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a bare URL is the
daily; `rp=` and `gfh=` no longer exist (gf is the only renderer); a fresh `--user-data-dir` per cold load
(never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill
your servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Never
terminate the compile worker mid-link. Commit WIP at every milestone, the first within 30 minutes and then at
least every 30 minutes, on YOUR branch (`git add -f` for probe tools, never outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when B is at or under 6.5 s offline with every check run, or after 2 h of wall clock, whichever first;
keep the last 45 minutes for the checks (a cut whose checks did not run is not a result). A compaction is not a
stop: re-read this brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in
under 45 lines: verdict first (landable, yes or no, which commit, and whether S17's parts 1 and 2 passed inside
your checks), the attribution table, the cut, the offline and cold tables, each check, pins moved, item 3's
answer; then `Ledger items` and the handle fields.