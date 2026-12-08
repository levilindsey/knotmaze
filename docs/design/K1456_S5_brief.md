# K1456 S5: the first gf picture waits for one cold compile, not two (rp=gf)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". S4
(`docs/design/K1456_S4_brief.md` `## Handoff` on branch `k1456-s3`, last commit 057a51754; tools in
`.claude/probes/K1456/s4/` there) measured on master 0580a917a, fresh profiles, load about 10%: A_4's first
gf picture at 171 / 185 / 186 s, against 85 / 93 s with `&am=instant`. Observed: the compile worker builds
one program at a time, `look` first (77 to 93 s), then `look+reveal` (82 to 90 s), and the first picture
waits for `look+reveal`. Inferred, not yet tested: `GfPass.priority()` (`src/render/gpu_field/gf_pass.ts`,
about line 424; pinned by `test/render/gf_compile.test.ts:93`) puts the program the reveal ENDS on first, an
order K1472 s2 chose when today's renderer played the reveal during the compile. Since K1732 (ec4bc921a)
the loader holds until gf's first picture, so that order costs a whole compile before anything shows.

## This stage

1. **Confirm the cause, observed:** on one fresh profile, log per program its compile start and end and the
   time of the first gf pass, and say which program the first pass ran. One table.
2. **Fix it.** You own the technique. The expected one: while gf has not drawn, compile first the program
   the first picture needs (the reveal's own when a reveal will play), the other after. Check what S4 only
   read: once the reveal ends and `look` is not ready yet, gf keeps drawing (with the ready program) with
   the right picture, no flash, no return to today's renderer, no hitch beyond one frame when `look`
   swaps in. If that does not hold, fix it or report it: do not land a version that shows a wrong frame.
3. Also report, without building: what else sits between page load and the first compile's start (the
   85 s case: is all of it FXC on one program?).

**Checks:** cold first gf picture on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`), three fresh profiles each
for master and the fix, same hour, the machine's load noted; the same on A_4 `&am=instant` and on a bare
daily (`?daily=1&rp=gf&gfh=1`) so no case got slower; warm return no slower (about 2.5 s); 0 px against
master at rest on A_4, L (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1 (`?1&tlk=border&rp=gf&gfh=1`),
`PRELOAD=1`, page chrome masked, `&phw=0`, a master against master control; a frame capture across the
reveal's end on a cold profile (every frame gf's, none blank or today's renderer).

**Done:** A_4's cold first gf picture cut by at least a third against master the same hour, no checked case
slower, the checks above, `npm test` and `npm run build` green, every pin moved named (the compile-order
test moves on purpose; no golden re-frozen). Otherwise nothing lands: report step 1's table and why.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s5 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s5 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s5/` (copy what you need from `k1456-s3`'s `s1/` and `s4/` with
`git show k1456-s3:<path>`). Ports 5975 to 5979. No other agent is editing `src/` now.

**The perf lock goes stale at 30 minutes and another agent then takes it:** hold it for at most 25 minutes
at a time, release and re-take between batches. Never delete another owner's lock; wait inside one blocking
command.

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a trace, a capture or a shader source whole. Read code ONLY through the shell; the Read tool
only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`); a fresh `--user-data-dir` per
cold load, one build per profile (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and
check the listener is your build. Kill your servers and Chromes and delete your preview build directories
and profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes,
and after any compaction (`git add -f` for probe tools, never their outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), step 1's table, the change, the cold and warm tables, the pixel
counts, the reveal-end capture, pins moved, step 3, what is left; then `Ledger items` and the handle fields.
