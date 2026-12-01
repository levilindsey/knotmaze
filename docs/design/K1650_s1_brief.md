# K1650 stage 1: no gf frame builds before gf's first program is ready

Performance, numeric bars. No look changes. Lever 6 of `docs/design/K1643_perf_plan.md` (read its section and
the plan's Method; the cold rows `cD2` / `coldD` and their tool `.claude/probes/K1643/k1643.mjs`).

## Known

- Before the switch-in the page runs both renderers: today's draws, and rp=gf builds frames it cannot draw
  (no program yet). Cold D asleep ran 18.1 fps with main 99.9 % busy, 182 gf builds in 10 s and 0 passes;
  a four-minute cold wait ran 15.6 fps at 96 %. On the phone the cold switch-in takes minutes (K1456, K1468),
  so this is the whole first visit.
- Since 59f844199 gf's snapshots go straight to the gf worker when the channel is open; check what opens,
  builds and installs before the first program now (it may differ from the plan's batch).

## This stage

1. Measure first, on master, with a cold (new, empty) Chrome profile each run: before the switch-in, gf builds
   a second, main busy %, fps, the physics substeps a second, and the time of the switch-in. Links D and A.
2. Stop the thrown-away work: while gf has no program to draw with, build nothing (or the one build the
   switch-in needs, made when the program is ready). Whatever the first drawn gf frame reads must be fresh at
   the switch-in: 0 px against master at a frozen state right after the switch-in, on D and A, and
   during an intro (am other than instant) as well as at am=instant.
3. **Done:** before the switch-in on a cold profile, gf builds at 0 (or 1), main busy % and fps clearly better
   than master's (A B B A, three cold runs each, report medians and spread); the switch-in not later than
   master's (median, same runs); warm loads unchanged (switch-in time and first 5 s fps on D); `phw=0` works;
   `npm test`, `npm run build` green. If the gain is small because something else holds main, report what does.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1650-s1` (`git worktree add -b k1650-s1 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1650/`. One other agent runs now, in src/physics/ only (K1643 stage 8): share the perf lock, and expect its timings to hold it for minutes. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1650/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


