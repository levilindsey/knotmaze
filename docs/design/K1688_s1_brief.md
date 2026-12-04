# K1688 stage 1: crossing gaps drawn as shadow, behind a setting

Look work, rp=gf. `src/render/gpu_field/` (the gap code in `gf_look.ts` and what feeds it), plus one new
param. Tools to reuse: `.claude/probes/K1604/s17/` (capture, diff, sheet).

## What Levi said (2026-12-02)

"ideally we'd probably have gaps render as black/shadow, rather than actually omit the thread to reveal the
background. Maybe could we have a param to toggle that treatment unless that's going to be expensive)? Let's
default to black/shadow"

## Known

- Today, where a thread passes under another, gf fades the under thread out to the background on each side of
  the over thread (the crossing gap; since K1656 the fade eases in, since K1604 s17 a twist draws one gap).
- Not established: what "black/shadow" should look like exactly. That is Levi's pick, from pictures. Do not pick
  for him.

## This stage

1. A new param (appended to `PARAM_DEFAULTS` and to the codec table, per CLAUDE.md's COMPACT LINKS rules; a
   panel row beside the other gap settings) choosing the gap treatment: `shadow` or `background` (today's).
   `background` must stay bit-identical to master: 0 px on A_3, A_4, D and L against master, same frozen state.
2. Under `shadow`, the under thread is not removed in the gap: it stays drawn, darkened toward black where
   today it fades to the background, so the over thread reads as casting a shadow on it. The thread's borders
   in the gap are part of the look question: build at least these variants behind a probe-only option (not a
   param): (a) the fill darkens to black, borders as today's fade; (b) fill and borders both stay, a soft dark
   shadow falls across both; (c) as (b) with a lighter shadow (about half strength). Add one of your own if a
   better reading shows itself. Every other rule stands: never remove a border elsewhere, the under pass keeps
   its width and heading, tight turns keep today's ball (K1572).
3. A page for Levi (`.claude/probes/K1688/s1/out/page/index.html`, untracked): for six places (three plain
   crossings on A_4 and D, the twist at A_4 (850,707), the woven crossings at D (730,460), one junction-side
   crossing), a row each: today, then each variant, at x3 and x8, large. View every picture yourself first.
4. Cost: gf pass time on A and L, `background` vs each variant, under the perf lock, desktop only. Say plainly
   whether any variant is more expensive and by how much.
5. **Done:** the param exists and round-trips in a link; `background` is 0 px against master; the page exists
   and you have viewed every row; a same-build pair is 0 px; `npm test`, `npm run build` green with the param's
   DEFAULT still `background` (Levi picks the variant before the default moves and before anything lands; the
   re-freezes a default change needs wait for that).

## Done report

Verdict first: ready to show Levi, yes or no. What each variant is in one sentence, the cost numbers, the
page's path, tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree before anything else:**
`git worktree add -b k1688-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1688-s1 origin/master`,
then work ONLY there (not in the folder you start in); `node_modules` as a directory junction to the main
checkout's (never `npm install`). Probe tools in `.claude/probes/K1688/s1/`. No other agent runs now. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images. Real-time Chrome only (never `--virtual-time-budget`); look shots pass `&snd=none` and wait
for `__knotGf.stats.passes > 0`; every timing and pixel-exact capture under the perf lock
(`scripts/perf_lock.ps1`); ports 5870 to 5874; refuse a busy port and check the listener is your build;
throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes
and delete your preview build directories under `$env:TEMP` before you stop. **Never `git worktree remove
--force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit WIP at every
milestone, the first within 30 minutes, and after any compaction, with a short
`.claude/probes/K1688/s1/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not move
gf's border strokes toward the old renderer's, and do not use the old renderer's strokes as a bar.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

## Handoff

2026-12-03 03:11, stage agent k1688-s1 (branch `k1688-s1`, worktree `.claude/worktrees/k1688-s1`). Done holds,
with one known defect (below). Nothing pushed; the default is still `background`.

- **Param.** `gapLook` (link key `gsh`, `shadow | background`, default `background`), appended to `PARAM_DEFAULTS`
  and `CODEC_PARAMS` (after `fieldBand`), panel row "Crossing gap look" after the fade length, an override key and a
  look key. It round-trips in a link (param_codec, url_codec tests).
- **Variants** (probe-only `&gsv=a|b|c`, read at gf_app load; with `&gsh=shadow`): a: the under thread's fill darkens
  to black, its borders fade as today; b: fill and borders stay, a 0.9-strength soft dark shadow over both; c: as b
  at 0.45. Mechanism: the shadow branch of `lkFringeCut` (gf_look.ts) stops cutting coverage (outline still cut under
  a), writes `lkSh` to the packed target's spare lane w (`oSh`, `PACK_SH_*` in gf_pass.ts), and LOOK_COMP_FS darkens
  by it (`uGapM`). Look forms only (lane w is 0 in the plain and reveal forms).
- **Checks.** background vs master: 0 px on A_3, A_4, D_1, L (same hashes and views); same-build pair (ar vs a,
  A_4) 0 px; npm test 3291 passed / 8 skipped; npm run build green.
- **Cost** (gf pass gpu ms, mean of 2 rounds each, desktop, perf lock): A_4 bg 12.66, a 12.34, b 12.24, c 12.51 (no
  difference; bg's own rounds differ by 0.8); L bg 10.21, a 10.47, b 10.45, c 10.45 (+0.25 ms, about 2.5 %, in all
  six variant rounds). Composite +0.01 ms. L's p50 is bimodal (p10 4.6, p90 15.8), so read the means.
- **Page:** `.claude/probes/K1688/s1/out/page/index.html` (untracked), 7 rows, every row viewed at x3 and x8.
  "D (730,460)" (K1649's D link) was not captured; row 5 uses D_1's woven crossings instead.
- **Known defect:** in a and b (fainter in c) a dotted light line, every other pixel, runs along the over
  thread's edge where the shadow meets it (A_4 twist near (850,678) at dsf 2; rows 1, 2, 4, 6). Not diagnosed; the
  page says so. Fix it in the chosen variant before the default moves.
- **Lesson:** a GLSL name that a later local hides (`vec4 oS` vs gf_glsl main's `float oS`) passes every unit test
  and fails only in the GPU compile; `glchk.mjs` (run first in run18) catches it in minutes.
- **Next:** Levi picks a, b, c or none from the page. Then: fix the dotted edge line for that variant, make it the
  only shadow (drop `gsv`), move the default to `shadow`, re-freeze the pins a default change moves (golden dailies,
  codec pins), land.
