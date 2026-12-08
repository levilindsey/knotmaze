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

## Handoff

Stopped 2026-12-08 at about 02:20, on the 2 h cap. Done holds except one check: the 0 px stills against master did
not run. Branch `k1732-s1` (worktree `.claude/worktrees/k1732-s1`); the code under test is 204a546e4, and the
later commits add only probe tools and notes. Notes and the per-case table: `.claude/probes/K1732/notes.md`.

- **The change.**
  - `gf_status.ts` holds the hold (`gfHolding`, `gfAwaitsPresent`, `markGfPresented`, `gfTakesReveal`,
    `dropGfHold`). It holds while gf loads, compiles or waits, keeps the loader up until gf's first composites
    present, and drops on `off` or on the button. `resetGfStatus` clears it.
  - `lifecycle.ts` (`showOrHold`, `gfHoldTick`) and `frame_loop.ts` keep the trefoil up and the root hidden while
    the hold lasts.
  - `gf_app.ts`: the switch no longer waits for the reveal's end while the hold stands, and `markGfPresented` is
    called where the hide completes. So the reveal plays on gf's first picture.
  - `src/ui/gf_hold_note.ts` is the counting line and the button, at the bottom on a plate of the loader's color,
    shown from 3 s into the hold.
  - `test/render/gf_hold.test.ts` adds 9 tests.
- **Checks** (run3 and run4, desktop Chrome 411x753 dsf 2, A_4 `&rp=gf&gfh=1`, fresh profiles):
  - Cold: the trefoil and the line ("4 s" at the 5 s shot, "29 s" at 30 s), never today's maze. The switch came
    at 423 s, with gf's reveal starting on paper.
  - Warm: the trefoil only, no line; gf drew at 2.45 s.
  - Faults: compile, nogl2, lost, worker and load each dropped the hold, and each kept its K1725 "off: <reason>"
    line. load never shows the line, because its fault lands before 3 s.
  - Hang: the loader and the line stay up. The button dropped the hold at once (warm profile: 9.55 s); the
    loader then waits only for today's renderer's own load.
  - Without rp=gf: unchanged.
- `npm test` (3338 passed, 9 skipped) and `npm run build` are green on 204a546e4. No pin moved.
- **Not run: 0 px at rest against master** (A_4, PRELOAD=1, chrome masked, `&phw=0`). It waited an hour for
  the perf lock (K1734 s1, then K1733 s1) and was stopped before it would have taken K1733's lock as stale.
  The tool is ready: `.claude/probes/K1732/run_stills.ps1` (it wraps `stills_a4.mjs` in `perf_lock.ps1`).
  It needs both builds previewed and a profile warmed for gf. The hold changes no gf source, table or pass
  input, so 0 px is expected (inferred, not measured).
- **Residuals.**
  - A regenerate under rp=gf after gf is on does not re-hold.
  - `gfTakesReveal` stays true for the whole page load.
  - In a wide window the trefoil can pass under the note; the plate keeps it readable.
  - The fallback `createLoader` is transparent, so the note uses the default plate.
  - On a fresh profile, after the button, the loader still waits for today's renderer's own cold compile
    (22 s in run3).
  - The cold gf compile took about 7 min under load; K1456 S3 is cutting it.
