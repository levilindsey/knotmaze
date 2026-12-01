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