# K1643 stage 1: where the time goes, and a plan (analysis only, no src change)

## Levi (2026-11-30)

"proceed to identifying and trying to improve perf. Do take the time for a proper analysis and plan of
approach." This stage is the analysis and the plan. No fix lands from it.

## Scope

The app as it will ship: `rp=gf` (the renderer about to become the default; old renderer only as the
fallback it still is on first load). Desktop measured here; the phone from existing records only (never touch
the phone): `.claude/probes/K1468/`, `K1456/`, `K1482/s27_live/`, `s30_live/`, and the ledger items K1456,
K1468, K1634, K1633, K1639 (`node $HOME/Repositories/claude-config/tools/ledger.mjs show <ID> --repo .`).
Read `.claude/rules/probes.md`, `render-gpu-field.md` and `physics-worker.md` for what was already measured
and ruled out (CLAUDE.md's architecture audit lists the old levers); do not re-derive those, check whether
they still hold under gf.

## Measure (each under `scripts/perf_lock.ps1`, real-time headed Chrome, interleaved A B A B, floor first)

On three links: the default daily design, A_4 (fat, `?4.FGH1HtvQeDjm6e4BII` family: take the map from
`.claude/probes/K1604/s16/cap16.ps1`), and Levi's `?3.FCBQ1H6L4-6NPbeg8HHN09w`, all `&rp=gf&gfh=1`:

1. **First load**, cold profile and warm: time to first paint, to the old renderer's first frame, to gf's
   switch-in, main-thread long tasks (count, longest), what each long task is (shader compile, scene build,
   settle, bake).
2. **Settle**: fps and frame-time p50/p95 from load until asleep (or 60 s), split main thread (script, GPU
   submit) and worker (step, bake rows).
3. **At rest asleep**: frame cost, whether the ticker and the GPU still work, idle percentage.
4. **Mid-drag** (the deterministic drag of K1633, `.claude/probes/K1633/`): fps, frame p50/p95, a CPU profile
   (Chrome DevTools protocol Profiler, main and worker) with the top 15 self-time functions each, GPU time per
   frame (EXT_disjoint_timer_query if available, else the frame-pacing difference with the canvas at 1/4
   size), memo hit rates of gf_inherit.
5. **Gameplay**: a move's head animation, the fog and trail redraws, the finish confetti: frame p95 during each.
6. **Memory**: JS heap and GPU texture bytes after load and after 2 minutes of drags.

## Deliver

`docs/design/K1643_perf_plan.md`, committed on your branch:
- A one-page table: scenario x (fps, p50, p95, where the time goes in percent), per link.
- The ranked list of levers: for each, the measured slice it attacks, the expected gain with its basis (a
  switch-off experiment or a prototype number, not a guess: say which), the risk to looks and to determinism,
  the size (S/M/L), and the numeric test that would prove it. Mark which are numeric-only (suitable for a Muse
  fix run) and which touch looks.
- What you checked and ruled out, with the number that ruled it out.
- The recommended order for the first three stages, each as a paragraph a brief can be written from.
Switch-off experiments and throwaway prototypes are welcome on your branch under `.claude/probes/K1643/`;
nothing in `src/` is to land.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s1`,
branch `k1643-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643/`. Other agents are
working tonight: K1635 in `src/render/gpu_field/`, a Muse run in `src/physics/`, a capture-only agent. Hands off their areas. Read code through the shell in line ranges and write long
outputs to files (print only the lines you need); the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); every timing under the perf lock
(`scripts/perf_lock.ps1`; expect to wait inside the call; never delete another owner's), ports 5810 to 5814;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); leave any Chrome or server that is not yours alone; kill yours before
you stop. Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add -f`
for probe tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Never `git worktree remove --force` or `Remove-Item -Recurse` a folder holding a `node_modules` junction (tonight one such call emptied part of the main checkout's packages): stop `scripts/preview.ps1` and let it clean up. Helpers on sonnet, mechanical work only.

Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction (tonight one such
call emptied part of the main checkout's packages): stop `scripts/preview.ps1` and let it clean up.

## Stop rule

Stop when Done holds or after 3 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and give the Done report:
verdict first (ready to land, yes or no), cause, rule, tables, absolute page paths with a one-line reading
each, numbers, tests, what is left, a `Ledger items` list and the handle fields.

## Handoff (2026-11-30 02:59, stage 1 done)

Done: `docs/design/K1643_perf_plan.md` (one-page table, 11 ranked levers, ruled out, the first three stages plus
lever 11 beside them, waiting on Levi). Six batches under the perf lock (01:00-02:57), all on a desktop shared with
K1635's and K1538's capture Chromes: absolute numbers read low, interleaved ratios hold. Tools and batch files in
`.claude/probes/K1643/` (k1643.mjs, run.ps1, table.mjs, gametable.mjs, the profile analysers, cull.patch,
cull_bench.ts); outputs, builds (`builds/min`, `nomin`, `inh`, `m38`) and Chrome profiles untracked there. No
`src/` change. Servers on 5810, 5811 and 5813 stopped.

Not done or only partly: the phone (records only, by the brief); the fog and trail redraws were not split out of
the moves' frames; memory is one 2-minute sample per link, not a series; the gameplay gap window on A (37 ms
against 22) is probably machine load (batch 5's xK2 ran slow the same way) and was not re-run quiet.

Next: write stage 2's brief from the plan's "The first three stages" (the narrow-phase exact reject, Muse,
`src/physics/forces.ts`, starting from `cull.patch`); lever 11 can run beside it as a Claude agent.