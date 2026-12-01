# K1656 stage 2: keep the fade's ease off the V corner, then the checks (rp=gf). Last stage without Levi.

## Levi

As stage 1's brief (K1656_s1_brief.md, section Levi): the abrupt step from a border's faded part to the
unfaded part beside it. Binding looks unchanged. Two-stage stop: if this stage does not reach Done, the places
go back to Levi with the page, as they are.

## Known (stage 1's handoff in K1656_s1_brief.md; tools .claude/probes/K1656/; branch k1656-s1, 612faf72b)

- Stage 1's rule (lkInhRzOn, GAP_INH_NAMED_EASE 0.3, the j loop's inherited-cut line in lkGap) eases the
  step at A_5 (1938,1080): viewed by the coordinator, good. A_5 (1008,560) neutral.
- It made A_4 (1188,1405) worse: grey fills a V corner's dark notch (13 px).
- A_5 (1186,505) is another cause (a corner hand-off between chains) and waits on Levi: NOT this stage.
- Not done in stage 1: A_3 and A_6 captures of the final version; gwMs on A_4.

## This stage

1. Keep the ease off a corner whose whole gap is this cut (stage 1's proposal: ease by the border's own arc
   instead of O's; you own the technique). A_4 (1188,1405) must be pixel for pixel master's.
2. **Done:** A_5 (1938,1080) still eases with no step; pixels changed against master on A_3..A_6 listed in
   full, each viewed in a close crop, none worse (master against master 0 px first); gwMs p50 on A_4 within 3%
   of master (perf lock, last); `npm test`, `npm run build` green; the page (master | stage 2, x3 and
   x8, at most 6 rows, every changed place) viewed by you.

## Done report

Verdict first: ready to land, yes or no. The rule in three sentences, every changed place with a one-line
reading, the page path, numbers, tests, what is left. Then a `Ledger items` list and handle fields.

## How to work
Continue on branch `k1656-s1` in the existing worktree (do not branch anew).

`Get-Date` first. PowerShell. Work in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1635-s1` on a new branch `k1656-s1` from
`origin/master` (check `git status` first; commit nothing of others). Write only inside it. Stay inside
`src/render/gpu_field/gf_look.ts` and its tests; say which functions you changed. Another agent (K1643 s5)
edits `gf_app.ts` and `gf_worker.ts`. Read code through the shell in line ranges; the Read tool only just
before an Edit, and for images. Real-time Chrome only (never `--virtual-time-budget`); ports 5780 to 5784;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. **Never `git worktree
remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** No `discard` inside
a value-returning GLSL function; the bake stays split. A patched capture takes about 4 min: one at a time.
Timings under `scripts/perf_lock.ps1` (never delete another owner's). Commit WIP at every milestone, the first
within 30 minutes, and after any compaction (`git add -f` for probe tools in `.claude/probes/K1656/`, never
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only. Keep context small.


## Stop rule

Stop when Done holds or after 90 min of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit WIP, append `## Handoff (stage 2)` here, commit, and report as
under Done report.

## Handoff (stage 2)

**Not landed: Done not reached.** No variant kept A_4 (1188,1405) at master's pixels while easing A_5 (1938,1080).
Per the two-stage stop the places go back to Levi with the page, as they are. gf_look.ts is unchanged this stage
(the branch still carries stage 1's rule, f4: lkInhRzOn, GAP_INH_NAMED_EASE 0.3, the named cut line in lkGap).

Tried (patches on master a661bb8, captured A_4 + A_5, diffs at threshold 8; tools in .claude/probes/K1656/):
- f6 (mk_pf6.py, p_f6.json): stage 1's proposal, the ease measured along the BORDER's own arc (O's gate re-read
  along E's tangent, O taken straight at its near point, the key following E's depth on a piece label). A_4: still
  13 px, the notch now filled darker and smaller (worse). A_5: 118 px, place 2 eased over a longer ramp than f4.
- f7 (p_f7.json): f4 skipped on corner labels: identical to f4 (0 px against it); the notch pixels are piece labels.
- f8 (p_f8.json): f4 skipped within 0.4 of E's chain end: identical to f4.
- dF (lookQ along E inside the j loop): A_4 never drew a frame (480 s timeout); A_5 drew paper only.
- dG / dH (mk_pdg.py, decode dcdg.py): per-pixel debug readouts in stage 1's dE layout. Both drew paper only, in
  every pixel: in this build the capture compiles two programs (cap.log src n 2; stage 1's dE compiled one) and
  the debug output block no longer reaches the image. So the A_4 notch has no per-pixel reading yet.

The branch rule (f4) against master: A_3 0 px and A_6 0 px (captured this stage, out/f4b); A_4 13 px (the V
corner's notch greyed: worse); A_5 94 px: (1936,1072) 67 px, place 2's step becomes an ease (better); (1008,560)
27 px, the fade's start a little softer (neutral). Master against master 0 px on A_3..A_6 (stage 1).
Page (master | f4, x3 and x8, those 3 rows, viewed): .claude/probes/K1656/out/page_s2_f4.png (untracked output).

gwMs p50 on A_4 (scripts/perf_lock.ps1, perf.ps1, 30 s runs, warmed profiles, alternated): master 20.5, 20.2,
20.3; branch 20.5, 20.9 (its first run discarded: shaders still compiling, gwMs null): +1.8%, inside 3%.
npm test green (256 files, 3261 tests); npm run build green.

**Next:** Levi's call on the page: keep master (drop K1656's ease), take f4 (place 2 eased, A_4's notch greyed),
or another stage. A further stage first needs a debug readout that reaches the image with two programs compiled
(mk_pdg.py's output block), then reads the A_4 notch beside place 2 (gate margin, cut, ease, angles) to find what
separates a V corner's notch from a border's fade step; three guesses (border arc, corner label, chain end) did not.
