# K1732 stage 1: under rp=gf, never draw today's renderer while gf compiles

Levi, 2026-12-08, on a phone screenshot of `https://levi.dev/knotmaze/?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1` during the
cold compile (today's renderer drawing the link's border look as thin broken strokes), told that the page draws
today's renderer while gf's shaders compile: "It should not do that!". Twice now he has read that picture as
"the borders are broken again". K1725 s1 (a054cce7b) added the state line (`src/render/gpu_field/gf_status.ts`:
loading / compiling N s / ready, waiting for the reveal / on / off: reason).

## This stage

1. When `rp=gf` is asked for, the maze is not shown by today's renderer while gf's state is loading, compiling
   or waiting. Instead: the loading trefoil (`src/ui/loader.ts`) stays up over the backdrop, with the state
   line under it in plain words and the seconds counting ("Preparing the new renderer, 42 s. The first visit
   takes a few minutes; later visits about two seconds."). The first maze picture the player sees is gf's.
   You own the technique (hold the canvas hidden, hold the reveal, or not build today's renderer's picture at
   all); the physics settle and the reveal must not be spent behind the loader: the appearance reveal plays
   when gf first draws, as it does on a warm load today.
2. A way out: a small button under the line, "Show it with the old renderer", which drops the hold for this
   page load (today's behaviour). On `off: <reason>` (any fallback) the hold drops by itself and the line
   stays, as K1725 shows it.
3. Warm loads (about 2 s) must not flash the long sentence: show only the trefoil for the first 3 s.
4. Nothing changes without `rp=gf`, and nothing changes in what gf draws.

**Checks:** desktop Chrome at 411 x 753 dsf 2, A_4 with `&rp=gf&gfh=1`: a fresh profile (cold) shows the
trefoil and the counting line, never today's renderer's maze (screenshots at 5 s, 30 s, and at the switch),
then gf with its reveal; a warm return shows no sentence; each `gfx=` fault (compile, nogl2, lost, worker,
load) drops the hold with the reason; `gfx=hang` keeps the loader and the button works. 0 px against master
at rest once gf draws (A_4, `PRELOAD=1`, page chrome masked, `&phw=0`). One screenshot per case, viewed.

**Done:** the checks; `npm test`, `npm run build` green; no golden re-frozen (name each pin moved). If the
reveal cannot be held without touching physics pins, stop and report.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1732-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1732-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1732/` (K1725's are in `.claude/probes/K1725/`: `status_shots.mjs`). Ports 5960 to
5964. Another agent (K1456 S3) edits gf's shader sources (`gf_look.ts`, `gf_glsl.ts`, `gf_pass.ts`): stay out
of them.

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a capture or a shader source whole. Read code ONLY through the shell; the Read tool only on
the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); refuse a busy port and check the listener is your
build; throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); pixel-exact captures
under the perf lock (`scripts/perf_lock.ps1`; wait inside one blocking command). Kill your servers and
Chromes and delete your preview build directories and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP
at every milestone, the first within 30 minutes, and after any compaction (`git add -f` for probe tools,
never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone.
Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), the change, the screenshot paths, pins moved, what is left; then
`Ledger items` and the handle fields.
