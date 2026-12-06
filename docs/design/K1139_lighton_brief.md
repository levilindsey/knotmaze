# K1139 light-on stage: the pulse light stays on across a move

Both renderers (today's and `rp=gf`). Start from `docs/design/diag_1206_pulses.md` (the diagnosis; section 3
is this stage) and its tools in `.claude/probes/diag1206/pulses/` (`rt.mjs`, `phase.py`, `strips.mjs`,
`kymo.py`; its outputs are in worktree `.claude/worktrees/diag-pulses`, untracked).

## What Levi said

2026-11-03: "we have to make pulses animate correctly"; his Q3: no dim moment.

## The fault (observed, 2026-12-06)

1. Every move turns all the pulse light off at the tap and fades it back about 0.45 s after arrival: the fade
   restarts whenever the pulse key changes (`paint_state.ts` 505-516, 843-848; `fabric_maze_renderer.ts`
   4108-4149).
2. Under that fade the crests jump: they are placed by distance from the head, so a move shifts them by the
   run length modulo the 2.5-world spacing (`paint_math.ts` 1520-1541, `gf_look.ts` 2595), and the walked arm
   reverses direction. The fade exists to hide this; removing the fade alone trades the blackout for a pop.

## This stage

Keep the light on: shift the pulse clocks by the run length so crests on arms lit before and after a move
keep their world positions; fade only arms that join or leave the lit tree, and the walked arm (a born time
per pulse row); keep the paint clock running during a move. You own the technique. Speed, the split at forks,
the direction behind the head and the brightness through joints are right today and stay as they are. The
CPU mirror (`paint_math.ts`) and its tests move with the shader. K1649's region-only redraw and the pulses'
sleep at rest must keep working (rest GPU cost level).

**Done:**
- `rt.mjs`: per-arm fade at least 0.95 on every frame from 100 ms before to 1 s after each of 5 moves, on
  arms lit before and after; crests on those arms move at most 0.05 world across the tap; both renderers.
- Frame strips (x3, 8 frames across a move, today and gf, fork3 and x4 stands) on a page
  `.claude/probes/K1139/lighton/out/page/index.html`, before above after; view every strip yourself and report
  anything that pops, steps or reverses where it should not.
- Stills with no move: 0 px against master on A_4 and L in both renderers (pulses pinned), the golden and
  paint tests green, `npm test`, `npm run build`; gf pass time on A_4 and rest GPU ms/s level under the perf
  lock.

## Done report

Verdict first: ready to show Levi, yes or no. The change in five lines, the bar's numbers, the page's path,
what you saw in the strips, tests, what is left. Then `Ledger items` and the handle fields.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree before anything else:**
`git worktree add -b k1139-lighton C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1139-lighton origin/master`,
then work ONLY there (not in the folder you start in); `node_modules` as a directory junction to the main
checkout's (never `npm install`). Probe tools in `.claude/probes/K1139/lighton/`. Ports 5930 to 5934. Another agent
(K1695) works in `gpu_field/tables.ts`: stay out of it.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets, one image at a time. Read code
ONLY through the shell (Select-String, Get-Content ranges); the Read tool only on the exact file just before
an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); shots pass `&snd=none`; every timing and pixel-exact
capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's lock); refuse a busy port
and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes and delete your preview build
directories under `$env:TEMP` before you stop. **Never `git worktree remove --force` or `Remove-Item
-Recurse` a folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30
minutes, and after any compaction, with a short `.claude/probes/K1139/lighton/notes.md` (`git add -f` for probe
tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone.
Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.
