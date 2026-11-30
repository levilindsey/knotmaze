# K1635 stage 2: the grey hairline where a narrow wedge fades (rp=gf)

## Levi

The soft fade at crossings (K1604 stage 16) is his approved look. Its fault he named: a grey dashed hairline
left beside a thread. Binding looks: never remove a thread's border; never trade a hook for a point; the under
pass keeps its width and its heading; tight turns keep today's ball; do not use the old renderer as a bar.

## Known (stage 1, observed; Handoff in `K1635_s1_brief.md`, tools `.claude/probes/K1635/`, pages untracked
in the k1635-s1 worktree's `.claude/probes/K1635/out/v/`)

- The hairline is the K1604 inherited window (`gf_inherit.ts` rows, `lkInhAt` inside `lkGap` in `gf_look.ts`):
  where the end thread beside a crossing keeps only a narrow wedge of ink, the window's fade across the
  thread's width leaves a thin grey line where the wedge was: A_5 (1186,505), A_5 (974,1215) (page1 row 2,
  page4). With the window off the wedge returns as a hard ragged block, so "window off" is not the fix.
- Where the piece is wide, the same fade is the gradual fade Levi chose (the recount's 137 "smudges"): leave.
- Not the window: A_3 (1762,971), a grey line 46 px from junction j143 where chain 74 ends on chain 66,
  unchanged with the window, the far term or the taper off. Untested candidate: the junction corner's ring
  ink takes its own chain's label where no thread piece labels the pixel, and that path sets `lkKb = BIG`, so
  no gap cut applies. Switches `p7` (`p_ownink0.json`) and `p5` are prepared and not yet run.
- A_6 (2138,1651): a 5 px spur at a faded hook tip, not the window. Not this stage.

## This stage

1. A general rule in `src/render/gpu_field/` for the narrow wedge: where the end thread's remaining ink beside
   the cut is narrower than the fade's own width, it does not fade into a line; it ends (stage 1's candidate:
   cut it whole below `uLkF*max(sinT,0.2)`). You own the technique. Wide pieces keep today's fade pixel for
   pixel. No `discard` inside a value-returning GLSL function; the bake stays split.
2. A_3 (1762,971): run p7 and p5, find the term, and fix it only if the fix is a general rule of the same
   size; otherwise report the cause.
3. **Done:** stage 1's finder (b) at 0 window hits on A_3..A_6, the two A_5 places clean in close crops;
   pixels changed against master only at narrow-wedge places (list them; real captures, floor first: master
   against master 0 px); no border lost anywhere (K1604's lost-border finder if it still runs, else by eye
   on every changed place); `gwMs` p50 and builds per 30 s on A_4 within 3% of master (perf lock); `npm
   test`, `npm run build` green; one page for Levi of at most 4 rows, viewed by you, `master | stage 2`,
   medium x3 and close x8, including any place that got worse; further pages for the rest.

## Done report

Verdict first: ready to land, yes or no. The rule in three sentences, the counts, every changed place with a
one-line reading, the page paths, numbers, tests, what is left. Then a `Ledger items` list and handle fields.

## How to work

`Get-Date` first. PowerShell. Work in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1635-s1` on a new branch `k1635-s2` from
`origin/master` (stage 1's tools are on master). Write only inside it. Another agent (K1538, pluck tint) may
edit `src/render/gpu_field/`: keep your diff narrow and say which functions you changed. Read code through the
shell in line ranges; the Read tool only just before an Edit, and for images. Real-time Chrome only (never
`--virtual-time-budget`); timings under the perf lock (`scripts/perf_lock.ps1`; never delete another
owner's; other agents hold it for long stretches, so do pixel work first and timings last); ports 5780 to
5784; refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. **Never `git worktree
remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction: stop
`scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first within
30 minutes, and after any compaction (`git add -f` for probe tools, never their outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. Order of value: the wedge rule, its pixels and page, the cost, then A_3. On stopping:
commit WIP, append `## Handoff (stage 2)` here, commit, and report as under Done report.

## Handoff (stage 2)

Claude agent, 2026-11-30 01:58 to 03:15, branch `k1635-s2` in the k1635-s1 worktree, not pushed. **Not ready
to land**: Done fails on finder (b), on the named place A_5 (1186,505) and on three places that got worse.

**What is built (f49af00f9, variant B; `gf_look.ts` only: the global `lkWd`, `lkCut`, the new `lkWdg`, and
the inherited window's two loops in `lkGap`).** Only the inherited windows' outline cut changes (a new `gW`,
returned as `max(g, gW)`; coverage `gA` untouched). Per pixel, `lkWdg` measures how far E's outline band
reaches past the cut edge along the cut's own direction (g = unit p - O's foot): `reach = e + t`, t the distance
along g to the far side of E's band. `lkCut` multiplies kk by `clamp((reach - fw)/pxw + 1, 0, 1)`, so where
the band ends inside the fade the ink is cut whole; that factor is blended out by `smoothstep(0.2, 0.35,
|tu.g|)`, so it acts only where O's cut runs ALONG E (tu = E's tangent). It only ever adds cut. The shader
pins' flag line `if (iF) lkInhAt(cU, qU, p, tu);` is kept verbatim. Variant A (f165a764f, no heading gate) cut
oblique ends too and was replaced.

**Pixels** (border look `gf_b2.png`, stage 1's pinned captures, `cap.ps1` via `s2cap.ps1`; floor first: master
m1 against master m2 0 px on A_3..A_6). Stage 2 (`out/s2`) against m1, `python places.py m1 s2`: A_3 54 px at
2 places, A_4 281 at 7, A_5 286 at 10, A_6 166 at 6; 787 px at 25 places, every one lighter (cut only).
Read at x3 and x8 on the pages (all viewed):
- Named: A_5 (974,1215) the hairline is gone, a 3 px grey speck stays at its old tip; A_5 (1186,505) the
  hairline is KEPT (5 px lighter).
- Worse: A_4 (1919,987) a parallel run of E's outline is cut to a grey wash over ~20 px (finder (b)'s new hit
  (1924,983)); A_5 (1333,199) the fade now steps (a pale piece, a notch, then the dark); A_6 (1279,1149) the
  long fade ends in a square grey block.
- Mixed: A_4 (1776,1572) lighter, but a pale ghost line with a kink stays.
- Better with a leftover: A_5 (1938,1080) and A_5 (989,401) line gone, a dot left; A_3 (920,1156) end
  shorter, a speck at the old tip.
- Cleaner or shorter end, no defect seen: A_5 (1916,814), (905,1486), (2082,429), (1661,826), (1768,1003);
  A_4 (1316,1167), (1255,569), (2111,704); A_3 (1855,1532); A_6 (956,885), (1415,1223), (1331,901),
  (1696,845); 1-3 px, nothing visible: A_4 (905,396), (2275,1090), A_6 (1778,962). These are narrow by the
  rule's own measure (reach under fw), but most read as the gradual fade Levi approved, made shorter: so the
  rule also touches the approved look, not only hairlines.
- Borders, by eye on every changed place (K1604's lost-border finder not run): none removed outright, but at
  A_4 (1919,987) ~20 px of an end thread's outline goes grey, which fails "never remove a thread's border".
Finder (b): A_5 (1186,505) kept, A_4 (1924,983) new, A_3 (1762,971) kept (not a window hit). Finder (a)'s
hits on A_6 are unchanged.

**Why B misses** (mirror `wdg.py`, a polyline check, not bit-exact): at A_5 (1186,505) O (chain 44) runs
nearly parallel to E (chain 24): |tu.g| 0.10-0.22, so the rule is on, but reach is 0.13-0.20 against fw 0.113,
so its factor is 1 and the grey is the fade itself running ACROSS the band's width (cut 0.46-0.90 over a 1-2 px
strip). Where reach is close to fw (A_4 1919: ~0.12 against 0.137) the factor is 0.2-0.5 over many pixels: a
wash. The specks sit where the heading gate (0.2-0.35) turns the factor off near the old tip (inferred, not
mirrored). So a reach-against-fw ramp cannot be the rule: along a parallel run reach changes slowly, and any
ramp in it spans many pixels.

**Next rule to try (untested):** where O's cut runs along E (|tu.g| < 0.2), take the fade along E (by arc
from where the window starts, as the oblique case reads), not across the band, so the band is either kept or
cut at a hard edge; or cut the band whole when its full-ink remainder past the fade is under ~2 px, with a
hard step, and check every parallel run. Judge it in the mirror at A_5 1186, 974, 1938, A_4 1919 and A_6 1279
before any capture.

**A_3 (1762,971), not fixed.** Stage 1's candidate is refuted: p7 (`p_ownink0.json`, the corner ring's own
label) changed 13 px on A_3, none at the place; p5 changed 648 px, 3 at the place, and the hit stays. The grey
lies at d(c66) 0.31-0.40 and d(c74) 0.40-0.50, where c74 ends on c66 46 px from j143: likely a narrow wedge in
the plain (non-inherited) gap cut (inferred). A rule there is a second rule, not this one.

**Cost** (A_4 perf link, `perf_s2.ps1` under `scripts/perf_lock.ps1`, M = master build, B = f49af00f9, 30 s
each, alternated, 5 pairs): pair 3 ran while another agent's vitest loaded the machine (both builds 40-43 ms,
503-558 builds) and is left out. The other four: gwMs p50 M 21.7 / 22.5 / 22.4 / 22.2 (mean 22.2), B 22.8 / 22.7 /
22.3 / 22.7 (mean 22.6), +1.9%; builds per 30 s M 809 / 779 / 783 / 790 (mean 790), B 757 / 779 / 788 / 789 (mean
778), -1.5%. Within 3% on the means, but pair 1 alone read +5.1% / -6.4% while tablesMs, code the branch does not
touch, moved 16.3 to 18.4 in it: one pair's noise is as large as the bar. No context lost. JSON `out/gw_s2_*.json`,
`out/gw_s2c_*.json`; logs `out/perf_s2*_run.log`.

**Tests:** on f49af00f9's code, unloaded: `npm test` green (255 files, 3249 tests, 233 s, `out/npm_test_s2.log`),
`npm run build` green (`out/npm_build_s2.log`). An earlier run under load timed out 3 tests (k895 phone_pass,
paint_fx's reveal mask, corner_continuity (B)); all pass unloaded.

**Tools** (`.claude/probes/K1635/`, outputs untracked in `out/`): `wdg.py` (the rule's terms per pixel),
`places.py` (changed places per maze), `page.py` (rows of x3 + x8 crops), `s2cap.ps1` + `cap.ps1`
(captures; a cold profile on a new build takes ~15 min and can loop on hash mismatches: kill it and re-run
`cap.ps1` per maze on a warmed profile, ~75 s), `perf_s2.ps1` (`-Tag`, `-Rounds`). Pages:
`out/v/s2_page1.png` (Levi's: the two named places and two of the worse), `s2_page2.png` (the third worse,
the mixed, two leftovers) to `s2_page7.png`. Captures: `out/m1`, `out/m2`, `out/s2`, per maze.
