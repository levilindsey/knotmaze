# K1643 stage 10: would a WASM collision pass pay? A measured prototype, not a landing

Performance research with numbers. NOTHING from this stage lands on master: the output is a prototype on your
branch, a measurement and a recommendation. Read first: the `## Handoff` of `docs/design/K1643_s8_brief.md` and
`docs/design/K1643_s9_brief.md`, `.claude/probes/K1643s9/notes.md`, and the 2026-10-10 audit's lever list in
`docs/design/K1643_perf_plan.md` ("The 2026-10-10 audit's levers, under gf").

## Known

- After stages 2, 8 and 9 (0fc842ce0) the exact JS levers in the collision pass are close to used up. On A the
  physics worker is still 100 % busy in a drag at about 0.7x real time; the step splits collision 77.4 %
  (its own loop about 72 %), repulsion 12.3 %, the rest under 3 % each.
- The physics must stay BIT-IDENTICAL to today's JS on every device (K108: one link builds one maze
  everywhere; `test/physics/byte_identity.test.ts`). WASM f64 add, sub, mul, div and sqrt are IEEE-exact like
  JS's; anything else (hypot, trig, fused multiply-add, a compiler's reassociation) is not allowed. Check
  what `applySegmentCollision` and `applyRepulsion` call.
- The repo has no WASM toolchain and Levi has not approved one: this stage only measures.

## This stage

1. Port `applySegmentCollision` (its whole pass: grid build, walk, rejects, solves, pushes) to WASM working
   on the particle system's existing typed arrays (shared or copied memory: measure both if copying is not
   free). Pick the toolchain by what keeps the arithmetic exact and the build small; say what it adds
   (devDependencies, build step, bytes shipped, whether the .wasm can be committed prebuilt so the build and CI
   need no new tool). Keep it out of `src/` imports on master's path: a probe build only.
2. Measure in Node with the stage 8/9 benches: positions bit-identical on A, D and L against master's JS, and
   C/M for the whole step. If it is not bit-identical, find which operation differs and whether it can be made
   exact; report that rather than a faster inexact number.
3. If exact and at most 0.75 on A in Node: one browser drag on A (k1643.mjs, A B B A, master-master control),
   substeps a second.
4. **Done:** a table (exact or not, C/M on A, D, L, the drag if run), what the port costs to own (lines, the
   toolchain, how a future forces.ts change stays in step with it: one source of truth or two), and a
   recommendation: land it in a later stage, or drop it. Also one paragraph on the alternative the profile
   suggests, if any (e.g. the same pass in JS over a struct-of-arrays copy).
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s10` (`git worktree add -b k1643-s10 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s10/`. No other agent runs now. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s10/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


