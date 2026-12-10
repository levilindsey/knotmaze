# K863 o-tail stage: the word-end o's tail follows the bowl down before it leaves, then export the template

Levi, 2026-12-09, on the review sheet (`docs/design/K863_status.md`, numbers as there):
"1. Weird end o should have the segment sweep down further along the o border before sweeping up and
away. 2. Good 3. Current seems good 4-8. Current seems good". So J3NV stands everywhere except the o at a
word's end (so, photo), and after that fix iterating is done: the result is exported as the template he
hand-edits (his K928 plan).

Read `docs/design/K863_status.md` first (the kit, how to rebuild the sheet, problem 1's records), then
`docs/design/K863_cursive_j3n.md` only where you need it.

## This stage

1. **The o tail.** Today J3NV's word-end tail leaves the o's top just under the x-height line, dips a
   little and rises right, with a small notch where it parts from the bowl (status doc, problem 1). Wanted:
   the tail's stroke runs DOWN along the o's bowl (on its border, coincident with the bowl's right side)
   for a clear stretch, then sweeps up and away to the right in one smooth curve: no notch, no kink, no
   separate dip beside the bowl. How far down is yours to choose by the look: build three depths (parting
   from the bowl at roughly a quarter, a third and a half of the way down the x-height) as candidates
   beside J3NV, named `J3NW_a/b/c` under the kit's `work39/cand/`. Only the word-end o changes: every pair
   out of o into a letter, and every other letter, stays byte-identical to J3NV (prove it with the kit's
   checks and a diff of the 676 pairs' paths).
2. **The pick sheet.** One PNG, white ground: rows `so`, `photo`, `no`, `too`, `hello`; columns font |
   J3NV | a | b | c at the review sheet's scale, and under it the o's end zoomed x4 for each. Also one row
   at game size. Write it to the kit's `out39/K863_o_tail_pick.png`. Look at it yourself and say which
   depth you would pick and why, and name any candidate that has a notch, kink or flat spot.
3. **The template export.** For each candidate, export the full template SVG the way `out34/
   cursive_template.svg` was exported for v6.8 (same format, all 26 letters, the joins and the word-end
   tails), to `out39/cursive_template_<a|b|c>.svg`, and check each opens in Inkscape and round-trips
   through the pipeline's reader with 0 differences. Do not ship anything into `src/` or `public/`: the
   coordinator lands the picked one after Levi sees the sheet.

**Done:** the three candidates, the pick sheet, the three template SVGs, the proof that nothing but the
word-end o moved, and the kit's checks' results (name any that fail and whether J3NV failed it too).

## How to work

`Get-Date` first. PowerShell. The kit is untracked in the MAIN checkout
(`C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\trace\`): work there, in new `work39/` and
`out39/` folders only; never write the kit's cache or any earlier `work*/out*` folder, and never touch a
tracked file in the main checkout. For commits make your own worktree:
`git fetch -q; git worktree add -b k863-otail C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k863-otail origin/master`,
and commit there the tools you write (copied under `.claude/probes/K863/otail/`, `git add -f`, tools only,
never outputs) and this brief's handoff, the first commit within 30 minutes and then every 30 minutes.
No browser timing is needed; do not take the perf lock and do not run `npm test`.

Keep your context small: long output to a file, read at most 40 lines; never read an SVG, json or log
whole. Read code through the shell; the Read tool only before an Edit and for images. Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 45 lines:
the candidates and your pick, the sheet's path, the template paths, the identity proof, check results; then
`Ledger items` and the handle fields.
