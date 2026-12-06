# K1695 stage 1: skip K1687's far solve where it cannot make a notch corner

Numeric fix, rp=gf. `src/render/gpu_field/tables.ts` only (`solveGfCorners`, `farNotches`, `extArm`).
Read first: the `## Handoff` of `docs/design/K1687_s2_brief.md` and `.claude/probes/K1687/s2/notes.md`; its
tools `tbuild.mts` (table build timing) and `tdiff.mts` (table bit-compare) are yours.

## Known (K1687 s2, measured)

- K1687 (8b7fb1eaf) added a second, far solve to `solveGfCorners`; `farNotches` then keeps a far corner only
  at a notch. On ten mazes it keeps 2 corners, both on A_5.
- The far solve costs about +1.3 ms per table build on A_4 and A_5 (+0.1 to 0.2 ms on D_1 and L). On A_4
  every corner it makes is thrown away.

## This stage

1. Measure first: per maze, how many pairs enter the far solve, how many far corners it makes, how many
   `farNotches` keeps, and the build time with and without the far solve (tbuild, under the perf lock).
2. A cheap test before the far solve that drops pairs which cannot end as a kept notch corner (you own the
   technique: for example the notch condition's necessary parts evaluated on the first try's result).
3. **Bar: the tables are bit-identical to master's** (tdiff) on A_3, A_4, A_5, A_6, A_7, A_a, A_c, A_d, D_1
   and L. No look changes: one capture pair of A_5 against master is 0 px.
4. **Done:** bit-identical tables on the ten mazes; A_5 0 px; build time on A_4 and A_5 back within 0.3 ms
   of the build before K1687 (25b91eeec), numbers stated with their run-to-run spread; `npm test`,
   `npm run build` green. If the cost cannot be won back without changing a table, stop and report the
   numbers: do not trade the look.

## Done report

Verdict first: ready to land, yes or no. The test in two sentences, the counts and timings as a small table,
tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree before anything else:**
`git worktree add -b k1695-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1695-s1 origin/master`,
then work ONLY there (not in the folder you start in); `node_modules` as a directory junction to the main
checkout's (never `npm install`). Probe tools in `.claude/probes/K1695/s1/`. Another agent captures pictures
at the same time (ports 5860 to 5864, no src edits): yours are ports 5870 to 5874, and the perf lock
(`scripts/perf_lock.ps1`) orders your timings and pixel-exact captures against its captures.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole. Read code ONLY through the shell (Select-String,
Get-Content ranges); the Read tool only on the exact file just before an Edit.

Real-time Chrome only (never `--virtual-time-budget`); refuse a busy port and check the listener is your
build; throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and
Chromes and delete your preview build directories under `$env:TEMP` before you stop. **Never `git worktree
remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit WIP at every
milestone, the first within 30 minutes, and after any compaction, with a short
`.claude/probes/K1695/s1/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here (copy this brief into your
branch first), commit, and report as under Done report.
