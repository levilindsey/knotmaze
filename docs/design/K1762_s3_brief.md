# K1762 stage 3: sharp or round tight corners, as a parameter

Levi, 2026-12-10: "I think I like the sharp corners. It is nice to have a mix of both, with the right
heuristics to choose when to round or not. How hard would it be to make this a parameter to toggle?";
2026-12-11: "Do it". The rounding exists, unlanded: branch `k1762-s2-t3` (code 03afa5396; its Handoff is in
`docs/design/K1762_s2_brief.md` on that branch: read it first). It rounds 49 tight corners on A_4.

## This stage

1. Bring the rounding onto master's code (cherry-pick or re-apply; that branch is from Dec 10) behind a new
   generator-style param, default SHARP (today's look, 0 px against master at the default): appended to
   `PARAM_DEFAULTS` and `CODEC_PARAMS` (never reordered; `test/ui/param_codec.test.ts` pins the order), a
   panel control beside the other border controls, a short URL key. Three values: sharp, round, mixed.
2. `mixed` is your heuristic for "when to round": propose one from what the corner's geometry gives you
   (turn angle, the sag the cap would need, neighbour clearance) and show it; it is a first offer for Levi
   to judge, so keep its thresholds as named constants.
3. Explain seed 7's 118 px (stage 2 found the rounding changes 118 px there in places not on the corner
   list): what they are, with a crop; fix if it is a fault.
4. If the compile cost of carrying both paths shows in the cold load (the three first programs' offline
   compile, `.claude/probes/K1456/s14/` on branch `k1456-s14`), say by how much; over 3% up, find a cheaper
   form (a uniform, not a second program).

Sheets for the coordinator, in `.claude/probes/K1762/s3/out/`: A_4 (`?4.FGH1HtvQeDjm6e4BII`), L
(`?3.FCBQ1H6L4-6NPbeg8HHN09w`), D_1 (`?1&tlk=border`), the daily (`?daily=1`), seed 7: sharp | round | mixed
at x8 for at least 12 corners per maze, and a list of every place `round` or `mixed` changes that is not a
tight corner. Levi's rules: never remove a border; the under pass keeps its width and heading; tight turns
keep today's ball (K1572); never trade a hook for a point.

**Checks:** default 0 px against master on the five mazes with a master-vs-master control
(`.claude/probes/K1745/a/cap_a.mjs`, ONE capture at a time); a link with the param set round-trips through
the codec; gf pass time at rest and mid-drag on A_4 within 5% of master; `npm test` and `npm run build`
green; pins moved named (the codec table pin moves: name it); no golden re-frozen.

**Done:** the param works in all three values, the default is unchanged, sheets written, checks hold.

Scope: gf's border shader sources and uniforms, `src/ui/url_state.ts`, `param_codec.ts`, the panel, tests.
Two other agents work in `gf_quick.ts`, `gf_compile_worker.ts`, `gf_pass.ts` issue order and `gf_app.ts`
load sequencing: do not touch those parts; if the quick tier (`gf_quick.ts`) needs the param too, say so in
the report instead of editing it.
## How to work

`Get-Date` first. PowerShell. Own worktree:
`git fetch -q; git worktree add -b k1762-s3 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1762-s3 origin/master`;
`node_modules` as a directory junction to the main checkout's (never `npm install`). Probe tools in
`.claude/probes/K1762/s3/` (`git add -f` tools only, never outputs). Ports 5935 to 5939. Perf lock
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