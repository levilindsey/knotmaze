# K1733 s1 notes

Started 00:40. Builds: m = 7b1fc6fb3 (5945), d = 62d5d6fa0 (5946, branch k1733-dbg: master + dbg_patch.py, throwaway),
f = the fix on k1733-s1 (5947), b = 834d93173 before K1701 (5948). Profiles and stills under $env:TEMP\k1733.

## Step 1, found
A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`), 1600x900 DSF 2, ZOOM=1115,250,2,-80 (zoom 4.95): the hook is chains 40
and 62 crossing twice. Census x186 (over 40, under 62, device (2093,617) in the zoomed still) and x187 (over 62,
under 40, (2288,396)). The steps sit at about (2140,510) and (2335,497): the shadow is a crisp narrow band on one
half of the under thread and a wide soft one on the other, with a square bright step at the under's centreline.
Matches Levi's crop exactly (scratchpad gapw/z1_hook.png vs levi_crop.png).

## Step 2, cause (OBSERVED 01:54: debug still z1/A_4_d.png, gapw/z1_hook_m_d.png; views bit-equal)
At x186 the shadow's two halves are magenta (codes differ, left border, no fade) and blue (right border, fade);
at x187 cyan (right, no fade) and red (left, fade). Fix still (gapw/z1_hook_m_f.png): one soft width along both.

The shadow gap (K1688) is uGapSh * the gap's COVERAGE cut (lkGap's gA), whose margin and fade come from scA. Since
K1584 s4 each slot carries one code per under BORDER (left in sl.z, right in sl.x), and lkGap gives the pixel its own
side's code (side of the under tangent at its foot). Where the two codes differ (one border s12-clean: margin 1,
fade 0; the other the full cut) the shadow is crisp-narrow on one half and soft-wide on the other: the step.
dbg_patch.py tints the shadow by side and fade (red/blue: codes differ, left/right; magenta/cyan: same, no fade).

## Step 3, fix (commit 1842b636f, rebased on origin/master 631b82aea)
In lkGap, under uGapSh > 0 only, when the slot's two codes differ, scA = max of both borders' coverage scales (a
closed border counts as the 0.5/0.45 floors). sc (outline cut) and the background look are untouched; in the shadow
look g.x is discarded, so only the shadow moves. npm test (266 files) and npm run build green; no pin moved.

## Pending
run_all.ps1 (zoomed d, f; A_4/S7/L unzoomed m, d, f) and run_hist.ps1 (gfh=0, before K1701) wait on the lock
(K1734 held it from 01:20). Then census.py per link, sheets to gapw, pass time from the stills' gf.gpuMs.
