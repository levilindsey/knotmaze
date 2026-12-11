# K1456 S23: the quick first picture has whole borders (no notches), then ships on

Levi, 2026-12-11, on the quick first picture (K1778; S22, `gfx=quick`, `src/render/gpu_field/gf_quick.ts`,
Handoff in `docs/design/K1456_s22_brief.md`): "My main concern for the load time look it's the notches in
the borders. I mean, I guess we should keep it. But it's still awful." His standing rule: never remove a
thread's border, fix the notches in it; no thread-thread contact without a dark line.

## This stage

1. Find every kind of border notch the quick picture shows that the full look does not: capture quick
   (frozen before the swap; S22's tools) against the full look on A_4 (`?4.FGH1HtvQeDjm6e4BII`), the daily
   (`?daily=1`), L (`?3.FCBQ1H6L4-6NPbeg8HHN09w`) and D_1 (`?1&tlk=border`), diff, and sort the changed
   places by kind (junction tips and folds, crossings where the under pass's border is cut or runs through,
   corners, ends). Count each kind.
2. Make the quick picture's borders whole at those places, at the lowest compile cost you can: the quick
   programs must still link cold in time for a first picture within 1.0 s of S22's (3.8 s on A_4). What it
   may still lack: the gap shadow, route bands, pulses, twist ball, explore. What it may not show: a border
   that stops at a flat end, a nick, a spike, or two threads touching with no dark line where the full look
   has one. The technique is yours; the full look's programs must not change (0 px after the swap).
3. Only if step 2 holds: turn the quick tier on by default where it applies today (not under `nokhr`),
   `gfx=full` (or the name that fits the existing switches) turning it off.

Sheets for the coordinator, in your worktree's `.claude/probes/K1456/s23/out/`: per maze, one PNG of S22's
quick | yours | full look at x4 for at least 8 places of each kind, and one whole-maze quick | full pair.
Name every place where yours still differs from the full look in a border.

**Checks:** cold first picture and full look, 3 interleaved loads each of master-with-`gfx=quick` and yours,
A_4 and the daily; warm load within noise; after the swap 0 px against master on the four mazes with a
master-vs-master control (`.claude/probes/K1745/a/cap_a.mjs`, ONE capture at a time); a drag started before
the swap works; `npm test` and `npm run build` green; pins moved named; no golden re-frozen.

**Done:** steps 1 to 3 and the checks. If the borders cannot be whole inside the 1.0 s, stop at step 2 with
the cost table (what each kind costs to fix, in cold seconds) and leave the default off.

Scope: `gf_quick.ts`, the quick programs' wiring in `gf_pass.ts` / `gf_app.ts`, the switch parse, tests.
Another agent (S24) measures compile timing and may edit `gf_compile_worker.ts` and the issue order in
`gf_pass.ts`: leave those parts alone.
## How to work

`Get-Date` first. PowerShell. Own worktree:
`git fetch -q; git worktree add -b k1456-s23 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s23 origin/master`;
`node_modules` as a directory junction to the main checkout's (never `npm install`). Probe tools in
`.claude/probes/K1456/s23/` (`git add -f` tools only, never outputs). Ports 5940 to 5944. Perf lock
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