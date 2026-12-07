# K1701 phone sitting 2 (2026-12-06 night): does rp=gf slow the Pixel's physics clock?

Levi left the phone awake and unlocked for the night, on its charger (NOT on the desktop's USB): reach it
over Tailscale only (`scripts\phone.ps1 -Wireless` is already paired; the kit's readiness check does the
rest). Never wake, unlock, rotate, key or touch the phone, never restart Chrome on it. If the readiness
check says the phone is asleep, locked or unreachable, stop and report: do not work around it.

Read `.claude/probes/K1684/notes.md` (Tools, Results) and the headers of `k1684_phone.ps1`,
`k1684_phone.mjs`, `thermal_wait.mjs`, `.claude/probes/diag1206/dragcost/phone/phone.ps1` first.

## Question (ledger K1701)

Last sitting (build 8d9011d43, hot phone): sim/wall 0.25 under both renderers, worker busy 95 to 98 %,
13.4 ms/substep at 2150 MHz and about 32 at 921 MHz. Open: does rp=gf lower the fast core's clock, or did
cell order and heat.

## Runs, in order, on origin/master's HEAD (note the sha)

1. `thermal_wait.mjs` until the phone is cool (its own threshold; record the reading and the wait).
2. `k1684_phone.ps1 -Sha <sha> -Label cool -Cells "A4:gf4,A4:today" -Reps 1` (gf first).
3. `thermal_wait.mjs` again, then the same with the order swapped (`-Label cool2 -Cells "A4:today,A4:gf4"`).
4. Lane C's `.claude/probes/diag1206/dragcost/phone/phone.ps1` (K1369), per its header.
5. If time remains: one more pair of 2 and 3 (`cool3`, `cool4`).

Each is one blocking call that takes the phone lock and the perf lock itself; other agents hold the perf
lock at times: wait inside the call. Read results with `table.mjs`; never print a json whole.

## Done report

Per cell: phone temperature and core frequency at start and end, ms/substep, sim/wall, worker busy, fps,
the renderer. Then the answer, observed apart from inferred: with a cool phone and either order, does gf
change the clock or sim/wall. What could not be measured and why. Then `Ledger items`.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree:**
`git worktree add -b k1701-sit2 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1701-sit2 origin/master`,
`node_modules` as a directory junction to the main checkout's (never `npm install`). Change no file under
`src/`. Notes in `.claude/probes/K1701/notes.md` (`git add -f` notes and any tool, never outputs); commit at
each finished run. Keep device serials, IPs and Tailscale names out of every tracked file and out of your
report. Never print a tool's whole output (to a file, read 40 lines at most). Never push, never edit
LEDGER.md, never bare `git stash`. Throwaway Chrome profiles only on the desktop; kill your servers and
delete your preview build directories under `$env:TEMP` before you stop; never `git worktree remove --force`
or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.

## Stop rule

Stop when the runs are done or after 1 h 30 of wall clock, whichever first; a compaction is not a stop
(re-read this brief and your notes). On stopping: release every lock, close your probe tabs on the phone
while Chrome is in front, commit, append `## Handoff` here, report.

## Handoff (measurement agent, 2026-12-06 22:15)
Runs 1-5 done on 9ad732ca0 (cool, cool2, lane C d1206, cool3, cool4); notes in `.claude/probes/K1701/notes.md`; outputs untracked
under `.claude/probes/K1684/out/` and `.claude/probes/diag1206/dragcost/phone/out/`. No locks held, no servers left.
