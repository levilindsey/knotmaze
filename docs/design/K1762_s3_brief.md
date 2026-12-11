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

## Handoff

(s3 agent, 2026-12-11, stopped at the 2 h cap; restarted 01:42 after the 01:30 reboot.) Branch `k1762-s3`
off 51ebba995; probes and logs in `.claude/probes/K1762/s3/` (outputs untracked under `out/`).

**What landed on the branch.** `tightCorners` (`tcn`): `sharp` (default, master's look), `round` (s2's
sag cap on every tight corner) and `mixed`, appended to `CODEC_PARAMS`, in `PARAM_DEFAULTS`, a panel row
("Tight corners", after the border colour) and the daily's exempt looks. CPU only: `solveGfCorners` applies
the sag cap when `kCap` is on (`GfOpts.tightCorners`, else `look.tightCorners`). No GLSL changed, so the
compile cost is 0 and the quick tier needs nothing; `gf_app.ts` changed only its rebuild key (`tightSeen`),
not its load order. `mixed` = `gfMixRound(theta, sagWant, clr)` in tables.ts: round only where the turn is
at least `GF_MIX_TH` 70 deg (a hairpin keeps its ball, K1572), the wanted sag is at most `GF_MIX_SAG` 2.5 x
`GF_KSAG` (a sag the cap would cut deeply keeps its point rather than flatten a hook) and the clearance to
the nearest other thread is at least `GF_MIX_CLR` 0.5 h (no rounding that would crowd a border).

**Checks.**
- Default vs master: 0 px on A_4, L (cap_a3: pre, on, nogold), D_1, daily 1 (cap3 stills), with master
  vs master 0 px on each; seed 7 too (`out/s7/`, cap3 stills, `out/s7_cmp.log`). CPU side: `tbl_eq.mts` finds the default's
  prefix and corners equal to master's, field by field, on A_4, L, D_1 and daily 1 (`out/tbl_eq.log`).
- Codec: `url_codec.test.ts` round-trips a link with `tcn=round` and `tcn=mixed`.
- gf GPU ms on A_4 (drag10, 3 rounds each, under the perf lock but with captures running): rest master
  7.15 / branch 6.84; drag mean 14.26 / 13.73, drag p50 12.38-12.40 on both (`out/drag.log`, `out/drag/`).
- `npm test` 264 files / 3334 tests green, `npm run build` green (`out/test.log`, `out/build.log`).
- Pins moved: the codec table pin (`param_codec.test.ts`), `url_codec.test.ts`'s defaults table and
  OVERRIDE_KEYS (`tcn`), `daily_link.test.ts`'s exempt list and counts (272/84/188). No golden re-frozen.
- Seed 7's 118 px (s2): all on DOM chrome, the menu and compass buttons' antialiasing across loads
  (`out/s7_compass_t.png`); D_1's sheet run had 42 such clusters on the menu button (`out/sheets/D_1_other.png`).

**Sheets** (`out/sheets/<maze>_sheet_<p>.png`, columns sharp | round | mixed at x8, `changes.txt`): A_4
(40 capped, mixed keeps 22), L (0 capped: 12 tightest uncapped corners, all three equal), D_1 (14, 3),
seed 7 (`out/sheets_s7/`, 11, 1). Mixed never changed a corner it keeps sharp; no change away from a tight
corner but DOM chrome. OPEN: seed 7's round and mixed loads changed NO pixel over 6 levels at any of its
11 capped corners (their 14,074 px are a "loo..." toast and menu chrome, `out/sheets_s7/S7_other.png`);
observed, not explained (corners off screen or a sub-threshold sag are guesses). Look before landing.

**Not done.** Daily 1's sheet: its round load (`?daily=1...&tcn=round`) never reached a gf pass in 14 min
(02:53-03:07, cap3 had no failure logging then; it has now). Master's D_1 PRELOAD load hung the same way in
cap_a3 earlier, so it is not shown to be the branch's; cause undiagnosed.

**Next.** Levi judges sharp | round | mixed on the sheets (mixed's three thresholds are his call); capture
daily 1's round and mixed (`LINKS=dy`, tags `r`/`x`, `TMO=240000`) and run `s3sheets.mjs` for it; then
land on master by cherry-pick (master has moved past 51ebba995: re-append `tightCorners` after any new
codec param and re-run the pins).