# K1745 stage b: delete the old renderer's drawing code; nothing of it compiles or runs at load

Levi, 2026-12-08: "we should delete the old rendered logic entirely. It is unusably broken"; 2026-12-09:
"Delete now". Stage a (3fece77c8) made gf the only renderer: the old (pixi ribbon) renderer is built lean
and never draws. This stage removes its drawing code. It is also perf week (cold first picture about 19 s on
A_4, target 12 s): anything of the old renderer that still compiles, uploads or builds at load is cost.

Read first: `docs/design/K1745_plan.md` (sections 1 to 3 and the stage table's row b and row c, the Risks) and
the Handoff at the end of `docs/design/K1745_a_brief.md`.

## This stage, in this order, each step its own commit that passes the checks

1. **Load first.** List, observed on a cold A_4 load of master (fresh profile), every shader program compiled
   and every texture or buffer built that gf does not use (the old renderer's programs in `shader_warmup.ts` /
   `program_registry.ts`, its meshes, its data textures), with when and how long. Remove from load and warm-up
   everything nothing visible needs (the pluck overlay, markers, backgrounds, confetti and fog stay: they
   draw). Report the cold first-picture time before and after (3 cold loads each, interleaved, perf lock).
2. **Delete the drawing code** per the plan's row b: split what gf and gameplay still read out of
   `RibbonRenderer` into a thread model, then delete ribbon_mesh, strip_pass, thread_pass, ribbon_shader,
   junction_field's GPU half, arm_strip, samp_table, the fan code, the GPU halves of explore_gaps and
   crossing_gaps, and their tests and probe hooks. Go file by file; after each deletion the suite is green
   and gf's frame is unchanged.
3. Update `CLAUDE.md`'s Project Structure block, `docs/lore_index.md` and the `.claude/rules/` files whose
   `paths:` name deleted files (delete lines, do not rewrite lore).

**Out of scope (other agents are in these files):** `src/render/gpu_field/gf_glsl.ts`, `gf_look.ts`,
`gf_halves.ts`, `tables.ts`, `gf_pack.ts`, `eval.ts` (so the `gfh` off path inside the shaders stays for a
later stage); the pluck overlay's port off `gap_mask` / `paint_glsl` / `fabric_sdf` (row c). If a deletion
needs a line in those files, leave the old export in place and list it.

**Checks, at each commit:** `npx tsc --noEmit` and the touched tests; **at the end, under the perf lock:**
`npm test` and `npm run build` green; `test/physics/byte_identity.test.ts` untouched and green; gf frames at
rest 0 px against master with a master-vs-master control on A_4 (`?4.FGH1HtvQeDjm6e4BII`), L
(`?3.FCBQ1H6L4-6NPbeg8HHN09w`), D_1 (`?1&tlk=border`), the daily (`?daily=1`), plus knot mode, explore, fire
and minotaur links (`.claude/probes/K1745/a/cap_a.mjs` and stage a's link list); a pluck and a finished maze
(confetti, win banner) look as on master; drag pass time within 3% (`.claude/probes/K1771/t71.ps1`, default
links); the cold table of step 1; bundle size before and after; pins moved named; no golden re-frozen.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1745-b C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1745-b origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1745/b/`. Ports 5960 to 5964.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check). `npm test` and every
timing need it; `tsc`, single test files and look captures do not.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log or trace
whole. Read code ONLY through the shell (`Select-String`, ranges of `Get-Content`); the Read tool only just
before an Edit, and for images. Prefer deleting whole files and fixing imports over editing inside big files.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a bare URL is the
daily; `rp=` and `gfh=` no longer exist; a fresh `--user-data-dir` per cold load (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP
at every milestone, the first within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add
-f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Helpers on sonnet, mechanical work only (reference searches, import fixes).

## Stop rule

Stop when the three steps are done with every check run, or after 2 h of wall clock, whichever first; keep
the last 40 minutes for the end checks on whatever is committed by then (a clean partial deletion that passes
is landable; say exactly what remains). A compaction is not a stop: re-read this brief and `git log`. On
stopping: commit, append `## Handoff` here, commit, and report in under 45 lines: verdict first (landable, yes
or no, which commit), step 1's list and cold table, files deleted and lines removed, what remains, each
check, pins moved; then `Ledger items` and the handle fields.