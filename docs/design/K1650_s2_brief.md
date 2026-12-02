# K1650 stage 2: the win confetti's first frame, and main's heap over ten minutes

Performance, exact looks. `src/render/confetti.ts`, `src/render/confetti_model.ts` and their caller only for
part 1; part 2 is measurement only. Read first: lever 10 and the memory note in
`docs/design/K1643_perf_plan.md`, `.claude/probes/K1650/notes.md`, and `.claude/probes/K1643/k1643.mjs`.

## Known (observed, from K1643's plan)

- The finish confetti's first frame costs about 50 ms on the desktop (one long frame at the win).
- Main's heap grew 3.0-5.5 MB over 2-minute samples; nobody has run a longer series, so whether it is a
  leak or garbage awaiting collection is not known.

## This stage

1. **Confetti.** Measure first (a CPU profile of the win frame on link D and on today's daily design, under
   the lock, five wins each): what the 50 ms is (texture creation, ParticleContainer setup, the model's
   first fill, shader compile). Then remove it without changing a pixel of the confetti or its timing:
   build what can be built ahead (at idle after the maze is ready, or at load) so the win frame only starts
   it. Reduced motion still shows none; `test/render/confetti_model.test.ts` stays green untouched.
   Bar: the win's longest frame at most 20 ms on both links (or the measured floor, with what it is), the
   confetti's first drawn frame pixel-identical to master's at a pinned seed and clock, no added cost to
   load-to-first-frame beyond 2 ms (measure it).
2. **Heap.** One 10-minute series each on A at rest asleep, A with flow at rest (awake), and D in a scripted
   slow drag loop: main's and each worker's JS heap every 30 s after a forced GC
   (`HeapProfiler.collectGarbage`), plus GPU texture and buffer counts if the renderer exposes them. Report
   the slope with and without GC. If a slope remains after GC: two heap snapshots a few minutes apart and
   the retained types that grew; name the owner. Do not fix a leak here: report it.
3. **Done:** part 1 land-ready (`npm test`, `npm run build` green) with its before and after table; part
   2's three series as a table and a verdict (leak, or no leak).
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1650-s2` (`git worktree add -b k1650-s2 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1650s2/`. One other agent runs now on other files: share the perf lock, and expect its timings to hold it for minutes. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1650s2/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


