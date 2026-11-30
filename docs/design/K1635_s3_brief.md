# K1635 stage 3: the grey hairline where a narrow wedge fades (rp=gf), second and last fix stage

## Levi

The soft fade at crossings (K1604 stage 16) is his approved look. Its fault he named: a grey dashed hairline
left beside a thread. Binding looks: never remove a thread's border; never trade a hook for a point; the under
pass keeps its width and its heading; tight turns keep today's ball; do not use the old renderer as a bar.
This is the last fix stage: if it does not reach Done, the places go back to Levi with a picture, as they are.

## Known (handoffs in `K1635_s1_brief.md` and `K1635_s2_brief.md`; tools `.claude/probes/K1635/`; stage 2's
pages and captures untracked in the k1635-s1 worktree's `.claude/probes/K1635/out/`)

- The hairline is the K1604 inherited window (`lkInhAt` in `lkGap`, `gf_look.ts`) fading ACROSS a thread's
  border where only a narrow wedge of the end thread's ink remains: A_5 (1186,505), A_5 (974,1215).
- Stage 2's rule (branch `k1635-s2`, f49af00f9, not landed: a ramp on how far the border ink reaches past the
  cut edge) failed: A_5 (1186,505) kept (its ink reaches 0.13-0.20 past the cut against a fade of 0.113, so
  the rule never fires); A_4 (1919,987) about 20 px of a border washed grey; A_5 (1333,199) a step and notch;
  A_6 (1279,1149) a square grey block; specks at old tips (A_5 974, 1938, 989; A_3 920); and it shortened the
  approved gradual fade at about 13 wide places. Its own conclusion: a ramp on that measure cannot be the rule.
- A_3 (1762,971) is not the window (p7 and p5 ruled out stage 1's candidate): not this stage.

## This stage

1. A rule for the hairline alone. Stage 2's proposals: take the fade ALONG the end thread (by arc) instead of
   across its border, or end a thin remainder with a hard step. You own the technique. Judge it first in the
   mirror (`wdg.py`) at A_5 1186, 974 and 1938, A_4 1919, A_5 1333 and A_6 1279, before any capture.
2. **Done:** both A_5 named places clean in close crops with no speck left; stage 1's finder (b) at 0 window
   hits on A_3..A_6; pixels changed against master ONLY at hairline places (list them; the wide gradual fades,
   stage 2's "shorter or cleaner end" list included, stay pixel for pixel; floor first: master against master
   0 px); no border greyed or lost, no step, notch, block or speck at any changed place (by eye on every one);
   `gwMs` p50 and builds per 30 s on A_4 within 3% of master (perf lock, timings last, short batches: a Muse
   run and another agent also take it); `npm test`, `npm run build` green; one page for Levi of at most 4
   rows, viewed by you, `master | stage 3`, medium x3 and close x8, including any place that got worse.
3. If the mirror shows no rule meeting step 2 within the first hour, stop there: report the best variant, its
   failures, and a page of the hairline places as they are on master, for Levi to judge.

## Done report

Verdict first: ready to land, yes or no. The rule in three sentences, the counts, every changed place with a
one-line reading, the page paths, numbers, tests, what is left. Then a `Ledger items` list and handle fields.

## How to work

`Get-Date` first. PowerShell. Work in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1635-s1` on a new branch `k1635-s3` from
`origin/master` (stage 2's tools and handoff are on master; its rule is not). Write only inside it. Stay inside
`src/render/gpu_field/gf_look.ts` and its tests; say which functions you changed. Another agent (K1648) edits
`src/render/ribbon_renderer.ts` and the pluck path. Read code through the shell in line ranges; the Read tool
only just before an Edit, and for images. Real-time Chrome only (never `--virtual-time-budget`); ports 5780 to
5784; refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. **Never `git worktree
remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction: stop
`scripts/preview.ps1` or `.Delete()` the junction first.** No `discard` inside a value-returning GLSL
function; the bake stays split. Commit WIP at every milestone, the first within 30 minutes, and after any
compaction (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never edit
LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when Done holds, at step 3's stop, or after 2 h of wall clock, whichever first. A compaction is not a
stop: re-read this brief and `git log`. On stopping: commit WIP, append `## Handoff (stage 3)` here, commit,
and report as under Done report.

## Handoff (stage 3)

Claude agent, 2026-11-30 03:14 to 04:05, branch `k1635-s3` in the k1635-s1 worktree, not pushed. **Not ready
to land: step 3's stop.** No rule reached the six places in the first hour; `gf_look.ts` is unchanged. This
was the last fix stage, so the places go back to Levi with the picture below.

**The mirror.** `wdg.py` (stage 2's CPU mirror) puts E's band in the wrong place (offset geometry), so it
cannot judge a rule here. The shader itself was read instead: debug patches through `s2cap.ps1 -Patch`
(`p_dX`, `p_dY`, `p_dZ.json`) write the strongest inherited cut's terms into the composite, and `dbg.py` decodes
them (header: the quadrant layout, the fitted ink curve, the decode's limits). One patched capture of one maze
takes about 4 min alone; four at once time out at 480 s.

**What the shader shows at A_5 (1186,505)** (decoded, approximate; e saturates near +-0.105):
- The grey pixels are labelled E (the end thread), in E's outline band (0.27 to 0.39 from E's centreline,
  h 0.4), with the strongest inherited cut's e between -0.07 and +0.08 and fw 0.1135 (iSx 0.81). E's band
  remainder past the full cut lies wholly inside the fade, so it reads grey.
- That contradicts stage 2's mirror figure (ink reaching 0.13-0.20 past the cut), which came from the offset
  geometry. Stage 2's rule may have missed this place for another reason (its |tu.g| gate on a parallel run);
  not checked.
- `p_dZ` reads the window's other factors there: rz, wm's clamp, the inside cut and exg are all 1. The grey is
  `lkCut`'s e-ramp alone, not a partial window, taper or explode factor.
- O runs nearly parallel to E along the hairline, while the fade's width comes from the crossing's angle
  (iSx). Fading at the local angle instead (min(iSx, sinT)) narrows the fade and leaves the remainder past it
  at full ink: a dark line. Wrong direction, not built.

**Variants weighed, none built or captured:**
- (1) Cut the remainder whole where E's band ends inside the fade. This is stage 2's idea. In the shader it
  would fire at 1186 (the remainder is inside fw), but stage 2 showed it shortens wide fades, greys A_4
  1919's border, steps A_5 1333 and blocks A_6 1279.
- (2) The same, gated by the local angle so wide fades stay pixel for pixel. The gate is a seam along a
  curving thread (a speck or step where it switches).
- (3) Fade along E's arc toward the wedge tip. It risks a grey wash like A_4 1919's.

Every fade's tip also starts thin, so a selector that leaves wide fades exact needs a gate (specks) or a ramp
(washes). That is the open problem.

**Pixels:** floor only. Master e9c2e09fe (`out/m3`) against stage 1's master (`out/m1`) is 0 px on A_3..A_6.
There were no candidate pixels.

**Page for Levi:** `.claude/probes/K1635/out/s3_master_page.png` (untracked, k1635-s1 worktree), master at
x3, x8 and x18: A_5 (1186,505), (974,1215), (1938,1080) and (989,401). Viewed: each shows a 1 to 2 px grey
dashed line along the outer edge of the end thread's faded wedge, beside and parallel to the over thread.

**Left:**
- The tools are committed (bb18498c5); captures, logs and profiles stay untracked under `out/`.
- The preview server is stopped. Its build `$env:TEMP\knotmaze-K1635-s3m` holds a git worktree
  (`src-e9c2e09fe`) with a `node_modules` junction: `.Delete()` the junction before removing it.
