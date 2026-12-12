# K931 s6: the stored records the capital exits still trip on

Stage 5 (Handoff in `docs/design/K931_s5_brief.md` on branch `k931-s5`,
80316d6c0) made every capital exit follow the font's connector with no
wiggle. What still leaves the gray all traces to stored records, not the
exit rule. Seen by the coordinator on `out/s5/new/exits_2.png`: Jen, Yen
and Zen keep a hump right after the capital (about 1 pen above the
connector over the first pens).

## This stage

Worktree `.claude/worktrees/k931-s3`: `git checkout -b k931-s6` from
`k931-s5`. One cause at a time, each measured before and after with
stage 5's table and sheets (stage 5 left, stage 6 right, gray behind):

1. **J / Y / Z's exit end** is 1.4-1.8 pen off the font's connector:
   move the capital model's exit end onto it (the capital's own tail
   keeps continuous curvature into the exit). Jen, Yen, Zen, Jade and
   every J/Y/Z pair.
2. **The e after C and E**: the font draws a different, higher e there
   (`e.ful.med_g_`); add that variant so Cen and Een follow the gray.
3. **The a's entry record** (point 0.37-0.69 pen off the connector,
   9-17 degrees steep): correct it toward the font's connectors and
   check every join into a, lowercase to lowercase too (sheets of a few
   lowercase words before and after: nothing accepted there may change
   visibly for the worse; list any that changes). Can, Ean.
4. **The l's first stroke after J/Y/Z** (0.16 pen outside the ink).
5. **The 13 joins the font makes and K863's exit rule blocks** (Ke, Qe,
   Re, Xe, Ji, Cu, Eu, Ju, Yu, Zu, Ea, Ya, Za): admit them under the new
   rule and put them in the table.
6. The measure stops counting the r's own top cusp as an exit jump.

Bar: every capital exit within the gray's band (0.1 pen outside the ink
at most), at most one curvature sign change, rate at or under
0.3/pen^2. View every sheet yourself, enlarged and at the app's size;
name each exit that still misses.

Entries are not this stage.

## Rules

- PowerShell only, absolute paths (in .NET file calls too). Work only in
  that worktree. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked
  under `out/s6/`. No `src/` change. No timing, so no perf lock; keep
  CPU use modest.
- Stop when the bar holds or at 2 h wall clock (`Get-Date` now and at
  each milestone). Then commit, append a `## Handoff` here and report:
  the table, what changed in which record, what is left, absolute paths
  of the 4-6 best sheets, a `Ledger items` list and the handle fields.
