# K1657 stage 2: the corner-pixel cause (tiles 6, 14) and stage 1's cost (rp=gf). Last stage without Levi.

## Levi

As stage 1's brief: "the problem cases to my eye are 6, 7, 14, 27, 62. We should fix these". Binding looks
unchanged. Two-stage stop: if this stage does not reach Done, what stands goes back to Levi with the page.

## Known (stage 1's handoff in `K1657_s1_brief.md`; branch `k1657-s1`, de1291118, code 2b8c58299)

- Stage 1's `lkFringe` rule fixes tiles 7, 27, 62 (viewed by the coordinator: good) and the same specks on
  59 to 88 px a maze elsewhere. It costs `gwMs` p50 +3.8% on A_4 (20.9 to 21.7 ms, slower in all 4 pairs)
  against a 3% bar; the cause of the cost is a guess (the newly cut pixels reach the gap calculation).
- Tiles 6, A_7 (1764,693), and 14, A_d (892,1594), are another cause: corner-labelled pixels of the chain get
  no cut because their cut is worked out at the chain's fixed corner point, while their neighbours get the
  faded strip's cut. Stage 1's idea: work the corner pixel's cut out at the chain's nearest point.
- Two places stage 1 could not call: A_7 (1298,1082) a hook's inside corner moves 1 px; A_c (1844,1276) a
  fade starts about 4 px sooner on one edge and a dark speck there stays.

## This stage

1. Fix the corner-pixel cause at tiles 6 and 14, on top of stage 1's rule. Hooks, balls and corners that do
   not sit on a fading strip stay pixel for pixel.
2. Find where stage 1's cost comes from (measure, do not guess) and bring the whole change within the bar.
3. **Done:** all five named places clean in close crops, viewed; every changed cluster against master on
   A_7, A_b, A_c, A_d and A_3..A_6 viewed on change sheets, none worse (name any you cannot call, with the
   two above); `gwMs` p50 on A_4 within 3% of master (perf lock, A B A B, 4 pairs, last); `npm test`,
   `npm run build` green; one page for Levi, viewed by you, `master | stage 2`, coloured x3 and border
   x8: the five named places, then the places you cannot call. Also leave the change sheets (path in the
   report) for the coordinator to view.

## Done report

Verdict first: ready to land, yes or no. Per named place: fixed or not. The rules in three sentences each,
the changed-cluster counts per maze, the page and sheet paths, numbers, tests, what is left. Then a
`Ledger items` list and handle fields.

## How to work
Continue on branch `k1657-s1` in the existing worktree (do not branch anew, do not rebase).


`Get-Date` first. PowerShell. Work in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1635-s1` on a new branch `k1657-s1` from
`origin/master` (check `git status` first; commit nothing of others). Write only inside it. Stay inside
`src/render/gpu_field/gf_look.ts` and its tests; say which functions you changed. Another agent (K1643 s5)
edits `gf_app.ts` and `gf_worker.ts`. Read code through the shell in line ranges; the Read tool only just
before an Edit, and for images. Real-time Chrome only (never `--virtual-time-budget`); ports 5780 to 5784;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. **Never `git worktree
remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** No `discard` inside
a value-returning GLSL function; the bake stays split. A patched capture takes about 4 min: one at a time.
Timings under `scripts/perf_lock.ps1` (never delete another owner's). Commit WIP at every milestone, the first
within 30 minutes, and after any compaction (`git add -f` for probe tools in `.claude/probes/K1657/`, never
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only. Keep context small.



## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. If the two parts compete for time, the corner-pixel fix comes first. On stopping:
commit WIP, append `## Handoff (stage 2)` here, commit, and report as under Done report.

## Handoff (stage 2)

WIP note, 2026-12-01 01:35, written after the session died twice (last at 21:11 on 11-30, mid perf A/B; that A/B
is void and is rerun). Updated below when the cost, the page and the report are done.

**Code** is 6ebd3790a (`gf_look.ts` only; tests `gf_look.test.ts` and `gf_ball.test.ts` follow the output site's
string). Changed: a new global `lkCF`, a new function `lkCornerArm`, one condition in `lkGap`'s inherited loop
(K1627 s3's other-arm test), and the output site's `lkGap` call. Stage 1's `lkFringe` (2b8c58299) is kept.

**The corner rule, three sentences.**
1. A corner-labelled pixel (`lkJb < 0`, `lkKib >= 0`) read its gap at the corner's fixed tangent point, so it
   got no cut while its neighbours on the same fading strip did: tiles 6 and 14, a hard dark corner in the fade.
2. Now `lkCornerArm` projects the pixel onto the label arm and, when that arm's inherited window is flagged
   there, reads the gap at that projection with that arm's own depth there less zt as the key; otherwise it tries
   the corner's other arm the same way; a corner with neither arm flagged keeps master's fixed point and key, so
   hooks, balls and corners off a fading strip stay pixel for pixel.
3. For those pixels only (`lkCF`), K1627 s3's other-arm height test is lifted in the inherited loop, so the
   flagged over cuts by its inherited gate alone (without it, c5, tile 14 stayed dark).

**Looks (all viewed).** Close crops m | s1 | s2 in `.claude/probes/K1657/out/zoom_s2/` (n6, n7, n14, n27, n62):
tile 6 A_7 (1764,693) and tile 14 A_d (892,1594) fixed by stage 2 (the fade runs into the corner, no dark
block); tiles 7, 27, 62 fixed by stage 1 and unchanged by stage 2. Change sheets master | stage 2, every
cluster: `.claude/probes/K1657/out/sheets_s2/<maze>_m_s2.png`. Changed px against master (border look, master
against itself 0 px on A_7/A_b/A_c, 2 px on A_d): A_3 39, A_4 154, A_5 147, A_6 84, A_7 85, A_b 105, A_c 112,
A_d 143; clusters A_3 19, A_4 41, A_5 21, A_6 28, A_7 26, A_b 28, A_c 34, A_d 34. Stage 2's own share (s1 to
s2): A_5 104, A_7 18, A_b 16, A_c 15, A_d 45 px. None read worse. Same class as tiles 6/14 and better: A_5
(998,379), A_b (1858,1470) (a hard fade end becomes a diagonal). Could not call: A_5 (1164,495) (66 px, stage 2:
two borders that master fuses into one thick blob for ~20 px separate ~10 px sooner, the fade of one running
into the corner; reads like tile 6's fix but is the biggest change), A_c (2276,663) (a band edge lightens along
~7 px), plus stage 1's A_7 (1298,1082) and A_c (1844,1276).

**Final, 2026-12-01 01:56.** Stage 2 stopped at the 1 h resume cap.

**Cost, measured.** gwMs p50 on A_4, the `perf_lock.ps1` + `perf.ps1` harness (4 pairs, slot M first in each pair
on profile `pd1s_1`, slot B second on `ps2e_1`, a warm-up load each first; logs `out\perf_<tag>.log`):
- Brief's A/B, master in M, stage 2 in B (`s2f`): M 20.9 20.8 20.9 20.7, B 21.9 22.2 21.8 21.2: medians 20.85
  against 21.85, **+4.8%, over the 3% bar** as specified.
- A/A, master in both slots (`aa`): M 20.8 21.5 20.9 20.9, B 21.4 22.0 21.6 21.7: medians 20.9 against 21.65,
  **+3.6% with identical code**. The worker's `tablesMs`, code no stage touches, moves with it (16.5 against 17.2).
- Swapped, stage 2 in M, master in B (`sw`): M 20.9 21.7 20.8 20.9, B 23.2 21.7 21.1 21.1: medians 20.9 against
  21.4, stage 2 the faster.
- So stage 1's +3.8% and this +4.8% are the harness's second slot (order or its profile copy), not the change.
  Slot for slot, stage 2 costs 0% in M (20.9 against 20.85 and 20.9) and about +1 to 2% in B (21.85 against
  21.65 and 21.4). gwMs times only main-thread CPU (`gwTab.values` + `gfInheritGw`, gf_app.ts ~687-702), and
  stage 2 changes only GLSL.
- Not measured: a patched one-build A/B (`perfP.ps1`, stage 1 with and without `lkFringe`) gives no number: the
  patched program compiles for ~84 s, after the 30 s window (`gwMs` null). The two attempts are void.
- A fair gate needs the slots balanced (alternate which build goes first, or A/A-correct); `perf.ps1` does not.

**Tests and build.** `npm test` green on the stage 2 source (256 files passed, 2 skipped; 3261 tests;
`out\npm_test_s2.txt`), `npm run build` exit 0 on 24c5fc0aa; the source has not changed since 6ebd3790a.

**Page** (viewed): `.claude/probes/K1657/out/pages/K1657_s2.png`, master | stage 2, coloured x3 and border x8: the
five named places, then A_5 (1164,495), A_b (1858,1470), A_c (2276,663), A_7 (1298,1082), A_c (1844,1276). Tile 7
in the coloured look keeps one dark pixel at A_c (1395,638), at the band's inside corner; master has it too,
unchanged (the named 2x2 speck at 1398,640 is gone; crop `out\zoom_s2\c7_dot.png`).

**Left.** The cost gate's reading (coordinator: accept the slot-matched numbers, or rerun with balanced slots);
Levi's call on the five places I could not call; then land 2b8c58299 + 6ebd3790a on master by cherry-pick
(the branch is cut from origin/master after the K1493 rewrite, so check `git merge-base --is-ancestor d39e363fe`
first).
