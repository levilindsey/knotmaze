# K1657 stage 1: the five faulty grey strips Levi named (rp=gf)

## Levi

On the recount's page of grey strips beside a border (2026-11-30): "the problem cases to my eye are 6, 7, 14,
27, 62. We should fix these". The other strips are the approved soft fade (K1604 stage 16) and stay. Binding
looks: never remove a thread's border; never trade a hook for a point; the under pass keeps its width and its
heading; tight turns keep today's ball; do not use the old renderer as a bar.

## Known

- The places (capture px, dpr 2, border-only captures): tile 6 A_7 (1764,693) a kink at the strip's top;
  tile 7 A_c (1408,637) a dark speck inside the strip; tile 14 A_d (892,1594) a row of black specks; tile 27
  A_c (1680,492) a notch and bend; tile 62 A_b (919,385) a speck. Readings are the coordinator's, from 190 px
  tiles. Picture: recount-1130 worktree `.claude/probes/recount_1130/out/pg_item3_smudge_1.png` (its tools
  and captures are there too; master then was 263f801b1).
- Tools that read the shader's real terms: `.claude/probes/K1656/` and `.claude/probes/K1635/` (debug
  patches through `s2cap.ps1 -Patch`, decoders). K1656's handoff: a debug readout draws only paper when the
  capture compiles two programs; stage 1's one-program dE readout worked. `wdg.py` misplaces the band.
- A branch `k1656-s1` (not landed) changes the j loop's inherited cut in `lkGap`: do not build on it.

## This stage

1. Recapture the five mazes on today's master and confirm each fault is still there (close crops, viewed).
   Make coloured captures beside the border-only ones so the shape reads (K1656's `levi_pair` tool).
2. The cause at each place, as observed from the shader's terms or the scene data, and whether one rule
   covers them. If the causes differ, fix the largest group and report the rest.
3. **Done:** each fixed place clean in close crops, viewed; pixels changed against master on those mazes
   listed in full and each viewed, none worse, the approved strips pixel for pixel (master against master 0 px
   first); `gwMs` p50 on A_4 within 3% of master (perf lock, last); `npm test`, `npm run build` green; one
   page for Levi, viewed by you, `master | stage 1`, coloured x3 and border x8, one row per named place plus
   any place that got worse.

## Done report

Verdict first: ready to land, yes or no. Per place: still there or not, the cause in a sentence, fixed or not.
The rule in three sentences, every changed place with a one-line reading, the page path, numbers, tests, what
is left. Then a `Ledger items` list and handle fields.

## How to work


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
brief and `git log`. On stopping: commit WIP, append `## Handoff (stage 1)` here, commit, and report as
under Done report.