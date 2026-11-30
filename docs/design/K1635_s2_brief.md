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
