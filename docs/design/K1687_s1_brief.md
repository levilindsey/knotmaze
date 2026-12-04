# K1687 stage 1: the border rounds the corner at the jag

Look fix, rp=gf. `src/render/gpu_field/` (the border code in `gf_look.ts` and the tables that feed it).
Tools to reuse: `.claude/probes/K1688/s2/` (cap.ps1, chk2.py, sheet2.py, dbg.mjs + `peek_hook.ts.txt` for a
readback of the packed target) and `.claude/probes/K1604/s17/` (the changed-place page).

## What Levi said (2026-12-02, on the K1656 bridge picture, A_5 around (1186,505))

Of the notched jag where a border starts abruptly at about (1198,469): "we should fix this. The border should
round the corner here".

## Known

- The place is on maze A_5 at about (1198,469) in capture pixels, upper centre of the K1656 picture
  (`.claude/probes/K1656/out/` in the main checkout, if still there). A border stroke starts abruptly there
  with a notch instead of turning the corner.
- Since then master changed: K1604 s17 (one gap at a twist) and K1688 (gaps draw as a shadow by default,
  735584142). **So first capture the place on today's master, default settings and `gsh=background`, and see
  whether the jag is still there and what it looks like under each.** If it is gone under both, stop and report
  with the pictures.
- Not established: which pieces meet there (a junction arm, a bridge end, a crossing's gap edge), and why the
  border starts with a notch. Find out from the scene and a debug capture before changing anything; observed
  and inferred kept apart.

## This stage

1. The pictures of today's master at the place (x3 and x8, both gap looks), and the diagnosis: the pieces
   that meet, the code path and table entry that starts the border there.
2. The fix: the border rounds the corner there, as a continuous stroke of the same width. You own the
   technique. Rules that stand: never remove a thread's border; never trade a hook for a point; the under pass
   keeps its width and heading; tight turns keep today's ball (K1572); the shadow gap (K1688) and the one-gap
   twist rule (K1604 s17) keep their looks.
3. Every place the fix changes, on A_3, A_4, A_5, A_6, A_7, A_a, A_c, A_d, D_1 and L: changed px per maze
   (threshold 8 levels) and a page (`.claude/probes/K1687/s1/out/page/index.html`, untracked) with one row per
   changed place (before x3 and x8, after x3 and x8), the jag first. View every row; say for each whether it
   is the same kind of place as the jag or a side effect. Under `gsh=background` too for the jag itself.
4. **Also, capture only (no diagnosis, no change):** A_3 (1042,1527) on today's master at x3 and x8, default
   settings and `gsh=background`, as two extra pictures on the page (K1694: Levi said the hook there "cuts
   off too early at the gap"; the shadow default may have changed what he saw).
5. **Done:** the jag's border rounds the corner in your picture; the page exists and every row is viewed; a
   same-build pair is 0 px; `npm test`, `npm run build` green; one gf pass timing on A_4 before and after
   under the perf lock.

## Done report

Verdict first: ready to show Levi, yes or no. The cause in two sentences, the change in three, the changed
places with counts, the page's path, tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree before anything else:**
`git worktree add -b k1687-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1687-s1 origin/master`,
then work ONLY there (not in the folder you start in); `node_modules` as a directory junction to the main
checkout's (never `npm install`). Probe tools in `.claude/probes/K1687/s1/`. No other agent runs now. Keep your
diff narrow and say which functions you changed.

**Keep your context small (an agent died of this today):** never print a tool's whole output: long output to
a file, read at most 40 lines of it; `npm test` and `npm run build` output to a file, read the last 15
lines; Get-Content ranges of at most 60 lines; never read a json, a log or a capture whole; view composited
sheets, one image at a time. Read code ONLY through the shell (Select-String, Get-Content ranges); the Read
tool only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); look shots pass `&snd=none` and wait for
`__knotGf.stats.passes > 0`; every timing and pixel-exact capture under the perf lock
(`scripts/perf_lock.ps1`); ports 5870 to 5874; refuse a busy port and check the listener is your build;
throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes
and delete your preview build directories under `$env:TEMP` before you stop. **Never `git worktree remove
--force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit WIP at every
milestone, the first within 30 minutes, and after any compaction, with a short
`.claude/probes/K1687/s1/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not move
gf's border strokes toward the old renderer's, and do not use the old renderer's strokes as a bar.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here (copy this brief into your
branch first), commit, and report as under Done report.

## Handoff (stage 1 agent, 2026-12-03 13:33)

Verdict: NOT ready to show Levi. The jag rounds, but the fix changes 185 places on 8 mazes and 63 of them are side
effects of one kind: the new corner rounds the inner border only, and the outer border meets at a point with a
step or a nub, sometimes where master had a round or bevelled outer corner (a round traded for a point).

- Cause (observed, A_5 j9): chain 1's up-arm is cut behind its root by its own oblique crossing (Lcut -0.50, L 0),
  and the K1482 retry extends it only to Lcut + 1.5 h = 0.1, short of the V's foot at 0.354, so no corner forms and
  the two borders meet at a notch, each buried by the other's tube.
- Change (branch k1687-s1, c635657aa; tables.ts, gf_look.ts): when the first retry leaves a pair without a passing
  corner and an arm is cut behind its root, solveGfCorners runs passes 1-2 again with extArm reaching to the arm's
  home extent (the far try). Corners it makes carry `far` (GfTables.kFar, emitted only when one exists).
  gfJointArcs skips them and kTight reads 0 for them, so the shadow gap and the twist gaps keep master's look
  (jacmp.mts: equal joint maps on all ten mazes).
- Changed px > 8 levels vs master 5f1a9adf1: A_3 20 places / 916 px, A_4 23 / 1337, A_5 28 / 1641, A_6 13 / 931,
  A_7 27 / 1459, A_a 21 / 1296, A_c 25 / 1502, A_d 28 / 1748, D_1 0, L 0 (185 places, 10,830 px). Every row viewed:
  121 same kind (a square, notched or V corner rounds), 63 side effects, 1 noise. Same-build floor 0 px (A_4, D_1, A_5).
- Page: `.claude/probes/K1687/s1/out/page/index.html` (untracked): the jag under gsh=background, K1694's A_3
  (1042,1527) capture on master (default and gsh=background, x3 and x8), then one row per place, the jag first.
- npm test green (261 files, 3291 tests), npm run build green, on c635657aa. gf pass on A_4 (perf lock, 2 rounds,
  p50): master 8.243-8.343 ms, fix 8.289-8.322 ms: level.
- Next: make the far corner's outer stroke round too (one width around the turn), or narrow the far try to pairs
  whose borders meet at a notch, as at j9, and re-count. Either way the count of unnamed places is a decision for
  Levi (edd983c0f backed out a third try for ticks; the pocket incircle was rejected for 22 unnamed rounds).
- Evidence: `.claude/probes/K1687/s1/notes.md`, tools in that folder (kcount.mts, places.py, page.py, jacmp.mts,
  cap.ps1, timing.ps1, passms.mjs); outputs untracked in its `out/`.
