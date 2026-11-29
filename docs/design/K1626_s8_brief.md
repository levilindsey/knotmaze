# K1626 stage 8 (measurement only): does the pass-cover law cost sleep in the browser?

Branch `k1626-s7` holds two builds: A = b48556cc5 (now on master as a547b40e0) and A+law = 92411ef13. Stage 7
could not land the law: on scripted gestures in Node 28 of 81 do not sleep against A's 26, and "the A mazes
never sleep in Node on any build" was left untested. K41 (`.claude/rules/physics-kinks.md`, KINK EYES) added
the through-joint cover the law removes precisely to stop a standing rider that kept a link awake. This stage
measures, in the real page, whether the law costs sleep. No `src/` change.

1. Build A and A+law into their own directories (`scripts/preview.ps1 -Port <p> -Ref <commit>`), ports 5770
   and 5771; check each listener serves the build you mean (the page's build stamp).
2. For each build, real-time headed Chrome (stage 6's `cap6.mjs`, its sleep wait that gives up; never
   `--virtual-time-budget`), under the perf lock, one page at a time: the links A_3, A_4, A_6, A_9, A_c, L
   (Levi's `?3.FCBQ1H6L4-6NPbeg8HHN09w`), D_1..D_4 (the maps in `.claude/probes/K1604/s16/cap16.ps1`), plus
   K41's two links from `test/physics/sleep.regression.test.ts`, each with `&xp=off&am=instant`. Record: does
   it sleep within 90 s wall, the sim time at sleep, and if not, the stamp's motion figure at 90 s. Alternate
   builds per link (A, A+law, A+law, A), so each cell has two readings.
3. For every link where the builds differ, say which particles are still moving on the awake build (stage 6's
   census records riders: `s6_census.ts`) and where (joint and crossing ids, world position).
4. Report one table (link x build: sleeps y/n, sim s, two readings) and one verdict line: the law costs sleep
   on N of M links, or on none. Append it as `## Handoff (stage 8)` to this file and commit.

How to work: `Get-Date` first. PowerShell. Work in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1626-s7` (branch `k1626-s7`; `git merge -q origin/master`
first to get this brief; a conflict in a snapshot file resolves to the branch's own side). Write only there,
only under `.claude/probes/K1626/` and this brief. A Muse run may hold the perf lock for long stretches: wait
inside `scripts/perf_lock.ps1`, never delete another owner's lock. Throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. Commit tools with
`git add -f`, never outputs. Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone.
Read code through the shell in line ranges. Stop when the table is complete or after 1 h of wall clock,
whichever first; report the table, the verdict line, a `Ledger items` list and K1626's handle fields.
