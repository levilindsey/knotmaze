# K1456 S24: where the full look's cold seconds go beyond the compile itself

Levi, 2026-12-11: "We still have to fix more load time for the full version." Target 12 s cold; the full
look is at 18 to 19 s on the desktop (22.6 s with the quick tier on). Known: the three first programs
compile offline in 8.6 to 9.9 s each alone and slow each other 1.6 to 1.8 times in parallel
(`docs/design/K1456_s21_brief.md` Handoff and the earlier S-handoffs: read S14, S19, S21, S22 first); the
real page runs 1.3 to 3.2 s slower than the same compiles in a bare page (K1776, cause unknown); with the
quick tier on the full look lands 3.8 s later (cause untested; step22 kind `n` vs `w`).

## This stage

1. Account for every second of a cold A_4 load from navigation to the full look, from a trace plus the
   page's own marks, 3 loads: per program, when it was issued, when the driver began and ended it (GPU
   process threads), when its status was read, what the main thread and workers were doing meanwhile. One
   table; the unexplained remainder named in seconds.
2. From that table, test (not argue) the candidates, each as a switch with 3 interleaved cold loads against
   master: (a) the 1.3 to 3.2 s page-vs-bare gap: what competes (table builds, the physics worker, Pixi's
   own programs, uploads) and whether moving it after the links recovers it; (b) compile the three first
   programs in the order and overlap that finishes the LAST one soonest (S21 closed reordering for the first
   picture with all three needed; re-test for the case with the quick tier on, where they need not all
   finish together); (c) with the quick tier on, why the full look is 3.8 s later and how much of it comes
   back; (d) anything else the table shows.
3. Land-ready on your branch: whichever switches win, on by default, if they hold the checks.

**Checks:** cold full look (and first picture) on A_4 and the daily, 3 interleaved loads each, master
against yours, with and without `gfx=quick`; warm within noise; 0 px at rest against master on A_4 and the
daily with a master-vs-master control (`.claude/probes/K1745/a/cap_a.mjs`, ONE capture at a time);
`npm test` and `npm run build` green; pins moved named; no golden re-frozen.

**Done:** the table of step 1, each candidate's numbers, and the winners on your branch; or the table and
"nothing recoverable beyond X s", with the evidence.

Scope: `gf_compile_worker.ts`, the issue order in `gf_pass.ts`, load sequencing in `gf_app.ts` and the
app's start-up; not the shader text. Another agent (S23) edits `gf_quick.ts` and the quick tier's wiring
and default: leave those alone.
## How to work

`Get-Date` first. PowerShell. Own worktree:
`git fetch -q; git worktree add -b k1456-s24 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s24 origin/master`;
`node_modules` as a directory junction to the main checkout's (never `npm install`). Probe tools in
`.claude/probes/K1456/s24/` (`git add -f` tools only, never outputs). Ports 5945 to 5949. Perf lock
(`scripts/perf_lock.ps1`) for timings and `npm test`: holds of at most 20 minutes, release between batches;
a busy lock is a wait inside ONE blocking command (another agent shares it). Captures for looks need no
lock. Real-time Chrome only; never terminate the gf compile worker mid-link; a bare URL is the daily. Cold
loads: S22's kit (`.claude/probes/K1456/s22/cold22.mjs`). Keep context small: long output to files, read at
most 40 lines; code through the shell, the Read tool only just before an Edit and for images. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before stopping (never
`$env:TEMP\k1482s27live-profile-20548`); never force-remove a worktree or recursively delete a folder
holding a `node_modules` junction. Commit WIP within 30 minutes and every 30 after. Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock (the last 40 minutes for checks), whichever first. A
compaction is not a stop: re-read this brief and `git log`. On stopping: commit, append `## Handoff` here,
commit, and report in under 40 lines: verdict first (landable, yes or no), the tables, the picture paths,
each check's numbers, pins moved; then `Ledger items` and the handle fields.