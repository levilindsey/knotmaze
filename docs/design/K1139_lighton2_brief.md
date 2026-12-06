# K1139 light-on, stage 2: finish the bar

Continue branch `k1139-lighton` (worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1139-lighton`,
last commit 1ed923db5; code 6dfaead16). Read `docs/design/K1139_lighton_brief.md` there (the bar and its
`## Handoff`) and `.claude/probes/K1139/lighton/notes.md` first. The stage before made the light stay on
across a move in both renderers (rt.mjs: fade 1.000, crests 0.001 world) and stopped at its cap.

## What is left, in this order

1. **Stills.** With no move made, A_4 differs from master (today's renderer 938 px, gf 2437 px); L is 0 px.
   Observed: `pulseShift` reads 0.842 with no move, so a vote ran during the load. Find which declaration
   cast it (measure, do not guess), then make the shift change only when the head changed between
   declarations. Bar: 0 px against master on A_4 and L in both renderers, pulses pinned; rt.mjs still passes
   (fade at least 0.95, crests at most 0.05 world, 5 moves, both renderers).
2. **Scene capture.** `captureScene`/`restoreScene` carry `pulseShift`, `pulseFadeBase`, `pulseFadeEnd` and
   `pulseDot` (a test that a restored scene paints the same pulses).
3. **rt.mjs's "ghost worst Infinity"** on e238/e167: explain it (a tool fault or a real doubled pulse) and fix
   whichever it is.
4. **Perf**, under the perf lock (`run_all.ps1 -Steps perf`): gf pass time on A_4 and rest GPU ms/s level
   against master; K1649's region-only redraw and the pulses' sleep at rest still work.
5. **Strips** re-shot on the final HEAD (x3, 8 frames across a move, today and gf, fork3 and x4, before above
   after) on the page `.claude/probes/K1139/lighton/out/page/index.html`, plus one strip of a move where a
   side branch's direction flips (the crossfade), at x4. View every strip; report anything that pops, steps
   or reverses. The flipped-arm crossfade stays as built: it goes to Levi as a look with that strip.
6. `npm test`, `npm run build` green; no golden re-frozen except paint pins the shader change itself moves
   (name each).

**Done** = 1 to 6 hold. Do not push; the coordinator views the strips and lands it.

## Done report

Verdict first: ready to show Levi, yes or no. The bar's numbers as a table, the page's path, what you saw in
each strip, what is left. Then `Ledger items` and the handle fields.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the worktree above (it exists; `git status` must be clean; do not
rebase it). Ports 5930 to 5934. Another run (Muse, K1704) edits `src/physics/`: stay out of it.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines;
`npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60
lines; never read a json, a log or a capture whole; view composited strips one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); look shots pass `&snd=none` and wait for
`__knotGf.stats.passes > 0`; every timing and pixel-exact capture under the perf lock
(`scripts/perf_lock.ps1`; never delete another owner's lock; wait inside one blocking command); refuse a busy
port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes and delete your preview build
directories under `$env:TEMP` before you stop. **Never `git worktree remove --force` or `Remove-Item -Recurse`
a folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes,
and after any compaction, with notes in `.claude/probes/K1139/lighton/notes.md` (`git add -f` for probe
tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone.
Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here (copy this file into your
branch first), commit, and report as under Done report.
