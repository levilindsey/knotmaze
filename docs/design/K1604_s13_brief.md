# K1604 stage 13: the port's tier program stalls on its first draw (rp=gf)

Read first: `K1604_s12_brief.md` with its `## Handoff (stage 12)` on branch `k1604-s12` (c16023259; your base:
the port, the bake split, the tier edits, tools in `.claude/probes/K1604/s12/`: `draw12.mjs`, `diag12.mjs`,
`trace12.mjs`, `ctime.mjs`, `run12*.ps1`, `cmp12.py`, `load12.mjs`).

## Known (stage 12, observed)

- Link times are within master +20%. The bake split works in node (0 differing values; main's part ~1 ms).
- **The blocker:** on warm profiles the port's tier program takes 31,465 ms on its FIRST DRAW (master 0.4 ms;
  the full program 111 ms against 109). The GPU process spins, frames stop (17 frames, 5 gf draws in 420 s),
  and only 2 of 12 programs ever link. No error, no context loss.
- Not known: which edit causes it. Candidates: stage 12's tier discard/route edit, the merged far loop,
  stage 11's inherited text in the tier, a uniform or sampler the tier declares but the driver recompiles for
  at draw (state-dependent recompile: a sampler type/unit clash, an unbound texture, a changed vertex layout).
  One variant (`36a081570`, off the branch) did not link in 360 s: inconclusive.

## This stage (the look is fixed: do not change what the port draws)

1. **Find the cause by first-draw timing**, not link timing. Bisect with `draw12.mjs` on warmed profiles:
   master's tier; s11's tier (a93d4d8d2); s12's tier; s12 without the tier discard; s12 without the merged far
   loop; the tier with the inherited uniforms/samplers declared but unused. State what is observed for each
   in one table (link s, first draw ms). Check the draw-time state too: texture units and sampler types bound
   when the tier first draws against the full program's.
2. **Fix it** so the tier's first draw is under 100 ms and a warm load reaches master's program count
   (9 of 12 by about 3 s) and keeps drawing. If no tier variant with any inherited text draws fast, keep the
   tier text identical to master's and send every pixel of a flagged arc's cell to the full program by a
   means that needs no new tier text; say what that costs.
3. Then stage 12's unfinished measurements, in this order: pixel identity against stage 11's port captures
   (0 px over 6 levels on A_3, A_4, A_6; 0 px against master off the flagged arcs); `gwMs` p50 and builds per
   30 s on A_4 against master (within 10%); frame time and interval, master and port alternated; tier link
   times with all edits.
4. Fix `load12.mjs`'s stop condition (stop at 12 linked, or at a stated timeout, never at requested = linked).
5. `npm test` and `npm run build` green.

## Done

Verdict first: ready to land, yes or no. The bisect table, the cause in one sentence (observed), the tables
master | s11 | s12 | now, the identity numbers, tests and build, what is left.

## How to work

`Get-Date` first. PowerShell. New worktree `...\worktrees\k1604-s13`, branch `k1604-s13`, from
`origin/master`; bring the work with `git checkout k1604-s12 -- src test .claude/probes/K1604` (check
`git diff origin/master --stat` shows only the port's files; never merge or rebase that branch); copy the
untracked outputs and warmed profiles you need from the k1604-s12 worktree. `node_modules` as a directory
junction to the main checkout's (never `npm install`). Write only inside your worktree (stage 12 slipped a
probe into the main checkout: check your paths). Read code through the shell in line ranges; the Read tool
only just before an Edit. Real-time Chrome only; every timing under the perf lock (`scripts/perf_lock.ps1`;
read a lock before touching it, never delete another owner's), one at a time, ports 5705 to 5709; refuse a
busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers, Chromes and probe processes before you stop.
Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add -f` for probe
tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Helpers on sonnet, mechanical work only. Keep context small: short tables, no dumps.

## Stop rule

Stop when every Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. Order of value: the cause, the fix, pixel identity, the timings. On stopping:
commit WIP, append `## Handoff (stage 13)` here, commit, and report as under Done, plus a `Ledger items`
list and the handle fields.
