# K1688 stage 2: look c becomes the shadow gap, the default moves to shadow

Look work, rp=gf. Continue on branch `k1688-s1` in its worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1688-s1` (last commit 6c49612ae). Read first: the
`## Handoff` of `docs/design/K1688_s1_brief.md` on that branch and `.claude/probes/K1688/s1/notes.md`; its
tools (cap18, diff18, sheet18, passms, glchk) are yours.

## What Levi said

2026-12-02: "ideally we'd probably have gaps render as black/shadow, rather than actually omit the thread to
reveal the background. Maybe could we have a param to toggle that treatment unless that's going to be
expensive)? Let's default to black/shadow". 2026-12-03, on stage 1's page (today, a, b, c): "K1688 C".

Look c: the under thread's fill and borders both stay drawn in the gap, and a soft dark shadow of about half
strength (0.45) falls across both. Stage 1's c pictures are the approved look: the bar for this stage.

## This stage

1. **The dotted light line.** In stage 1's build a dotted light line runs along the over thread's edge where
   the shadow meets it (clear in a and b, faint in c; A_4 twist near (850,678), rows 1, 4 and 6 of stage 1's
   page). Find its cause from a debug capture (observed and inferred apart), and fix it for c. Nothing else
   of c's look moves: outside a 3 px band along the over thread's edges, c after the fix is c before it.
2. **One shadow look.** Remove the probe-only `gsv` option and variants a and b; `gapLook=shadow` draws c.
3. **The default moves to `shadow`** (`PARAM_DEFAULTS`). `gapLook=background` stays 0 px against master on
   A_3, A_4, D_1 and L (same frozen state). Re-freeze what the default moves (the golden dailies, the codec
   and K87 pins if they move) and name each in the commit message. **The physics goldens
   (`test/physics/byte_identity.test.ts`) must not move: if they do, stop and report, do not re-freeze them.**
4. **The other renderer.** Say plainly what `gapLook` does when rp is not gf (nothing, or what). Do not build
   the shadow there.
5. A page (`.claude/probes/K1688/s2/out/page/index.html`, untracked): stage 1's seven places plus K1649's link
   D at (730,460) (`?196lh5l`), a row each: master's gaps, stage 1's c, this stage's c, at x3 and x8, and for
   the dotted line a x8 crop of each of the three places it showed. View every picture yourself.
6. Cost: gf pass time on A_4 and L, background vs shadow, under the perf lock, desktop only.
7. **Done:** the dotted line is gone at the three places and nowhere new appears (a scan of all eight
   captures for the pattern, method stated); points 2 to 4 hold; a link with `gsh=background` round-trips and
   a bare design link draws shadow; a same-build pair is 0 px; `npm test`, `npm run build` green.

## Done report

Verdict first: ready to land, yes or no. The line's cause in two sentences, the fix in two, what was
re-frozen, the cost numbers, the page's path, tests, what is left. Then a `Ledger items` list and the handle
fields.

## How to work

`Get-Date` first. PowerShell. You start in a folder that is not yours: work ONLY in the `k1688-s1` worktree
(it exists, with its `node_modules` junction; never `npm install`). Probe tools in `.claude/probes/K1688/s2/`.
No other agent runs now. Keep your diff narrow and say which functions you changed. Read code ONLY through
the shell (Select-String, Get-Content ranges of at most 80 lines, long output to a file); the Read tool only
on the exact file just before an Edit, and for images. Real-time Chrome only (never `--virtual-time-budget`);
look shots pass `&snd=none` and wait for `__knotGf.stats.passes > 0`; every timing and pixel-exact capture
under the perf lock (`scripts/perf_lock.ps1`); ports 5870 to 5874; refuse a busy port and check the listener
is your build; throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your
servers and Chromes and delete your preview build directories under `$env:TEMP` before you stop. **Never `git
worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit WIP
at every milestone, the first within 30 minutes, and after any compaction, with a short
`.claude/probes/K1688/s2/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not
move gf's border strokes toward the old renderer's, and do not use the old renderer's strokes as a bar.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here (copy this brief into the
branch if it is not there), commit, and report as under Done report.
