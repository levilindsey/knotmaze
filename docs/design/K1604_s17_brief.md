# K1604 stage 17: one gap at a tight twist, at the real self-crossing only

Look fix, rp=gf. `src/render/gpu_field/` (the gap and inherited-window code in `gf_look.ts` and the tables that
feed it). Read first: the `## Handoff` of `docs/design/K1604_s16_brief.md` and `.claude/probes/K1604/s16/`
(its capture, diff and page tools are yours to reuse).

## What Levi said (2026-12-02, on the picture of A_3 (1042,1527), "master | stage 16")

"In the second row, stage 16 looks more wrong than master, and that's because we're showing this gap fade at a
bogus location--for tight turns like this, we shouldn't consider any portion of the thread as being above any
other portion _except_ for where the thread actually crossing under itself. It looks to me like we're trying to
draw two gaps at this twist, and we should only be drawing one of them."

He saw no difference in the picture's other two rows (A_3 (870,704), A_4 (1950,1287)): leave them.

## Known

- At A_3 (1042,1527) a thread makes a tight hook. Today's master (stage 16's gradual fade) draws a fading gap on
  the stroke at the upper left of the hook AND a second cut at the hook's tip (a grey smudge where the look
  before stage 16 drew a 26 px dark curl).
- Not established: which of the two is the diagram's real self-crossing (the thread passing under itself), and
  where the other cut comes from (an inherited window naming the thread's own chain as the over pass, a far-term
  cut, a corner label, a depth read on the same chain near the turn). Find out from the scene and a debug
  capture before changing anything.

## This stage

1. Diagnose at A_3 (1042,1527): list the crossings of the diagram near the hook (is there one whose two passes
   are the same chain, and where), and for each of the two cuts the code path and table entry that produces it.
   Observed and inferred kept apart.
2. The rule to build: a part of a thread counts as over or under another part of the SAME thread only at a real
   self-crossing of the diagram. A gap or fade that the same chain causes on itself anywhere else is not drawn.
   You own the technique. Never remove a thread's border elsewhere; the under pass at the real crossing keeps
   its width and heading; tight turns keep today's ball (K1572).
3. Every place the rule changes, on mazes A_3, A_4, A_5, A_6, A_7, A_a, A_c, A_d (the K1604 s16 set; add L and
   D's mazes if the tools take them): changed px per maze (threshold 8 levels) and a page with one row per
   changed place (before x3 and x8, after x3 and x8), A_3 (1042,1527) first. Places where two DIFFERENT threads
   cross must not change: any that does is a miss to fix or report.
4. **Done:** A_3 (1042,1527) draws one gap, at the real self-crossing; the page exists and you have viewed every
   row; a same-build capture pair differs by 0 px; `npm test`, `npm run build` green; one gap-window timing on
   A_4 before and after under the perf lock.

## Done report

Verdict first: ready to show Levi, yes or no. The cause in two sentences, the change in three, the changed
places with counts, the page's path, tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1604-s17` (`git worktree add -b k1604-s17 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1604/s17/`. No other agent runs now. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**The disk is nearly full (about 6 GB free): capture only the mazes listed, keep one before and one after set,
and delete your own preview build directories under `$env:TEMP` when done.**
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1604/s17/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not move gf's border strokes
toward the old renderer's, and do not use the old renderer's strokes as a bar.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

## Handoff

2026-12-02 12:22, Done holds (stage agent, branch `k1604-s17`, worktree `.claude/worktrees/k1604-s17`; nothing pushed).

- Cause: at A_3 (1042,1527) the second cut was crossing x182's inherited window (c43 over c43) on the bridge c23,
  which starts on x182's under pass at j58; its rows reach the over chain only at c23's OTHER end, j59, where c23
  joins c43 itself, so the window measured the thread against its own joint, not the over pass.
- Change (4d0c9fa15, `src/render/gpu_field/gf_inherit.ts` only: `gfInheritRows`, `GfInheritRowArm.own`, the
  `GfInheritRowCache` comment): at a self-crossing (O == U), a row of the inheriting arm E whose nearest point on O
  lies nearer, along O, to E's own joint to O than to the crossing's over point is out of reach. Two-thread
  crossings are untouched (a first version that also hit them was restricted, notes.md).
- Evidence: `.claude/probes/K1604/s17/notes.md` (holds 1-3, every row's reading). Pages (untracked output):
  `out/pages/master.html` (22 places on master's 19 mazes: A_3 A_4 A_5 A_6 A_7 A_a A_c A_d, D_1..D_a, L) and
  `out/pages/hook.html` (10 places on A_3, A_4 built without K1636, which moved A_3's maze off the hook after
  s16). 0 misses, every changed arm SELF, same-build repeats 0 px, A_4 gap window level, npm test and build green.
- Open for Levi: three places got LIGHTER (A_5 (1020,557), A_a (2114,922), A_d (2155,209)): with the dropped arm's
  zero window gone, the other self-crossing's under window cuts a bridge's end there; and the two "leave them"
  places changed slightly (A_3 (866,719) 7 px, A_4 (1956,1282) 12 px darker, their fades kept).
- Next: show Levi `hook.html` row 1 and `master.html`'s lighter rows; if he wants the lighter ones solid, the
  mirror (`gapmir17.mts`, env K17_OWN) reproduces them for a stage 18.
