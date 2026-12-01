# K1643 stage 9: the collision pass again, exactly cheaper

Performance, bit-identical physics. `src/physics/forces.ts` (`applySegmentCollision` and its helpers) and
what it needs in `src/physics/` only. Read first: the `## Handoff` of `docs/design/K1643_s8_brief.md` and
`.claude/probes/K1643s8/notes.md` (its tools are yours to reuse: bench.ts, count.mjs, pmicro.mjs,
drag_ab.ps1).

## Known

- Stage 8 (70deaa622) made the pair enumeration cheaper: A's drag 58.6 -> 80.4 substeps a second (0.67x real
  time, the worker still 100 % busy); D runs at real time now. The pass is still about three quarters of the
  step.
- Left inside the pass, per pass on A: 5.9k solves end too far apart in 3D (an exact depth check before the 3D
  solve could skip them); box refreshes cost 11.5k updates (refresh on read instead of after every push).
- The other quarter of the step is not profiled since stage 2.

## This stage

1. Profile first (Node bench, a CPU profile): the step's split now, inside the pass and outside it.
2. In the order the profile says, each exact: the depth check before the 3D solve; lazy box refresh; whatever
   else the profile shows, in the pass or in the rest of the step (`applyRepulsion` included). Same surviving
   pairs, same order, same arithmetic on them.
3. **Done:** `test/physics/byte_identity.test.ts`, the K87 and K108 pins and the golden dailies green with no
   re-freeze (a re-freeze means it is not exact: stop and report); `cull_bench.ts <master> <yours> 3 40` under
   the lock "bit-identical" on A, D and L with C/M at most 0.90 on A; `k1643.mjs` drags on A, A B B A with a
   master-master control: substeps a second on A up at least 8 %; `physics_host.test.ts` green; `npm test`,
   `npm run build` green. Smaller but exact and faster: land-ready all the same; report the number and the
   step's remaining split, and say plainly if the exact levers are used up.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s9` (`git worktree add -b k1643-s9 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s9/`. No other agent runs now. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s9/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


