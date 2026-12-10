# K1771 stage 1: is drag slower on master since the flip (K1745 a)? Diagnose from the page's own records

Two stages on 2026-12-10 saw master's drag behave differently after K1745 a (3fece77c8, gf the only renderer):

- K1762 s1/s2, same tool (`.claude/probes/K1762/hold_d.ps1`), A_4: gf pass 19.18 ms at rest / 17.04 mid-drag
  on 25d18a37a (pre-flip, `rp=gf&gfh=1`), against 22.99 / 22.55 ms on a later master. Inferred, not isolated.
- K1456 S17 (`.claude/probes/K1456/s17/`, out in `out/drag17-h17p1drag` of worktree `k1456-s17`), base
  692347c52: the S10/S13 drag ran at 6.3 to 6.9 fps, main thread 99% busy in script, each warm-up lost its
  WebGL context, and gf's compile worker was still compiling during the drag (3 of 4 programs ready).
- K1745 a's own A/B had said drag was level, and K1764's phone drag (20 fps on the Pixel) was before the flip.

This may be a live regression for players, or it may be the probes (their links carried `rp=gf&gfh=1`, their
warm-up or ready checks may rely on things the flip removed). Find out which, from primary records. No guess
is an answer: keep observed and inferred apart.

## This stage

1. One table, A_4 (`?4.FGH1HtvQeDjm6e4BII`), headed hardware-GPU Chrome, warm profile, interleaved, at least 5
   runs per build, under the perf lock: builds 25d18a37a (`&rp=gf&gfh=1`), 3fece77c8, 692347c52 and today's
   origin/master (bare links). Per run: gf pass ms at rest and mid-drag (GPU timer), frames per second and the
   page's own frame split during a scripted drag through the page's hooks (main-thread script ms per frame,
   physics ms, sim/wall, builds/s), programs ready at drag start, context losses, and whether the physics
   worker is running (`phw`) or the in-thread fallback.
2. If the post-flip builds are slower or behave differently: say what, per frame, costs the time, with a CPU
   profile of 5 s of drag on both sides (top self-time functions, by file) and the stats above. Candidates to
   check, not to assume: the old renderer's lean path doing work every frame (`src/app/scene.ts` hides its
   children; is its update still building ribbons, uploads or textures each frame?), the loader or chrome gate
   polling, warm-up compiling the old renderer's remaining programs during the drag, a retry or context-loss
   loop, gf running full passes where it used to run partial ones, a second gf pass per frame.
3. If the difference is in the probes only (same numbers once the probe is fixed), say exactly which probe
   assumption broke, fix the shared tools (`hold_d.ps1` users, S13's drag tool in `.claude/probes/K1456/s13/`,
   `drag10`) in your branch, and show the four builds level.
4. If it is real and the fix is small and provable with the same table, make it in its own commit with every
   check below; if it is not small, stop at the cause with the evidence.

**Checks for a fix:** the table before and after; 0 px at rest on A_4 and L against master with a control
(`.claude/probes/K1745/a/cap_a.mjs`); a 60 s capture after a cold load with no blank frame; `npm test` (only
under the perf lock) and `npm run build` green; pins moved named.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1771-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1771-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1771/` (copy what you need from the other stages' tracked tools; their untracked
outputs are in their worktrees under `.claude/worktrees/`). `pwsh scripts/preview.ps1 -Port <p> -Ref <commit>`
builds any commit. Ports 5950 to 5954. Other agents are editing shader text (`gf_glsl.ts`, `gf_look.ts`,
`tables.ts`, `gf_pack.ts`) and the table upload in `gf_app.ts` / `gf_pass.ts`: a fix of yours belongs in
`src/app/` or the renderer selection; if it must touch those files, make it minimal and say so.

**The perf lock is shared with two other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check).

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
profile whole (summarize it with a script). Read code ONLY through the shell; the Read tool only just before an
Edit, and for images. Real-time Chrome only (never `--virtual-time-budget`); wait for
`__knotGf.stats.passes > 0`; a bare URL is the daily; never use `$env:TEMP\k1482s27live-profile-20548`; refuse
a busy port and check the listener is your build. Kill your servers and Chromes and delete your preview builds
and profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes and
then at least every 30 minutes, on YOUR branch (`git add -f` for probe tools, never outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when the cause is named with its evidence (and fixed, if small) or after 2 h of wall clock, whichever
first; keep the last 30 minutes for the checks. A compaction is not a stop: re-read this brief and `git log`. On
stopping: commit, append `## Handoff` here, commit, and report in under 40 lines: verdict first (real regression
or probe artifact; landable commit if any), the four-build table, the cause with its evidence, the fix and its
checks, what is left; then `Ledger items` and the handle fields.