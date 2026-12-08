# K1456 S1f: does Chrome keep c2's compiled program? (rp=gf cold compile)

S1e (`docs/design/K1456_S1e_brief.md` Handoff on branch `k1456-s1`, last commit b18e569ff; notes
`.claude/probes/K1456/s1/notes.md` "## S1e") left candidate c2 at 0 px on all seven comparisons, pass
floors level, tests and build green, cold link 0.853 of master's (same-day control 0.855).

One observation there decides landing and was not followed: **in every new Chrome on the same profile,
master's program loaded warm (about 2 s) and c2's compiled cold (79-86 s).** If Chrome does not keep c2's
program across restarts, a returning player pays the cold compile on every visit: far worse than master,
whatever the cold link says.

## This stage

1. Observed, each build alone in its own fresh throwaway profile (never both builds in one profile): load
   A_4 to the first gf pass, close Chrome cleanly, wait, open a new Chrome on the same profile, load again.
   Time to first gf pass on visit 1, 2 and 3. Do it for master and for c2, twice each, under the perf lock.
   Serve each build from the same origin and port across its visits (the cache is keyed by origin).
2. If c2 is warm on visit 2 alone in its profile: S1e's observation was two builds sharing one origin's
   cache. Say so with the numbers; then c2 is landable on this point.
3. If c2 stays cold: find why, observed (program binary size against Chrome's per-entry or per-origin cache
   limit: `getProgramParameter`/`KHR_parallel_shader_compile` timing, the profile's `GPUCache` and
   `ShaderCache` sizes after each visit, master's against c2's; which fold moves it across the line, by the
   same test per fold). Fix it if a fold can be dropped while keeping 0 px and the level floors; otherwise
   report.

**Done, landable:** c2 (or the reduced candidate) warm on visits 2 and 3 within 1.5x of master's warm time,
both repeats; and if the source changed from b18e569ff: 0 px on A_4 fill and border at rest (PRELOAD=1),
floors level, `npm test` and `npm run build` green, pins listed. Report visit tables either way.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s1` (branch `k1456-s1`; never `npm install`).
Ports 5970 to 5974. Perf lock through `scripts/perf_lock.ps1`; never delete another owner's lock.

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a capture or a shader source whole. Read code ONLY through the shell; the Read tool only on
the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); start previews one at a time. Kill your servers and Chromes and
delete your preview build directories and profiles under `$env:TEMP` before you stop. **Never force-remove
a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every
milestone and after any compaction (`git add -f` for probe tools, never their outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or is shown not to, or after 2 h of wall clock, whichever first. A compaction is not a
stop: re-read this brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here,
commit, and report: verdict first (landable, yes or no), the visit tables, the cause if cold, any source
change and its checks, what is left; then `Ledger items` and the handle fields.

## Handoff (15:12, 2026-12-07; claude agent, coordinating session 01SUPGULDxvE5gKXozfaFaFG)

**Done holds: c2 is landable on this point.** Source unchanged from b18e569ff, so no pixel, test or build re-check
was needed. Each build alone in its own fresh profile and origin, twice, under the perf lock: first gf pass on
visits 1/2/3, s: m r1 101.92 / 2.344 / 2.286; c2 r1 88.863 / 2.087 / 2.025; m r2 94.83 / 1.982 / 1.991; c2 r2
84.287 / 2.111 / 2.039. c2's warm visits are 0.87-1.06x master's warm mean (bar 1.5x). Extra run, both builds in
one fresh profile and one origin, visits alternating: m 96.42 cold, c2 79.149 cold, m 2.373, c2 2.375: both kept.
So S1e's cold c2 was neither c2's nor two builds sharing a cache as such; S1e's profile held about six builds'
programs. Inferred, not tested: Chrome dropped c2's from a crowded profile cache on load. Tables and the
reasoning: `.claude/probes/K1456/s1/notes.md` ## S1f. Tools: visits.mjs, s1f_run.ps1, s1f_seq.ps1, s1f_table.mjs.
Servers stopped; builds and profiles under `$env:TEMP\k1456s1f_*` deleted; no lock held.
Left: the landing decision on c2 (cold link 0.853 against the 0.85 bar, from S1e) and, optionally, replaying S1e's
build set into one profile to confirm the crowded-cache cause.
