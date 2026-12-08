# K1456 S2: cut rp=gf's cold wait (the first visit after any shader change)

Levi, 2026-12-07, on "four minutes of the broken look on every first visit after any shader change is the
real problem": "Do them". S1 landed in c5ff00c23 (cold first pass 84-89 s against 95-102 s, warm 2 s; notes
`.claude/probes/K1456/s1/notes.md`, tools there: `visits.mjs`, `s1f_run.ps1`). On the live site the same
evening, a fresh desktop Chrome profile took **232 s** to gf's first pass on
`https://levi.dev/knotmaze/?4.FGH1HtvQeDjm6e4BII&rp=gf` (two agents were working on the machine; `fallback`
empty, `passes` 0 until then, today's renderer drawing meanwhile). Until gf's programs link, the player sees
today's renderer and its broken borders.

## This stage

1. **Where the wait goes, observed.** On a fresh profile per load, under the perf lock: per gf program
   (source hash, `SHADER_NAME`), compile and link time, and which are serial. K307's tools
   (`.claude/probes/K307/trace_intro.mjs`) time each program and show the GPU-process threads. Is the wait
   one program or several; does `KHR_parallel_shader_compile` run them side by side; how much is
   D3DCompile against link. Then the same on a machine under load (run a CPU load beside it) to see whether
   232 s is load alone. One table.
2. **Cut it.** You own the technique. Directions, none required: split the one large program so its parts
   compile in parallel; a small first program that draws gf's fill and borders correctly at rest (no FX, no
   route, no reveal) while the full one compiles, swapped in when ready; flattening or un-inlining what
   D3DCompile spends longest on; compiling in the idle time of an earlier visit of another link.
   The same pixels as master at rest once the full program runs: 0 px on A_4 fill and border, L and D_1
   (`PRELOAD=1`, page chrome masked, the view gate). Warm return no slower (2.0-2.1 s). Pass time at rest
   level with master (7.9 ms on A_4).
3. If a first program draws before the full one: its picture is gf's own look for what it draws (whole
   borders); list what it leaves out, with one still against the full program, for Levi.

**Done:** cold first gf picture on A_4 at most half of master's on the same day and machine, three fresh
profiles each, numbers in a table; the checks of step 2; `npm test` and `npm run build` green; pins moved
named. If no cut reaches half, report step 1's table and the best measured candidate: nothing lands.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s2 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s2 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s2/`. Ports 5975 to 5979. Two other agents are at work: K1424 s6 edits
`lkRoute` and its helpers in `src/render/gpu_field/gf_look.ts` (do not change that function's logic; moving
it whole is fine), K1725 s1 adds a renderer state line in `gf_app.ts` and the panel (keep `stats.fallback`
and `stats.passes` meaning what they mean).

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a trace, a capture or a shader source whole. Read code ONLY through the shell; the Read tool
only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock; wait inside one blocking command); a fresh `--user-data-dir` per cold load, one build per profile
(never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build.
Kill your servers and Chromes and delete your preview build directories and profiles under `$env:TEMP`
before you stop. **Never force-remove a git worktree or recursively delete a folder that holds a
`node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes, and after any
compaction (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), step 1's table, the change, the cold and warm tables, the pixel
counts, step 3's list and still if any, pins moved, what is left; then `Ledger items` and the handle fields.
