# K931 s4: capitals' entries are curvature-continuous

Levi, 2026-12-11, after the computed-joins page (K1796): "Cursive
capitals: I guess all the lead-ins seem fine now as bar or whatever. No
matter what, a thread has to come from somewhere to enter the capital.
My main concern is to make it be continuous curvature."

Read as: the lead-in / entry strokes as stage 3 draws them are accepted
(the long diagonals and the arches included; he no longer asks to drop
or shorten them). The bar that remains is the thread's curvature: along
the whole path into, through the join and into the capital, the
curvature must be continuous. No corner (tangent jump), and no place
where the curvature jumps, e.g. a straight run meeting an arc, or two
arcs of different radius meeting.

Where things are: `docs/design/K931_procedural_joins.md` and the s3
Handoff (`docs/design/K931_s3_brief.md`) on branch `k931-s3` (worktree
`.claude/worktrees/k931-s3`; prototype `.claude/probes/K863/caps/
procjoin.py`, sheets under `.claude/probes/K863/caps/out/s3/`). K1797
lists s3's known rule faults.

## This stage

In that worktree: `git checkout -b k931-s4` from `k931-s3`.

1. **Measure.** For every capital's entry (word-initial, and after each
   lowercase exit class) and every capital's exit into a lowercase
   letter, and inside each capital's own outline where the entry meets
   the letter's first stroke: the tangent angle jump and the curvature
   jump at every piece boundary, and the largest curvature rate along
   the join (curvature in 1/pen-widths or 1/u, say which). A table per
   letter; a sheet that draws the path with a curvature comb so the
   jumps are visible. State the threshold you use for "continuous" at
   the thread's rendered width and why.
2. **Fix the rule, not the letters one by one**: the join construction
   produces G2 paths (for example clothoid or quintic blends matched in
   position, tangent and curvature at both ends, or a curvature-
   continuous spline through the join's constraints), keeping stage 3's
   accepted shapes as closely as that allows (same entry side, same
   arrival point on the letter, loops and arches where they were). Where
   a capital's own first stroke starts with a curvature the entry cannot
   meet without changing the letter (a stem that starts straight, a bowl
   that starts at full curvature), say so and show the smallest change
   to the letter's start that makes it continuous. Fold in K1797's
   faults where the same rule fixes them (the 0.02 pen misses, D's
   hairpin, O's entry over the bowl, I's hook); list those it does not.
3. **Sheets** in the s3 format, before (s3) beside after, with the
   curvature comb on both: every capital word-initial, the named pairs,
   the words (McKay, LaToya, LeBron, DeVos and s3's set), at the size the
   app draws them and enlarged. View every sheet yourself; list the
   places that still show a jump or a visibly changed shape.
4. Report: the before/after table (max tangent jump, max curvature jump
   per letter), the rule, what changed in shape and where, what is
   left, absolute paths of the sheets (pick the 4-6 that show the change
   best for Levi), a `Ledger items` list and the handle fields.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- No `src/` change: the app does not draw capitals yet (K1249, K1798).
- Stop when every join meets the threshold or at 2 h wall clock
  (`Get-Date` now and at each milestone). Then commit, append a
  `## Handoff` here and report.
