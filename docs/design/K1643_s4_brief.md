# K1643 stage 4: the snapshot channel as rp=gf's path

Performance, with exact bars. No look changes.

## Known (`docs/design/K1643_perf_plan.md`, lever 2 and "The first three stages"; K1390 in LEDGER.md)

- With the opt-in channel (`__knotGfOpts.chan`, K1369 s4) A's drag goes from 14-15 to 25-26 installs a second
  at an unchanged physics rate (batch 3); the phone records point the same way.
- K1390: the channel builds every crossing, while main's path skips crossings the reveal has not shown
  (GATE_LEAD), so tables may differ during a reveal; the exactness check ran only at `am=instant`.
- Tonight's master also holds K1648 (b1d989e88: lean stays on during a pluck, full solve only on plucked
  chains) and a Muse run is changing `GfGapTable.values` in `gf_look.ts` (CPU gap code, exact): stay out of
  `gf_look.ts`.

## This stage

1. Close K1390: gate the channel's diagData by the reveal as main's gap solve does (GATE_LEAD); then K1369
   s4's exactness check (tables digest, channel against posted, frozen state) during an intro (am default on
   the daily's design) as well as at `am=instant`: 0 diffs.
2. Make the channel rp=gf's default whenever it can be open; keep the posted path for a live pluck,
   splineBend and flow > 0; `__knotGfOpts.chan = false` is the off switch.
3. **Done:** step 1's 0 diffs; 0 px against master at frozen states on A_4 and L (`cap16.ps1`, floor first);
   installs a second in the drag on A, D and L, A B A B against master, substeps a second not down, main
   busy % in the drag (k1643.mjs under the lock); say which path each of A, D, L runs at rest and in a drag
   (the daily's design keeps the posted path while its flow is on); `npm test`, `npm run build` green. No
   phone work.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s4`,
branch `k1643-s4`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s4/`. Another agent (K1653) edits src/render/ribbon_renderer.ts and pluck_host.ts; a Muse run edits gf_look.ts: stay out of both. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; a Muse run and another agent also take it, so do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s4/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.
