# K1456 S8: finish the compile gate's checks so it can land (rp=gf cold wait, 13% sooner)

S7 (branch `k1456-s7`, code 3969571f2, handoff in `docs/design/K1456_S7_brief.md` there; tools
`.claude/probes/K1456/s7/`) made the compile worker link the first picture's programs before anything else:
A_4's cold first gf picture 43.69 -> 37.99 s (median of five), the daily 40.80 -> 37.86 s. No shader text
changes. It stopped short of its 20% bar with these checks not run. This stage runs them and changes code
only to fix what they find. S9 (`docs/design/K1456_S9_brief.md`) works on the shader beside you, on its own
branch: do not touch `src/render/gpu_field/` shader text or `gf_halves.ts`.

## Checks (all must hold)

1. **The loader anomaly.** In 2 of 11 gate cold loads S7's `t7` saw the loader go shown -> hidden at about
   0.85 s (0 of 15 on master). Capture frames (K1738's `fcap.ps1`, or S7's tools) from load to 5 s past the
   first gf picture on at least 12 cold gate loads and 6 master loads, A_4
   (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`). Find what `t7` saw from records (is the loader really hidden; is
   anything else drawn; is it a measurement artifact). View the frames yourself. No blank frame, no frame
   of today's renderer, the loader up until gf's first picture: if the gate breaks that, fix it; if master
   does it too, say so with the frames.
2. **Warm return** on A_4, five loads each, master and gate interleaved: gate no slower (median within 0.1 s).
3. **0 px against master at rest** on A_4, L (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1
   (`?1&tlk=border&rp=gf&gfh=1`), `PRELOAD=1`, `&phw=0`, master-vs-master control
   (`.claude/probes/K1456/s6/px6.ps1`).
4. **Across the reveal's end and each later program swap** on a cold gate load: no visible change, no hitch
   longer than master's (frame capture; say the longest frame for each).
5. `gfx=compile` and `gfx=lost` still fall back in master's time (one cold load each, both builds).
6. `npm test`, `npm run build` green; pins moved named (no golden re-frozen).

**Done:** all six hold on `k1456-s8`'s tip: report "landable". Otherwise report what failed.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s8 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s8 k1456-s7`
(the branch holds S7's commits on top of master), work ONLY there; `node_modules` as a directory junction
to the main checkout's (never `npm install`). Probe tools in `.claude/probes/K1456/s8/`. Ports 5975 to 5979.

**The perf lock goes stale at 30 minutes and another agent (S9) shares it:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking command. Never
delete another owner's lock.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or shader
source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Wait for a batch inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock; a fresh `--user-data-dir` per cold load (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Never
terminate the compile worker mid-link. Commit WIP at every milestone, the first within 30 minutes
(`git add -f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md,
never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 1.5 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 50
lines: verdict first, each check's numbers, the frame paths, pins moved; then `Ledger items` and the
handle fields.
