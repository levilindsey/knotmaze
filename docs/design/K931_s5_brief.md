# K931 s5: capital exits into a (and the other exits still off the gray)

Levi, 2026-12-11: "Orange exits from capital to next letter: sometimes
this is not a continuous curvature. The background gray always looks
good though. Can you match the gray better?" Stage 4 (Handoff in
`docs/design/K931_s4_brief.md` on branch `k931-s4`, adf32dc87) put the
exits into n on the gray. Seen on its sheets by the coordinator
(`exits_4.png`): the exits into a are not there. Jade's exit wiggles
below the gray (an S with a bump before the a), Kate's has a kink in its
last pen width at the a's top; stage 4 lists Xavi, McKay's Mc and Ka and
LaToya the same (0.6-1.7 pen below the gray's centreline), Iris 0.70,
Ruby 0.49, Jn 0.36, Yn 0.42, and Elle's bend into the l.

## This stage

In worktree `.claude/worktrees/k931-s3`: `git checkout -b k931-s5` from
`k931-s4`.

1. Find why the exits into a miss: stage 4 suspects the a's stored entry
   angle (about 69 degrees) is steeper than the font's own approach. Test
   it (the gray centreline's heading where the exit meets the a, against
   the stored entry heading and point), and the same for every lowercase
   letter a capital exits into, not only a.
2. Fix it at the cause: the exit arrives where and how the gray arrives
   (the arrival point and heading taken from the gray's own centreline
   before the ink merges), or the lowercase letter's entry record is
   corrected, whichever the measurement says; the rule stays one rule for
   every pair. No wiggle: an exit's curvature changes sign at most once,
   and stays under stage 4's rate limit.
3. Measure every capital exit as stage 4 did (distance from the gray,
   jumps, curvature rate, sign changes) for the stage 3 set of pairs and
   words plus every capital into a, e, i, o, u, l, r; table before
   (stage 4) and after.
4. Sheets in stage 4's exit format (stage 4 left, stage 5 right, gray
   behind, enlarged), and the words at the app's size. View every sheet
   yourself; list each exit that still leaves the gray's band or still
   wiggles or kinks, plainly.

Entries are not this stage: leave stage 4's entry turns as they are.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
  No `src/` change. Work only in that worktree; never write in the main
  checkout or other worktrees. No timing, so no perf lock; keep CPU use
  modest.
- Stop when every exit lies within the gray's band without a wiggle or
  kink, or at 2 h wall clock (`Get-Date` now and at each milestone). Then
  commit, append a `## Handoff` here and report: the table, the cause,
  what is left, absolute paths of the 4-6 best sheets, a `Ledger items`
  list and the handle fields.
