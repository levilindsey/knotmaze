# K931 s2: capitals, the branch retraces and ball ends

Stage 1 (docs/design/K931_s1_brief.md, Handoff; rules in
docs/design/cursive_audit.md; tools and `cursive_capitals.svg` in
`.claude/probes/K863/caps/`) traced all 26 capitals. 62 audit checks
still fail (`out/still_failing.md`, regenerate with the audit tool). Levi
is reviewing the stage 1 sheets; this stage fixes what the audit already
names, and changes no letter's overall shape.

Capitals DO take an entry (Levi 2026-10-27, `K863_trace.md` "Capitals,
later"); stage 1's entry modes stand.

## This stage

1. Branch retraces on A B K M N P R U W Y (R and P first): where the pen
   goes back along a stroke and branches off, make the return pass lie
   exactly on the first pass for the shared run, then leave it by a
   smooth branch. Goal: P3 within its 15 u bound and the F1/F2 misses at
   the branch gone, no bend on R, no kink on P.
2. Ball ends (V and W top-left, R's waist): a centreline cannot cover a
   ball. Decide by the audit rules how the pen path ends there (for
   example a short hook the stroke width fills) so F2 passes or is
   declared with its reason; do not add a new stroke kind to the format.
3. The small F2 overs (0.1-1.7 u) and S3 wiggles, letter by letter, as
   far as the cap allows. C, D and S pass today and must still pass.
4. Leave E3 on I J R U Y alone (it is the lowercase build's placement,
   filed as K1786).

Re-run the audit and regenerate `caps_1..5.png`, `words_1..5.png` and the
table. View every sheet yourself at x4 against the font before reporting:
a check passing is not a letter looking right, and a letter that looks
worse than stage 1's is reverted to stage 1's.

## Rules

- Branch `k931-s2` in its own worktree off origin/master. PowerShell
  only. Tools tracked with `git add -f`, outputs untracked. Nothing in
  `src/`. Commit WIP at every milestone; never push; never edit
  LEDGER.md.
- Stop when steps 1-3 are done or at 2 h wall clock (`Get-Date` now and
  at each milestone). Then commit, append a `## Handoff` here and report:
  per letter, checks failing before and after; which letters changed
  shape visibly and where; sheet paths; a `Ledger items` list and the
  handle fields.
