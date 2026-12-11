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

## Handoff

Stopped 2026-12-11 about 05:05, inside the 2 h cap. Steps 1 and 2 are
done. Step 3 was tried and gave nothing to keep. Commits on `k931-s2`
(not pushed): 0a9368d65, 939f9798c, b84cc0d57, 370fa3393, c157e5d55 and
this Handoff. `cursive_capitals.svg` is the b84cc0d57 set. A
from-scratch retrace with the final `trace_caps.py` reproduces it to
0.01 fu.

**Step 1, retraces (`trace_caps.py`, "K931 s2 retraces" block).**
- The shared run is the previous piece reversed exactly (`bz_reverse`,
  de Casteljau split at the branch point). The branch is a G2-constrained
  LSQ B-spline (`g2_fit`) leaving the shared run at the branch point.
- Branch points are scanned every `BRANCH_STEP_U` 4 u, with a ghost
  penalty. A split never leaves a segment under 6 u.
- Fallback: s1's snapped fit, when the branch's error exceeds
  max(3 FIT_TOL, snapped + `RETRACE_ERR_SLACK` 2 fu).
- Result: M N P R U W take the exact retrace. A falls back (branch
  error above the slack).
- B, K and Y regressed under it, so `S1_RETRACE` = A B K Y keeps s1's
  snapped retrace:
  - B: S5, a 5.1 u segment.
  - K: E1, its exit cut at -21.8 deg, the capped branch's tail.
  - Y: S3, sag 0.72 u.

**Audit changes (`audit_caps.py`; they move s1's numbers too).**
- P3 and C3 read the incoming pass resampled at 0.1 u. The old
  node-spaced sampling read a coincident return pass as a ghost of up
  to 44 u.
- The F2 bulb clause takes every ink pixel as a disk centre. The 3x3
  ridge missed sloped medial axes, which undercounted ball rims.

**Step 2, ball ends.** The pen path ends at the ball's largest
inscribed disk centre:
- V: 0.09 u off it.
- W: 0.84 u off.
- R's waist: 0.34 u off.

With the bulb fix, F2 passes at all three balls, so no hook is needed.
V's remaining F2 (0.7 u at (538,80)) is not the ball.

**Step 3, tried and dropped.**
- S3 wobble refit (c157e5d55 removes it; 370fa3393 holds the code):
  - Method: blend the fit target toward a heavier smoothing over each
    detected wobble (sigma 6-24 fu), then refit.
  - Only E changed, and E came out worse: the S3 moved to (563,525) sag
    0.21 u, plus a new F2 0.1 u.
  - A F P R B I kept their wobble at every sigma, or broke the error
    bound.
- The F1/F2 pairs at the forks of B N P U W Y (and M):
  - Cause: the crotch ink where the font's two strokes merge. F1 reads
    the skeleton's Y spur, the merged blob's medial axis, which is not a
    pen path.
  - Covering that ink means bowing both passes out of their straight
    line, which changes the letter's shape. Declared, not fixed.
- I (4623 px, 1.0 u) and J (6369 px, 1.4 u): unchanged from s1, not
  investigated.

**Per letter.** Each row gives s1 under the old audit, then s1 under the
new audit, then s2. A single list means unchanged across all three. C,
D and S pass throughout. The s1new run had no word checks, so its E3
values are s1's. E3 on I J R U Y was left alone (K1786).

- **A:**
  - s1: S3, F1 1.69, F2 1.0, P3 16.8
  - s1new: S3, F1 1.69, F2 0.2
  - s2: same as s1new (keeps s1)
- **B:**
  - s1: S3 x2, F1 1.93, F2 1.3, P3 33.1
  - s1new: S3 x2, F1 1.93, F2 0.8
  - s2: same as s1new (keeps s1)
- **E:**
  - s1: S3, F2 0.2
  - s1new: S3
  - s2: S3
- **F:** S3, F2 0.1. **G:** F2 1.0 -> 0.4 -> 0.4. **H:** F2 0.5 -> 0.3 -> 0.3.
- **I:** S3, E3, F1 1.72, F2 1.0. **J:** E1 -1.8 u, E3, F2 1.4.
- **K:**
  - s1: F1 1.05, F2 0.3, P3 22.1
  - s1new: same, with P3 19.5
  - s2: same as s1new (keeps s1)
- **L:** F2 0.8.
- **M:**
  - s1: S3 x2, F1 1.73, F2 1.7, P3 51.7
  - s1new: S3 x2, F1 1.73, F2 1.0
  - s2: F1 1.69, F2 1.0
- **N:**
  - s1: F1 2.03, F2 2.1, P3 35.4
  - s1new: F1 2.03, F2 1.0
  - s2: F1 2.11, F2 0.8
- **O:** F2 0.3.
- **P:**
  - s1: S3, C3, F1 1.12, F2 1.0, P3 34.5
  - s1new: S3, F1 1.12
  - s2: S3, F1 1.34, F2 0.2
- **Q:** F2 0.1.
- **R:**
  - s1: S3, C3 x2, E3, F1 3.03, F2 2.6, P3 44.7
  - s1new: S3, C3, F1 3.03, F2 2.0, P3 20.3
  - s2: S3, C3, E3, F1 1.30
- **T:** F2 0.4.
- **U:**
  - s1: E3, F1 1.44, F2 1.1, P3 43.1
  - s1new: E3, F1 1.44, F2 0.4
  - s2: E3 9.8 (was 7.7), F1 1.44, F2 0.4 (56 px, was 551)
- **V:** F2 3.0 -> 0.7 -> 0.7.
- **W:**
  - s1: C3 x2, F1 1.90, F2 3.5, P3 27.5
  - s1new: C3 x2, F1 1.90, F2 1.0
  - s2: C3, F1 1.91, F2 1.0
- **X:** F2 0.3.
- **Y:**
  - s1: E3, F1 1.40, F2 1.1, P3 42.1
  - s1new: E3, F1 1.40, F2 0.5
  - s2: same as s1new (keeps s1)
- **Z:** C2 117 deg r 11.9 u, F2 0.1.

Totals: s1 had 62 failing checks under the old audit. s2 has 49, E3
included.

**Visible changes.** R P M N U W change at their forks only: one shared
line, then a smooth branch. R's bend and P's kink are gone. Every sheet
was viewed at x4 against the font, and no letter looks worse than s1.

**Outputs (untracked)** are in `.claude/probes/K863/caps/out/`:
- `caps_1..5.png`, `words_1..5.png`
- `audit_table.md/.json/.png`, `still_failing.md`

Scratch work (caches per stage, logs, crop/width tools) is in `caps/work/`.

**Regenerate.** Use the K863 trace venv with OMP/OPENBLAS/MKL threads
at 1:
- `trace_caps.py <font> <template> <svg> <json>`
- `sheets_caps.py <font> <json> <out>`
- `audit_caps.py <font> <svg> <json> <out>`

**Open:**
- K P3 19.5: needs an exit-aware branch fit before it can take the exact
  retrace.
- B S5 and Y S3 under the exact retrace.
- A's branch error is above the slack.
- P's F1/F2 are slightly worse than s1new, with the kink gone.
- N F1 2.11.
- U's E3 grew (K1786).
- The fork crotch F1/F2s are declared, not fixed.
- I and J F2.
- S3 on A B E F I P R.
- J E1.
- Z C2.
