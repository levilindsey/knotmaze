# K1456 S1: halve the look program's cold compile (rp=gf)

Cold desktop, rp=gf: gf takes over 82 to 99 s after the load (warm 2.8 s); the look program compiles in 196
to 224 s against 25 s for the plain one. Read `docs/design/diag_1206_coldload.md` first (S1 is its
recommendation; tools `b4.ps1`, `ctime2.mjs`, `cold.mjs` under `.claude/probes/diag1206/coldload/` and
`.claude/probes/K1450/`), then the Handoffs of `docs/design/K1456_s2_first_visit.md`.

## This stage

1. Under the perf lock run `b4.ps1`: which look function dominates the D3D (FXC) compile. The lane's guess,
   NOT checked: `lkGap`. Report the table before changing anything.
2. Restructure what dominates so the compiler sees it once: shared helpers emitted once, called, not expanded
   per call site; loops with constant bounds the compiler unrolls replaced where that is what costs; no
   change to what any pixel computes.
3. Bar: program idx 0 compiles in at most 50 % of master's time, side by side in one Chrome (`ctime2.mjs`),
   three interleaved pairs; 0 px against master at rest on A_4, L and D_1 in the border look and the fill
   look. **Warm the profile on every build before a pixel A/B** (K1715: a cold load draws A_4 differently
   from a warm one on master itself). gf pass time at rest on A_4 level.

**Done:** step 3's bar; `npm test`, `npm run build` green; no golden re-frozen (name any size or text pin
moved). If step 1 shows no single function or pattern holds at least a third of the compile, stop and report
the table instead of restructuring broadly.

A branch waiting on Levi (`k1646-s3`) edits `foldPair`, `footNear`, `foldCorner`, `arcAt` in `eval.ts` and
`gf_glsl.ts`: do not touch those functions; if step 1 names them, report it and stop.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1456-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s1/`. Ports 5970 to 5974. No other agent edits `src/` now.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log, a capture or a shader source whole; view composited sheets, one image at
a time. Read code ONLY through the shell; the Read tool only on the exact file just before an Edit, and for
images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock; wait inside one blocking command); refuse a busy port and check the listener is your build; throwaway
Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); a cold compile needs a fresh profile
AND a cleared GPU shader cache: use the lane's tools as they are. Kill your servers and Chromes and delete
your preview build directories and profiles under `$env:TEMP` before you stop. **Never force-remove a git
worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every
milestone, the first within 30 minutes, and after any compaction, with notes in
`.claude/probes/K1456/s1/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), step 1's table, the change (functions named), the compile times, the
pixel counts, what is left; then `Ledger items` and the handle fields.

## Handoff

2026-12-07, claude K1456 s1, branch `k1456-s1`, stopped 07:42 at step 1 under the brief's own stop rule, with
no src/ change.
- Step 1 (`b4.ps1` + a repeat `b4b.ps1`, each under the perf lock, today's sources dumped without a GPU by
  `.claude/probes/K1456/s1/dump.ptest.ts`). The lkGap stub saves 32.1% of idx 0's cold link with 12 programs
  linking at once (342.0 -> 232.3 s) and 25.8% with 6 at once (211.1 -> 156.7 s, two copies each). The next
  largest groups: stubbing the inherited set (lkInhAt and both taper walks, all called only from lkGap) saves
  13.6%. Route saves 6%. The others each save under 6%, apart from `cut`, which overlaps lkGap because stubbing
  lkCut makes most of lkGap dead. Only the whole look saves more than a third: 60-68%. Table:
  `.claude/probes/K1456/s1/notes.md`.
- The 50% bar is out of reach through lkGap alone. With lkGap removed outright, idx 0 still links in 68-74% of
  master's time. A pixel-exact restructure saves less than removing it.
- Next, if halving is still the goal, it needs a target spread across the look. One option is the per-site
  expansion of shared helpers in main (expand.mjs on today's idx 0: F 528 sites, pieceD 17, depth 6, exAt 8,
  lkFoot 10, lookQs 9), which is the broad restructure this brief ruled out. The other is a lower bar that lkGap
  alone can meet: about 10-15% by the expand counts. `notes.md` describes the job-loop design and the text pins
  it would move.
