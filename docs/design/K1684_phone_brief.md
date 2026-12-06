# K1684 + K1689 + K1369: the phone sitting of 2026-12-06 (measure only)

Levi (2026-12-06): the Pixel is on its charger, awake, reachable over Tailscale (`scripts/phone.ps1` already
reconnected it at 12:21; `scripts/phone_pass.ps1 -Phase check` then failed only on "touched 0 s ago"). **You
are the only agent allowed on the phone today.** Measure only: nothing in `src/` is committed.

Read first, in ranges: `.claude/rules/probes-phone.md` (the guard, the kit, its lore), then
`node $HOME/Repositories/claude-config/tools/ledger.mjs show K1684 K1689 K1369 K1367 K1680 K1649 --repo .`
(read only) and the probes those items name (K1369's phone drag probe is the model for a drag measure).

## Rules of the phone (binding)

Never wake, unlock or send a touch or key to the phone; never restart its Chrome; never change its settings.
Every runner first passes the kit's readiness check (`phone_ready.mjs`; `-WaitReady` waits for the 120 quiet
seconds); open only your own tab the way the kit does; stop at once if the watchdog trips (a touch, a lock,
another app in front) and retry once after 15 quiet minutes. Take the phone lock
(`.claude/probes/agents/phone_lock_take.ps1`) and release it at the end. Leave the phone as you found it:
close your tab, the launcher in front, your reverse tunnels and forwards removed. Device serials, IPs and
Tailscale names never go into a tracked file or your report. Start the adb server from a file-redirected
foreground command, never from a piped or background one.

## Measures (today's master, built once with `scripts/preview.ps1`, served through the kit's tunnels)

Maze A_4's link and Levi's link `3.FGH1HtvQeDjm6e4BII`, `rp=gf&gfh=1`, `snd=none`. Drags are synthetic
(page-side, through the app's own probe hooks as K1369's probe does), never touches on the phone.

1. **K1369 baseline:** a 20 s drag under rp=gf and under today's renderer: sim/wall, fps, gf pass ms, table
   installs per second, the worker's step time. Three interleaved reps each.
2. **K1684:** the same drag under rp=gf with the snapshot channel at 4 slices (the default since ee4851e71)
   against 0 (`GfOpts.chanPool`; find its URL param or probe hook): sim/wall and installs per second, three
   interleaved reps. Verdict: does 4 slow the phone's physics (beyond the reps' spread)?
3. **K1689:** at rest with pulses asleep, rp=gf: GPU ms per second and fps, as K1649 stage 1 measured on the
   desktop (48beeb60f), three reps.
4. **Cold load, if time allows (K1456):** one first load of rp=gf after the kit's normal start (do not clear
   the phone's Chrome data): time to the first gf composite and the longest main-thread block.
5. If lane C of `docs/design/diag_1206_brief.md` has committed a phone probe on branch `diag-dragcost`
   (`git log diag-dragcost -3 --stat`), run it last and report its numbers; if not there yet, skip it.

## Done report

A table per measure (median and spread of the reps, each labelled with its link and build SHA), the verdicts
in one line each (K1684: keep 4 or set 0 on the phone; K1689: matches the desktop or not; K1369: today's
sim/wall against the ledger's 0.29 to 0.32), what could not be measured and why, the state you left the phone
in. Then `Ledger items` and the handle fields. Notes and tools in `.claude/probes/K1684/` (`git add -f`
tools and `notes.md`, never outputs).

## How to work

`Get-Date` first. PowerShell. **Make your own worktree before anything else:**
`git worktree add -b k1684-phone C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1684-phone origin/master`,
then work ONLY there (not in the folder you start in); `node_modules` as a directory junction to the main
checkout's (never `npm install`). Six other agents use the desktop (ports 5860 to 5930): the phone's numbers
do not need the desktop's perf lock, but your build does not run under it either; use the kit's ports
(5480 to 5489). **Keep your context small:** never print a tool's whole output: long output to a file, read at
most 40 lines of it; Get-Content ranges of at most 60 lines; never read a json, a log or a trace whole. Read
code only through the shell. Commit notes within 30 minutes and at each measure. Never push, never bare
`git stash`, never edit LEDGER.md. **Never `git worktree remove --force` or `Remove-Item -Recurse` a folder
that holds a `node_modules` junction.**

## Stop rule

Stop when the measures are in or after 90 minutes of wall clock, whichever first; a tripped watchdog that
does not clear after its one retry is also a stop (report what was measured). A compaction is not a stop:
re-read this brief, your notes and `git log`.
