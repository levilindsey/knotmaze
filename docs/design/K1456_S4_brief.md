# K1456 S4: cut the corner faces' loop out of FXC's bill (rp=gf cold wait)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". S3
(`docs/design/K1456_S3_brief.md`, its `## Handoff` and `.claude/probes/K1456/s3/notes.md` on branch
`k1456-s3`, last commit 9d0103cfe) measured FXC offline: the cold wait is FXC's optimizer on the one large
fragment program (i0); `layers()` (`src/render/gpu_field/gf_glsl.ts`, about line 1716) is 93% of it; with
the corner faces' loop (`lay_faces`: `fi < 3*nk`, its m loop, armBur and fillBur) removed, i0 compiled in
53.9 s against 211.7 s for the base in the batch before (taken under load, no base in the same batch).
A split into two programs at the layers/look boundary compiled in 26.8 s and 18.6 s side by side. Ruled
out: the optimization level, `[loop]`, `[branch]`, ANGLE's nested-break switch. FXC compiles run side by
side slow each other 3 to 4 times, even pinned to separate cores.

## This stage

1. **Re-measure, clean.** Offline FXC (S3's tools: `fxcbatch.ps1`, `fxc.ps1`, `hlsl.mjs`, `layervar.mjs`),
   the base in every batch and also alone, the `gfh=1` variant of i0: base, and base without the corner
   faces' loop. One table.
2. **Rewrite the corner faces' loop so FXC compiles it cheaply, with the same result.** You own the
   technique (a fixed trip count with a mask, the body in a function FXC does not unroll, the inner m loop
   flattened, the burial tests moved to a table lookup, ...). Measure each candidate offline first; build
   in the page only the ones that cut at least 25% offline.
3. **If the best rewrite falls short of half** and time is left: report what the two-program split needs
   (r and cCov carried as full floats, the second pass's cost at rest) and do not build it this stage.

**Checks for a candidate built in the page:** 0 px against master at rest on A_4
(`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`), L (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1
(`?1&tlk=border&rp=gf&gfh=1`), `PRELOAD=1`, page chrome masked, `&phw=0`, a master against master control;
cold first gf picture on A_4, three fresh profiles each for master and the candidate, the machine's load
noted; warm return no slower (about 2 s); gf pass time at rest on A_4 level with master.

**Done:** cold first gf picture at most half of master's, same day and machine, OR a 0 px step that cuts at
least 25% lands; `npm test`, `npm run build` green; every pin moved named (text pins of the shader source
only; no golden re-frozen). Otherwise nothing lands: report step 1's table and the best candidate.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s3` (branch `k1456-s3`; `git fetch -q; git
rebase -q origin/master` first; never `npm install`). Probe tools in `.claude/probes/K1456/s4/`. Ports 5975
to 5979. Two other agents edit `src/render/gpu_field/gf_look.ts` (K1733, K1734), and K1732 will land a
loading hold in `gf_status.ts`, `gf_app.ts` and `src/app/`: stay out of those; your file is `gf_glsl.ts`.

**The perf lock goes stale at 30 minutes and another agent then takes it** (it happened twice on
2026-12-08): hold it for at most 25 minutes at a time, release and re-take between batches, and plan
batches to fit. Never delete another owner's lock; wait inside one blocking command.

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
counts, pins moved, what is left; then `Ledger items` and the handle fields.
