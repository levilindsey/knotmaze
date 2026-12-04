# K1688 stage 2: look c becomes the shadow gap, the default moves to shadow

Look work, rp=gf. Continue on branch `k1688-s1` in its worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1688-s1` (last commit 6c49612ae). Read first: the
`## Handoff` of `docs/design/K1688_s1_brief.md` on that branch and `.claude/probes/K1688/s1/notes.md`; its
tools (cap18, diff18, sheet18, passms, glchk) are yours.

## What Levi said

2026-12-02: "ideally we'd probably have gaps render as black/shadow, rather than actually omit the thread to
reveal the background. Maybe could we have a param to toggle that treatment unless that's going to be
expensive)? Let's default to black/shadow". 2026-12-03, on stage 1's page (today, a, b, c): "K1688 C".

Look c: the under thread's fill and borders both stay drawn in the gap, and a soft dark shadow of about half
strength (0.45) falls across both. Stage 1's c pictures are the approved look: the bar for this stage.

## This stage

1. **The dotted light line.** In stage 1's build a dotted light line runs along the over thread's edge where
   the shadow meets it (clear in a and b, faint in c; A_4 twist near (850,678), rows 1, 4 and 6 of stage 1's
   page). Find its cause from a debug capture (observed and inferred apart), and fix it for c. Nothing else
   of c's look moves: outside a 3 px band along the over thread's edges, c after the fix is c before it.
2. **One shadow look.** Remove the probe-only `gsv` option and variants a and b; `gapLook=shadow` draws c.
3. **The default moves to `shadow`** (`PARAM_DEFAULTS`). `gapLook=background` stays 0 px against master on
   A_3, A_4, D_1 and L (same frozen state). Re-freeze what the default moves (the golden dailies, the codec
   and K87 pins if they move) and name each in the commit message. **The physics goldens
   (`test/physics/byte_identity.test.ts`) must not move: if they do, stop and report, do not re-freeze them.**
4. **The other renderer.** Say plainly what `gapLook` does when rp is not gf (nothing, or what). Do not build
   the shadow there.
5. A page (`.claude/probes/K1688/s2/out/page/index.html`, untracked): stage 1's seven places plus K1649's link
   D at (730,460) (`?196lh5l`), a row each: master's gaps, stage 1's c, this stage's c, at x3 and x8, and for
   the dotted line a x8 crop of each of the three places it showed. View every picture yourself.
6. Cost: gf pass time on A_4 and L, background vs shadow, under the perf lock, desktop only.
7. **Done:** the dotted line is gone at the three places and nowhere new appears (a scan of all eight
   captures for the pattern, method stated); points 2 to 4 hold; a link with `gsh=background` round-trips and
   a bare design link draws shadow; a same-build pair is 0 px; `npm test`, `npm run build` green.

## Done report

Verdict first: ready to land, yes or no. The line's cause in two sentences, the fix in two, what was
re-frozen, the cost numbers, the page's path, tests, what is left. Then a `Ledger items` list and the handle
fields.

## How to work

`Get-Date` first. PowerShell. You start in a folder that is not yours: work ONLY in the `k1688-s1` worktree
(it exists, with its `node_modules` junction; never `npm install`). Probe tools in `.claude/probes/K1688/s2/`.
No other agent runs now. Keep your diff narrow and say which functions you changed. Read code ONLY through
the shell (Select-String, Get-Content ranges of at most 80 lines, long output to a file); the Read tool only
on the exact file just before an Edit, and for images. Real-time Chrome only (never `--virtual-time-budget`);
look shots pass `&snd=none` and wait for `__knotGf.stats.passes > 0`; every timing and pixel-exact capture
under the perf lock (`scripts/perf_lock.ps1`); ports 5870 to 5874; refuse a busy port and check the listener
is your build; throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your
servers and Chromes and delete your preview build directories under `$env:TEMP` before you stop. **Never `git
worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit WIP
at every milestone, the first within 30 minutes, and after any compaction, with a short
`.claude/probes/K1688/s2/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not
move gf's border strokes toward the old renderer's, and do not use the old renderer's strokes as a bar.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here (copy this brief into the
branch if it is not there), commit, and report as under Done report.

## Handoff

Stage 2 done 2026-12-03 12:20 (agent af52b1a9, which took over from an agent that died at 11:47 with the
work committed through 0535092ed). Branch `k1688-s1` (worktree `.claude/worktrees/k1688-s1`), on
6f3c891cb; master has had only ledger commits since then. Notes: `.claude/probes/K1688/s2/notes.md`.

- **The line's cause** (observed in a readback of the packed target, 37b818677). In the border look a
  thread's interior is clear, so under shadow the composite's black underlay (1 - o.a) * sh * cov is the
  whole shadow. At the over's outer edge the stroke's alpha is below the over's coverage, so the part of the
  pixel the stroke leaves gets the underlay at sh(1 - aS) on fringe pixels and 0 on pixels labelled as the
  over. The background shows through in specks, and lkCut's `inner` term eases the beneath-shadow too.
- **The fix** (86b42dc5a). Lane w carries the paint's darkening (lkSh, as before), the beneath-shadow (lkShB)
  and a flag for within an aa of an over's edge above a gap (lkShE). On flagged pixels the composite's
  border-look underlay takes the largest lkShB of the 3x3 neighbours. The fill look is unchanged.
  Variants a and b and `gsv` are gone; `gsh=shadow` draws c.
- **Default** `gapLook: "shadow"` (c7eaf32b2). Only url_codec's defaults row moved. The golden dailies, the
  codec pin, K87 and the physics goldens did not move, since gapLook is in the daily's exempt set from stage 1.
- **Checks** (run2.ps1, one perf-lock hold; chk2.py; captures pinned to master's view and physics hash):
  - `gsh=background` against master is 0 px on A_3, A_4, D_1, L and K, with the same hashes and views.
  - The same-build pair (cr against c) is 0 px on A_4 and K.
  - c after the fix against stage 1's c:
    - Pixels moved: A_3 10081, A_4 10444, D_1 6724, L and K 0 (the fill look is untouched).
    - Every moved pixel got darker.
    - Outside a 3 px band along the over's edges: A_3 7 px, A_4 17, D_1 0. Viewed, they sit 3 to 5 px from
      an over's edge where it meets the under drawn in the gap, or fill a solid light line (A_3 869,600).
- **Scan for the pattern.** An edge pixel is 4-adjacent to a pixel master draws as a stroke (gray below 70)
  and is not one itself. A speck is an edge pixel 12 or more levels lighter than the edge pixels on both
  sides of it along one of 4 axes, within 2 px of the shadow region.
  - Counts, master / stage 1 c / c: A_3 98 / 691 / 144, A_4 105 / 800 / 158, D_1 88 / 532 / 133.
  - Specks in runs (another within 3 px): stage 1 53 / 57 / 27, c 0 / 0 / 0.
  - c's remaining specks were viewed: single pixels at stroke staircase corners, as in master's.
  - The scan cannot see the fill look (L, K). There c equals stage 1's c, and K's crossings show no line at x9.
  - At the three places, the dotted line is gone in c (page dot crops).
- **Point 4.** Off gf, gapLook does nothing. panel_wiring.ts writes `renderer.gapLook`, but
  RibbonRenderer only declares it (ribbon_renderer.ts:908) and never reads it. gf_app.ts:577 and :1323 are
  the only readers, and rp=sdf never reads it. Off gf, gaps always cut to the background.
- **Links** (rt.ts). `?196lh5l` reads shadow. `?196lh5l&gsh=background` writes `?196lh5l.FIAhy`, which reads
  background.
- **Cost** (passms.mjs, desktop, under the perf lock, 2 rounds each, background against shadow):
  - A_4: gf pass p50 9.74 / 8.25 against 8.26 / 8.94 ms, composite p50 0.102 / 0.107 against
    0.117 / 0.118 ms.
  - L: gf pass p50 11.68 / 11.17 against 11.54 / 11.59 ms, composite 0.132 / 0.136 against 0.147 / 0.152 ms.
  - The pass difference is inside round-to-round noise. The composite costs about 0.015 ms more.
- **Tests:** npm test green (261 files, 3291 tests, byte_identity unchanged), npm run build green.
- **Page** (untracked): `.claude/probes/K1688/s2/out/page/index.html`. It has the eight places at x3 and x8
  (master, stage 1 c, this stage's c) and the three dotted-line places at x8. Every picture was viewed.
  Row 8 is K1649's (730,460) in CSS px, which is (1460,920) in the device-scale-2 capture.
- **Left:** Levi's look at the page, then landing the branch (ff or cherry-pick onto master; it postdates
  K1493's rewrite).
