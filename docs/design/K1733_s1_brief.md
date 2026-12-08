# K1733 stage 1: a crossing's gap shadow is half wide, half skinny (rp=gf, gfh=1)

Levi, 2026-12-08, desktop Chrome, zoomed in on `https://levi.dev/knotmaze/?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`
(build c5ff00c23 or later), "Right side, 1/4 from the top. The 'gap' shadow is half wide, half skinny on both
threads in the center of the screenshot. This inconsistent width problem recurs around the maze". His
screenshot (2000 x 834; view it with the Read tool, do not commit it):
`C:\Users\lsl\AppData\Local\Temp\claude\C--Users-lsl-Repositories-knotmaze\09c7a672-a414-402a-97da-b3176839a2e5\scratchpad\gapw\levi_gap.png`.
The spots, in screenshot pixels: about (860, 600) and (1075, 590): where a thread passes under the hooked
thread in the middle, the soft shadow along the over thread's border is wide on one part of the crossing and
steps abruptly to a thin one, with a bright square-ended step where it changes. The gap's shadow should have
one width along the whole crossing (Levi's rules: gaps render as shadow by default; one gap at a tight
twist; never remove or thin a thread's border; the under pass keeps its width and heading).

## This stage

1. **Find it.** Desktop Chrome, the link above with `&snd=none`, at rest, gf drawing
   (`__knotGf.stats.passes > 0`), zoomed as in the screenshot (the maze's right side, a quarter from the
   top; match by the shape: a hook whose tip tucks under a rounded bend). Name the crossing and crop it x4.
   Then the census: every crossing of A_4, of seed 7 (`?7.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`) and of L
   (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) whose shadow width steps along the crossing: a sheet of crops
   and a count (measure the shadow's width along each crossing's over-border; list those with a step).
2. **Cause, observed:** which code draws each half (a debug colour per gap source/window in a throwaway
   build) and why the width differs. One sentence. Say whether it is there without `gfh=1`, and before
   K1701 (`scripts/preview.ps1 -Ref`).
3. **Fix it** if the cause is one rule. You own the technique. Another agent (K1456 S3) is restructuring
   gf's shader sources for compile time without changing pixels (`lkGap`, `layers()` in `gf_look.ts`,
   `gf_glsl.ts`): keep your change small and local, and `git fetch; git rebase origin/master` before your
   first src commit and before you stop.

**Checks:** master | fix at x4 for the named crossing, every listed one and every other changed crossing of
the three links (`PRELOAD=1`, page chrome masked, `&phw=0`); view each sheet. The step count before and
after. gf pass time at rest on A_4 (gfh=1) level with master.

**Done:** the named crossing and the listed ones show one shadow width along the crossing, borders whole, no
crossing worse; `npm test`, `npm run build` green; no physics golden re-frozen (name each pin moved). If the
cause is not one rule, or a fix makes another crossing worse, stop and report step 2's sentence and the
sheets: nothing lands.

## How to work, stop rule

As `docs/design/K1729_s1_brief.md` ("How to work" and "Stop rule", same rules, 2 h cap, same report shape),
with: worktree and branch `k1733-s1` from origin/master, probes in `.claude/probes/K1733/` (K1729's capture
tools: `git checkout k1729-s1 -- .claude/probes/K1729`), ports 5945 to 5949. Put the sheets Levi will be
shown in the `gapw` scratchpad folder above.
