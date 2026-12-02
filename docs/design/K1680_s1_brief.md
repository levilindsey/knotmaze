# K1680 stage 1: the snapshot channel's builds get slices back

Performance, exact (0 px, the same build output). Files: gf's worker and its slice pool under
`src/render/gpu_field/` (the channel path, `chanPool`). Stay out of `src/render/gpu_field/gf_look.ts`'s
`gapWindow` and `src/geometry/`. Read first: `docs/design/K1643_perf_plan.md` section "Re-measure,
2026-12-01" (item 5), then the handoffs of K1643 stages 4, 5, 6 and 7 (`docs/design/K1643_s4_brief.md` to
`_s7_brief.md`): what the channel is, why its builds run in the gf worker alone, and what stage 5's
`chanPool` and stage 6's worker bake cost.

## Known (observed, stage 12 unless marked)

- With the channel (default since 59f844199) A's drag build p50 is 40.4 ms against 26.9 with slices; the 8
  slice workers sit 0.8 % busy; L's drag 34.2 against 30.5. Installs a second still rose (16.8 vs 15.1).
- Stage 5: all 8 slices beside main's install made main's gap window about 45 % slower (they compete with
  main for cores). Since then the gap window is 21 % cheaper on A's drag (182a1a6a4) and the physics worker
  is 98 % busy in A's drag: cores are contended, so count them.
- A-drag numbers name their stand: settled knot then drag (the table's), not right after the load.

## This stage

1. Measure A's and L's drag with the channel's build split over 0, 2, 3, 4 and 8 slices (A B B A under the
   lock, the settled stand): build p50, installs a second, main's gap window p50, substeps a second, fps,
   main busy. Where is the build's time (profile the gf worker), and does it split evenly?
2. Pick by installs a second and substeps a second together (a faster build that slows the physics or
   main's window is no gain). Make it the default if one setting wins on A and L and does not lose on D.
3. **Done:** installs a second on A's drag up at least 10 % with substeps a second and main's gap window
   within noise, the same build output (bit-identical tables on a capture, 0 px on A, L and D with
   `.claude/probes/K1650/exact.mjs`; L may show the known 1-level crossing of K1682: report it apart),
   `npm test` and `npm run build` green: land-ready. No setting wins: say so with the table, land nothing.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1680-s1` (`git worktree add -b k1680-s1 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1680/`. One other agent runs on other files: share the perf lock. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5853 to 5856; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1680/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


