# K1456 S6: split gf's large program in two, so the cold compile halves (rp=gf)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". S5 landed
in 40ef4aae3: the first gf picture now waits for one cold compile (A_4 about 110 s, daily about 105 s,
fresh desktop profile), nearly all of it FXC on one fragment program (84 to 121 s in the page). S3 and S4
(handoffs in `docs/design/K1456_S3_brief.md` and `K1456_S4_brief.md` on branch `k1456-s3`, last commit
057a51754; tools `.claude/probes/K1456/s3/` and `s4/` there) measured offline, alone: the whole program
63.4 s; split at the layers/look boundary, the layers half 23.8 s and the look half 11.9 s (35.7 s in
series, a 44% cut; more if the halves compile side by side, though S3 saw side-by-side FXC compiles slow
each other 3 to 4 times). S4's sizing of what the split needs: the first pass writes the loop's `ink` and
`cov` as full floats plus the look's inputs (`lab`, `lkJb`, `lkSb`, `lkKb`, `lkKib`, `lkCs`); that does not
fit one RGBA32UI attachment, and a K1468 code comment says ANGLE's D3D11 link only compiled the
one-attachment layout. The cost at rest of the extra full-screen pass is unmeasured.

## This stage

1. **Feasibility first, cheap (at most 40 minutes):** the split's two halves as real programs in a
   throwaway page build: do both link on ANGLE D3D11 with the attachments the split needs (two attachments,
   or one wider one, or the inputs recomputed in the second pass, your choice), and what does the second
   pass cost at rest (gf pass time on A_4, master against split)? If the link fails or the rest cost rises
   by more than 15%, stop here and report: nothing lands.
2. **Build it** for the programs the first picture and the rest state use (the reveal's program needs its
   own split: S5's order compiles it first). You own the technique, including whether the two halves
   compile in series or side by side (measure in the page, not offline) and whether the split is used only
   until the one-program version is ready in the background.
3. Report the phone question without touching the phone: does the split change anything a GLSL-native
   driver (no FXC) would care about?

**Checks:** 0 px against master at rest on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`), L
(`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1 (`?1&tlk=border&rp=gf&gfh=1`), `PRELOAD=1`, page chrome
masked, `&phw=0`, a master against master control (S5's `px.ps1`, `batch4.ps1` in
`.claude/probes/K1456/s5/`); 0 px mid-reveal at one fixed reveal time if the tool can pin it, else a
frame capture across the reveal viewed by you; cold first gf picture on A_4 and the daily
(`?daily=1&rp=gf&gfh=1`), three fresh profiles each for master and the split, interleaved, load noted;
warm return no slower (about 1.8 s); gf pass time at rest and mid-drag on A_4 within 15% of master.

**Done:** A_4's cold first gf picture cut by at least 30% against master the same hour, the checks above,
`npm test` and `npm run build` green, every pin moved named (no golden re-frozen). Otherwise nothing
lands: report step 1's numbers, what blocked, and what a next stage would need.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s6 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s6 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s6/` (S5's are on master; S3/S4's via `git show k1456-s3:<path>`). Ports
5975 to 5979. No other agent is editing `src/` now.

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
folder that holds a `node_modules` junction.** Commit WIP on branch `k1456-s6` at every milestone, the
first within 30 minutes, and after any compaction (`git add -f` for probe tools, never their outputs).
Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only.

## Stop rule

Stop when Done holds, when step 1 says stop, or after 2 h of wall clock, whichever first. A compaction is
not a stop: re-read this brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff`
here, commit, and report: verdict first (landable, yes or no), step 1's numbers, the change, the cold,
warm and pass-time tables, the pixel counts, pins moved, step 3, what is left; then `Ledger items` and the
handle fields.
