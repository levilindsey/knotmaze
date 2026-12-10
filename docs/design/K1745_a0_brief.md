# K1745 stage a0: delete `rp=sdf` and `gln` (first deletion stage)

Levi, 2026-12-08: "we should delete the old rendered logic entirely. It is unusably broken". The inventory
and staged plan are `docs/design/K1745_plan.md` (read the parts on `rp=sdf` and `gln` only; its 100.3 s cold
figure is stale). Since the plan: Levi continues cursive, so `label/` and the field label/band code STAY
until cursive is ported to gf. This stage removes only the two dead paths: the `rp=sdf` renderer and the
`gln` option, with everything only they use (source, shaders, tests, fixtures, probes hooks, URL/codec
handling, panel entries, lore lines in `.claude/rules/` and CLAUDE.md's file list).

## This stage

1. List what `rp=sdf` and `gln` reach (files, exports, params, tests), and what else uses each piece. State
   the list in the handoff. Anything shared with today's default renderer, `rp=gf` or cursive stays.
2. Delete. A link that still says `rp=sdf` or `gln=...` must load the default picture, not throw (pre-launch:
   no back-compat machinery, but no crash). If either is a codec param (`CODEC_PARAMS`), follow CLAUDE.md's
   rule for a removal (it bumps `CODEC_VERSION`; name it), or leave the table entry inert if that is what
   keeps the pins: say which and why.
3. Nothing drawn changes: the default renderer and `rp=gf` draw the same pixels as master.

Another agent (K1456 S11) is editing `src/render/gpu_field/` now (`gf_app.ts`, `gf_pass.ts`, `gf_halves.ts`,
`gf_glsl.ts`, `gf_compile_worker.ts`). If a deletion must touch one of those, make it the smallest possible
edit and list each such line in the handoff.

**Checks:** `npm test` and `npm run build` green (goldens byte-identical, none re-frozen; pins moved named);
0 px against master at rest on A_4 (`?4.FGH1HtvQeDjm6e4BII`), L (`?3.FCBQ1H6L4-6NPbeg8HHN09w`) and D_1
(`?1&tlk=border`), each on the default renderer and with `&rp=gf&gfh=1`, with a master-vs-master control
(`.claude/probes/K1456/s6/px6.ps1`; warm each build's profile on the link before taking the lock); a
`?1&rp=sdf` link and a `?1&gln=1` link load the default picture with no console error; bundle size before and
after (`dist/assets/*.js`, bytes); lines of source and tests removed; `git grep -n "rp=sdf\|gln"` shows no
live use left (list what remains and why).

**Done:** the checks hold. Otherwise report what failed; nothing lands.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1745-a0 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1745-a0 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1745/a0/`. Ports 5990 to 5994.

**The perf lock is shared with another agent (K1456 S11) and goes stale at 30 minutes:** hold it at most 20
minutes at a time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking
command. Never delete another owner's lock. Build and warm outside the lock. Run `npm test` only while you
hold the lock (it loads the machine and would spoil the other agent's timings).

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or shader
source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Wait for a batch inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
pixel-exact capture under the perf lock; a fresh `--user-data-dir` per build (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit
WIP at every milestone, the first within 30 minutes (`git add -f` for probe tools, never outputs). Never
push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Do not change any look. Helpers
on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 45 lines:
verdict first (landable, yes or no), what was deleted (files, lines, bytes), what stayed and why, each
check's numbers, pins moved, any line touched in `src/render/gpu_field/`; then `Ledger items` and the handle
fields.
