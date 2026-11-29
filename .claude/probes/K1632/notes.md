# K1632 s1 notes (WIP)

Old build 1a58a47ef (a547b40e0^), A_3, row 7 = j123 at device (1503.6, 983.7); captures in out/cap/old/A_3
(hash 2bd81e17). tables.ts / eval.ts / gf_glsl.ts are identical between that build and master fd553cee2.

## Row 7, observed (mirror, win1.mts window 1440..1540 x 885..985; chain map win_old_r7w_c.png, terms win_old_r7w_t.png)
- 84 runs top-left to bottom-right; 66 passes UNDER 84 at about (1500, 914) (84@32.98 over, 66@71.43 under), then
  runs on, still inside 84's tube, down into j123, where 53 (an end arm arcing in from the left) also meets.
- 53's upper border runs inside 84's left border with a ~1.8 px paper sliver; it ends in a fade at (1493, 940).
- 84's LEFT border stops in a round cap at (1502, 941) and resumes, faded, at (1521, 960): the hook is these two
  border ends together.
- In the gap (pix.mts at (1506,947), (1512,953), (1517,958)): no outline term wins (winKind 0), label 66;
  84@33.8-34.0 and 66@72.3-72.5 both have key depth z = 0.000, so the dome alone (-d zt/h) orders them: 66 (nearer
  its centreline) is in front at 84's edge, 84 in front at 66's edge, and neither border draws in the overlap.
- So the crossing's depth hat has run out (both passes about 0.8-1.0 past the pin) while the two ribbons still
  overlap: a shallow crossing whose overlap tail leads into a junction.
- j123 has no corner: 53 L 1.009 (cut by q303), 66- L 0.396 (cut by q457), 66+ L 0. The 53/66- pair needs V at
  about 1.007 on 66-; extArm gives 0.996. KEXT 2.5 would give a 0.49 h corner.

## Cause (reach.mts, observed in the mirror)
- 84's pin q687 (s 32.976, over 66) sits EXACTLY at the far end of a home interval on chain 84: a capped arm's home
  tail is `max(L, min(ahead, 4h))` (K1438), and `ahead` is the arc to the nearest pin ahead, so the tail ends at that
  crossing. pinClipDistances tested "inside the interval" with `<=`, so the pin counted as inside and BOTH its sides
  were clipped to win (0.658) though its overlap reach on the far side is 1.33. The hat ran out mid-overlap: both
  keys 0, the dome alone ordered the threads, no border drew -> the cap + neighbour border = the hook.

## Rule (tables.ts pinClipDistances, GF_PIN_END_EPS)
- A pin at an interval's far end (within 1e-9 of arc) is inside it only on the side facing the interval; its far side
  is measured on like any outside pin. Nested inside master's inside test, so no window shrinks (the first form,
  ahead of it, shrank A_4 q440's over window 0.800 -> 0.658).
- Mirror: row 7's q687 WR 0.658 -> 1.332; 84's left border runs through, the hook blob is gone.

## Finder (finder.mts cmp): a SITE = (pin, side) whose overlap reach r > win + 0.1h and whose key window W is cut
  more than 0.1h short of min(r, free arc to the nearest junction arm / home interval). Counts (m0 captures):
  A_3 149 -> 0, A_4 170 -> 0, A_6 163 -> 0, L 0 -> 0; windows grown 158 / 176 / 169 / 0, shrunk 0.
- Re-based on the warm m1 captures (m0's cold-load hash did not repeat): A_3 148 -> 0 (156 grown), A_4 170 -> 0 (176),
  A_6 163 -> 0 (169), L 0 -> 0; shrunk 0 everywhere.

## Pixels (cap.ps1, one capture session, master fd553cee2 on 5761, stage 03bbfd731 on 5762; diffplace.py)
- Floor m1 vs m2 (master twice): 0 px on all four mazes.
- m1 vs s1: A_3 291 px, A_4 22, A_6 137, L 0; away from the found places 0 on every maze. Most found sites change no
  pixel: the dome already orders the threads right there; the visible ones are a few per maze.
- Ink removed anywhere: only A_4 q48 (1075,1437), 12 px: one column of a stroke's inner edge 20 -> 112 grey over ~8 px
  (the CPU mirror shows no change there; the GPU difference is unexplained). Not visible at x3.

## Pages (viewed)
- out/page_levi.png: row 7 old | old+fix, A_6 q214, A_3 q478, A_4 q48 (the one place that lost ink).
- out/page_r7.png, page_A_3a.png, page_A_3b.png, page_A46.png: the rest.

## Perf (perf.ps1 under scripts/perf_lock.ps1, A_4, M S M S, 30 s each)
- gwMs p50 M 21.6 / 21.8, S 22.0 / 21.8 (+0.9%); builds (gwMs n) M 807 / 797, S 797 / 806 (-0.06%); no context loss.
