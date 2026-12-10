# K1424 stage 7: junction 109's outline under the route band, without seed 7's notches

Levi, 2026-12-09, on junction 109 (A_4): "Try again. This is important." Read `docs/design/K1424_s6_brief.md`
first (the fault, Levi's words, the walks, the bars, the tools), then stage 6's record:
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1424-s4\.claude\probes\K1424\s6\notes.md` (49 lines; read
it whole) and its crops in `s6\out\crop_*.png` (look at `crop_A4_ji109.png` and `crop_s7_ji151.png`).

Where it stands (branch `k1424-s4`: c5 = 740f2b732, c6 = 61944fb41, c8 = 1c3214d7f, none landed):
- c5's cover fixes junction 109 (the over thread's outline is restored across the route band) but dents the
  gold at seed 7's junctions 151 and 153 (14 px) and moves ji16 on A_4 by 7 px.
- c6 (skip the cover where the pixel's own fan already painted gold) returns seed 7 to 0 px but drops the 109 fix.
- c8 (skip only where the cover would lower the gold) does neither.
- Stage 6's last sentence, NOT tested: what tells the two apart is which thread is on top at the pixel (at 109
  the cover paints the OVER thread, whose outline belongs there; at seed 7 it paints over the routed thread
  itself).

## This stage

1. New branch from origin/master (below); re-apply c5 and c6's change to today's `gf_look.ts` by hand or
   cherry-pick (K1456 S16 has since merged lkGap's loops and the inherit table there; expect small conflicts).
2. Test stage 6's sentence with a debug read at the 109 pixels and the seed 7 notch pixels: which thread is on
   top there, by the shader's own depth or order value. State it as observed, per pixel group.
3. Gate the cover on it (or on what the read shows really separates them). The technique is yours.
4. Bars: junction 109 on the A_4 walk shows the fix as c5 did (crop master | c5 | new at x8, same view);
   seed 7's walk 0 px against master at ji151 and ji153; ji16 on A_4: 0 px, or a crop that shows the change is
   not worse; off the route at rest 0 px on A_4, L, D_1; every OTHER junction the change moves on both walks
   listed with a master | new crop. Never remove a border; the under pass keeps its width and heading.

Other agents are editing nearby: one in gf's border code at sharp corners (K1762), one cutting pass A's compile
cost (K1456 S17: `gf_glsl.ts`, `gf_halves.ts`). Keep your change inside the route/cover code of `gf_look.ts`
and its tests; if it must go wider, say so in the report.

**Checks:** the bars; gf pass time at rest with routes on within 3% of master (stage 6's `time_ab`); offline
compile of pass B no more than 2% up (`.claude/probes/K1456/s14/`); `npm test` (only under the perf lock) and
`npm run build` green; pins moved named; no golden re-frozen.

**Done:** 109 fixed, seed 7 clean, checks hold. If two attempts fail, stop and report with the crops: this is
the fourth stage on this junction, so say plainly what a fifth would need.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1424-s7 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1424-s7 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Copy the
stage 6 tools you need from the k1424-s4 worktree into `.claude/probes/K1424/s7/`. Ports 5995 to 5999.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command for as long as
it takes (a busy lock is a wait, never a reason to skip a check). Captures for pixel diffs at rest do not need
the lock; timings and `npm test` do.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; refuse a busy port
and check the listener is your build. Kill your servers and Chromes and delete your preview builds and profiles
under `$env:TEMP` before you stop (never `$env:TEMP\k1482s27live-profile-20548`). **Never force-remove a git
worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every milestone,
the first within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add -f` for probe tools,
never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on
sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 45 lines:
verdict first (landable, yes or no), what the read showed, the gate, each bar's numbers, the crop paths, other
junctions moved, checks, pins; then `Ledger items` and the handle fields.