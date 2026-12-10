# K1745 stage a0: delete `rp=sdf` and `gln` (first deletion stage)

Levi, 2026-12-08: "we should delete the old rendered logic entirely. It is unusably broken". The inventory
and staged plan are `docs/design/K1745_plan.md` (read the parts on `rp=sdf` and `gln` only; its 100.3 s cold
figure is stale). Since the plan: Levi continues cursive, so `label/` and the field label/band code STAY
until cursive is ported to gf. This stage removes only the two dead paths: the `rp=sdf` renderer and the
`gln` option, with everything only they use (source, shaders, tests, fixtures, probes hooks, URL/codec
handling, panel entries, lore lines in `.claude/rules/` and CLAUDE.md's file list).

## This stage

1. List what `rp=sdf` and `gln` reach (files, exports, params, tests), and what else uses each piece. State
   the list in the handoff. Anything shared with today's default renderer, `rp=gf` or cursive stays.
2. Delete. A link that still says `rp=sdf` or `gln=...` must load the default picture, not throw (pre-launch:
   no back-compat machinery, but no crash). If either is a codec param (`CODEC_PARAMS`), follow CLAUDE.md's
   rule for a removal (it bumps `CODEC_VERSION`; name it), or leave the table entry inert if that is what
   keeps the pins: say which and why.
3. Nothing drawn changes: the default renderer and `rp=gf` draw the same pixels as master.

Another agent (K1456 S11) is editing `src/render/gpu_field/` now (`gf_app.ts`, `gf_pass.ts`, `gf_halves.ts`,
`gf_glsl.ts`, `gf_compile_worker.ts`). If a deletion must touch one of those, make it the smallest possible
edit and list each such line in the handoff.

**Checks:** `npm test` and `npm run build` green (goldens byte-identical, none re-frozen; pins moved named);
0 px against master at rest on A_4 (`?4.FGH1HtvQeDjm6e4BII`), L (`?3.FCBQ1H6L4-6NPbeg8HHN09w`) and D_1
(`?1&tlk=border`), each on the default renderer and with `&rp=gf&gfh=1`, with a master-vs-master control
(`.claude/probes/K1456/s6/px6.ps1`; warm each build's profile on the link before taking the lock); a
`?1&rp=sdf` link and a `?1&gln=1` link load the default picture with no console error; bundle size before and
after (`dist/assets/*.js`, bytes); lines of source and tests removed; `git grep -n "rp=sdf\|gln"` shows no
live use left (list what remains and why).

**Done:** the checks hold. Otherwise report what failed; nothing lands.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1745-a0 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1745-a0 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1745/a0/`. Ports 5990 to 5994.

**The perf lock is shared with another agent (K1456 S11) and goes stale at 30 minutes:** hold it at most 20
minutes at a time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking
command. Never delete another owner's lock. Build and warm outside the lock. Run `npm test` only while you
hold the lock (it loads the machine and would spoil the other agent's timings).

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or shader
source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Wait for a batch inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
pixel-exact capture under the perf lock; a fresh `--user-data-dir` per build (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit
WIP at every milestone, the first within 30 minutes (`git add -f` for probe tools, never outputs). Never
push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Do not change any look. Helpers
on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 45 lines:
verdict first (landable, yes or no), what was deleted (files, lines, bytes), what stayed and why, each
check's numbers, pins moved, any line touched in `src/render/gpu_field/`; then `Ledger items` and the handle
fields.

## Handoff

2026-12-09 18:40, branch `k1745-a0` (worktree `.claude/worktrees/k1745-a0`). The source and tests are as of
72bb35a70, the build every check measured. 941eb9477 and fc566354a add only the probe tools.

**Verdict: landable.** Every check holds.

**Deleted.** Four files went:
- `src/render/ribbon/ribbon_sdf.ts` (731 lines), the SdfPass;
- `src/render/ribbon/thread_pass.ts` (41), the ThreadPass seam that only SdfPass shared;
- `test/render/sdf_explore.test.ts` (56);
- `test/render/sdf_gap_bind.test.ts` (321).

Edited source:
- `ribbon_renderer.ts`, `strip_pass.ts`, `explore_gaps.ts` and `scene.ts`: the pass seam and the
  sdf branch out;
- `main.ts`;
- `shader_warmup.ts` and `program_registry.ts`: the sdf programs out;
- `fabric_sdf.ts` (-88): SDF-only GLSL and helpers out;
- `explore_glsl.ts` (-40): the SDF explore block;
- `ribbon_shader.ts`: imports;
- `crossing_gaps.ts`, `samp_table.ts` and `url_state.ts`: comments;
- `scripts/phone_pass/k539_g31.mjs`: a comment.

Totals against 631462af9:
- src: 15 files, +23 -1000;
- tests: 9 files, +58 -417;
- scripts: 1 file, +2 -2.

Bundle (`dist/assets/*.js`, 23 files each) went from 3,351,790 B to 3,325,479 B: -26,311 B.

**Stayed, and why:**
- `taperLeanFor` and the lean itself stay. The lean is the default look, and only the `gln` switch went.
- `fabric_sdf.ts` keeps FABRIC_GLSL, JUNCTION_CUT_GLSL, G3_CHAIN_GLSL, sampAt, fabricUniforms and the source
  setters. The default renderer's gap search and gf read them.
- The G3 tables (SAMP, CHAIN, RANGES), `passCounts` and the crossing_gaps chain loop stay, because gf reads them.
- RADII and RANGES' reach (RANGE_REACH 64) are still written, but nothing reads them now. Residual below.
- `label/` and the field label and band code stay (cursive continues).
- `urlOnlyFlags` keeps unknown keys, so a stale `rp=sdf` or `gln=` stays in the address bar and is ignored.
  frame_loop only tests `rp === "gf"`. CODEC_VERSION is unchanged.

**Checks.** The probes are in `.claude/probes/K1745/a0/` (`px6.ps1` -> `px.ps1` -> `stills_tlk.mjs`, then
`console_check.ps1` and `bbox.mjs`). Outputs and logs are in its untracked `out/`. Each batch ran under
`scripts/perf_lock.ps1`, and the profile was warmed first, outside the lock.

`npm test` (under the lock):
- 266 files passed and 2 were skipped;
- 3342 tests passed and 9 were skipped;
- typecheck green.

`npm run build` is green.

The goldens are byte-identical. None were re-frozen.

Pixel checks: 0 px, at rest, master against the branch, with the shot stamps checked (631462af9 and 72bb35a70):
- A_4 fill: today 0, gf 0;
- L fill: today 0, gf 0;
- D_1 border: today 0, gf 0.

The master-vs-master controls were 0 px, with two exceptions, the L fill on today's renderer (m vs m2) and the
warm-up's A_4 on today's renderer (m vs m2 and m vs b). Each read 50,805 px.
- All of them fall inside the DOM chrome band (y 20..200, the full width).
- The cause was in one shot of the pair: its "Free play" badge had collapsed and the "Link look" chip had moved.
- The physics hashes were equal. The thread area below the band was identical.
- In each of these pairs the odd shot was a master shot, not the branch.

Stale links:
- `?1&xp=off&am=instant&...` plus `&rp=sdf`, `&gln=1` or `&gln=0` on the branch, against the plain link on
  master: 0 px for all four.
- Loaded exactly as written (`?1`, `?1&rp=sdf`, `?1&gln=1`, `?1&gln=0`), the branch gave 0 console errors or
  warnings on each.
- Master logged one Pixi warning on `?1&rp=sdf` (the SDF pass's attribute).

The final `git grep` (rp=sdf, 'sdf', "sdf", \bgln\b, taperLean, ribbon_sdf, RibbonSdf) finds no live use. What
remains:
- `taperLeanFor`, which is the lean;
- the `k539_g31.mjs` historical comment;
- history in `.claude/probes`, `docs/design`, `docs/asks`, the ledgers and notes.

**Pins moved:**
- `program_registry.test.ts`: the sdf entries are out;
- `shader_warmup.test.ts`: its sdf case is out;
- `paint_ring_lap.test.ts`: 3 allowlist entries are out;
- `samp_table.test.ts`: the SDF_VERT test is out, and the K832 RANGES-without-fills test moved in from
  `sdf_gap_bind`;
- `renderer_toggle.test.ts`: `rp=sdf` became `rp=strip`;
- `url_flags.test.ts`: an input changed;
- `k320_slim.test.ts`: the K832 strip junction-cut block is added.

**`src/render/gpu_field/`:** no line touched.

**Residuals:**
- RADII and RANGES' reach are written with no reader, so a follow-up could drop them from the data plane.
  That changes gf's tables, so it needs its own 0 px check.
- The header of `samp_table.ts` still says "the SDF ribbons will read".
