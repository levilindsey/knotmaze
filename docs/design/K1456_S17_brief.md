# K1456 S17: pass A's compile cost (and the pass C cut that moved pixels)

Levi, 2026-12-09: "Let's say 12 seconds. Idk. We really need to improve this." The cold first picture on the
desktop (Direct3D, FXC) is about 19.5 to 22 s after S16; the cost is the compile of the three first-picture
programs, which link side by side, so the wall time follows the slowest one. Read `docs/design/K1456_S16_brief.md`
with its three handoffs first (the cost table, what was cut, what was dropped, the tools), and S14's cost table
it points to.

After S16 (offline FXC, seconds): pass A about 11.0 (untouched), pass B 8.84 (was 11.44), pass C 8.31. Pass A is
now the slowest, so it sets the wall time: nothing else helps until A comes down.

## This stage

1. **Pass A**: from S14's per-function costs, cut what the compiler pays most for (the named suspects: the
   `layers` loop, the side-face and corner-loop copies): merge duplicated loops, hoist table reads, replace
   unrolled copies with one loop, as S16 did for pass B. Each cut must be 0 px. Target: A at or under 8.5 s
   offline. If A falls below B, go on with whichever is slowest.
2. **Pass C's dropped cut** (`1f450623a` on `k1456-s16`, 8.31 to 7.34 s, moves A_4 by about 1,300 px: dark blobs
   beside outlines): only if time remains after 1. Find the difference in the generated HLSL near `cjPut` (the
   S16 handoff's inference, untested) and either make the cut exact or say why it cannot be.
3. Say, with numbers, what the next largest lever is after this stage (a different split of the passes, a
   cheaper first-picture program, the uniform-buffer route), so the next stage can be briefed toward 12 s.

Other agents are editing nearby: gf's border code at sharp corners (K1762) and the route cover in `gf_look.ts`
(K1424 s7). Keep each cut a pure restructuring and name every function you touch in the report, so the merges
can be ordered. Do not touch `gf_app.ts`, `frame_loop.ts`, `gf_status.ts`, `lifecycle.ts` (the K1745 flip is
landing there).

**Checks (S16's tools, `.claude/probes/K1456/s16/`):** 0 px at rest against master on A_4, L and D_1, start dot
masked, with the master-vs-master control (`hold2.ps1`, `hold10.ps1`); gf pass mid-drag within 3% and no slower
at rest (`hold3.ps1`); cold first picture on A_4, three fresh profiles per build, interleaved (`hold9.ps1`);
offline times for A, B, C before and after; `npm test` (only under the perf lock) and `npm run build` green; pins
moved named.

**Done:** A at or under 8.5 s offline with every check passing, or the best exact cut you found with its
numbers. A stage that ends with unrun checks is not done: budget the last 45 minutes for the checks.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s17 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s17 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s17/`. Ports 5970 to 5974.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command for as long as
it takes (a busy lock is a wait, never a reason to skip a check). Offline compile timing needs the lock too.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a fresh
`--user-data-dir` per cold load (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the
listener is your build. Kill your servers and Chromes and delete your preview builds and profiles under
`$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a folder that holds a
`node_modules` junction.** Never terminate the compile worker mid-link. Commit WIP at every milestone, the first
within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add -f` for probe tools, never
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 45 lines:
verdict first (landable, yes or no, and which commit), the offline table before and after, each cut and the
functions it touched, each check's numbers, pins moved, the next lever with its numbers; then `Ledger items`
and the handle fields.