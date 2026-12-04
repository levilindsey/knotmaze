# K1687 stage 2: the far corner only at notches like the jag

Look fix, rp=gf. Continue on branch `k1687-s1` in its worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1687-s1` (last commit c0f9755cf). Read first: the
`## Handoff` of `docs/design/K1687_s1_brief.md` on that branch and `.claude/probes/K1687/s1/notes.md`; its tools
(kcount, places, page, mkclasses, jacmp, cap, timing, passms) and its master captures are yours.

## What Levi said (2026-12-02, of the jag at A_5 (1198,469))

"we should fix this. The border should round the corner here".

## Known (stage 1, coordinator viewed the page's jag rows, 5 same-kind rows and 10 side-effect rows)

- The jag is fixed in stage 1's build under both gap looks: the far try gives A_5 j9 a corner and the notch
  rounds. That picture is the bar for the jag.
- The far try also changes 184 places Levi did not name. About 120 turn a clean V or square corner into a
  round one (for example A_a (1820,799): a sharp V becomes one smooth arc). About 63 are worse than master:
  the inner border rounds and the outer border meets at a point with a step or nub, a square loop end becomes
  a long tapered point (A_4 (998,1039)), a stub hooks up at a corner (A_7 (2200,1088)).
- Levi has rejected fixes that changed unnamed places before (22 unnamed V points turned round; ticks added).
  **So neither group may land.** A clean V, a square corner, a bevel, a round and a square cap are not the
  jag's kind of place: they stay exactly as master draws them.

## This stage

1. Say what makes the jag a notch, in terms the solver can test: at j9 no corner forms AND the two borders end
   covered by each other's thread, leaving a step. Find the test that separates j9 from the clean V and square
   corners of the 184 (measure it over stage 1's list: a table of the candidate measure for j9, 10 same-kind
   rows and 10 side-effect rows, before choosing a threshold).
2. Limit the far try to places that pass the test. Target: every changed place is a notch on master (a border
   that starts or ends abruptly with a step, as at the jag) and after the fix both borders run continuous at
   one width. A place the far corner cannot round without a point, step or nub on either border stays as
   master. Zero changed places where master drew a clean V, square, bevel, round or cap.
3. Re-count on the ten mazes and rebuild the page (`.claude/probes/K1687/s2/out/page/index.html`, untracked),
   the jag first, every row viewed and classed: notch fixed / not a notch on master (a miss: fix or report) /
   worse than master (a miss). Expect a short page; if more than about 20 places still change, report the
   count and the three clearest examples instead of forcing the threshold.
4. Rules that stand: never remove a thread's border; never trade a hook for a point; the under pass keeps its
   width and heading; tight turns keep today's ball (K1572); the shadow gap (K1688) and the one-gap twist rule
   (K1604 s17) keep their looks (jacmp equal to master, as in stage 1).
5. **Done:** the jag rounds as in stage 1 under both gap looks; the page has no miss row; a same-build pair is
   0 px; `npm test`, `npm run build` green; gf pass timing on A_4 level against master under the perf lock.

## Done report

Verdict first: ready to show Levi, yes or no. The test in two sentences, the changed places with counts per
class, the page's path, tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. You start in a folder that is not yours: work ONLY in the `k1687-s1` worktree (it
exists, with its `node_modules` junction; never `npm install`). Probe tools in `.claude/probes/K1687/s2/`. No
other agent runs now. Keep your diff narrow and say which functions you changed.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets (five rows a sheet), one image
at a time. Read code ONLY through the shell (Select-String, Get-Content ranges); the Read tool only on the
exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); look shots pass `&snd=none` and wait for
`__knotGf.stats.passes > 0`; every timing and pixel-exact capture under the perf lock
(`scripts/perf_lock.ps1`); ports 5870 to 5874; refuse a busy port and check the listener is your build;
throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes
and delete your preview build directories under `$env:TEMP` before you stop. **Never `git worktree remove
--force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit WIP at every
milestone, the first within 30 minutes, and after any compaction, with a short
`.claude/probes/K1687/s2/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not move
gf's border strokes toward the old renderer's, and do not use the old renderer's strokes as a bar.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here (copy this brief into your
branch first), commit, and report as under Done report.
