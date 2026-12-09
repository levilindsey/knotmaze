# K1745 stage 0: inventory and staged plan for deleting today's renderer

Levi, 2026-12-08, on the phrase "fallback to today's renderer": "we should delete the old rendered logic
entirely. It is unusably broken". The goal: the gpu-field renderer (`rp=gf`, `src/render/gpu_field/`) is the
only thread renderer; the pixi ribbon renderer (`ribbon_renderer.ts`, `ribbon/`, `ribbon_mesh.ts`, the
junction fans, the gap mask, the G2 paint path as far as only it uses them) and every path that falls back
to it are gone. Pre-launch: no back-compat (CLAUDE.md), so old links and params may change meaning.

This stage changes NO `src/` file. It produces one document, `docs/design/K1745_plan.md`, that later
stages are briefed from. Read code, do not guess; mark each statement observed (file:line) or inferred.

## What the plan must answer

1. **What gf does not draw itself today.** Under `rp=gf`, everything on screen that still comes from
   today's renderer or from code shared with it: markers, yarn/trail, fog of war, reveal particles
   (`appear_fx`), pluck overlay, confetti, backgrounds, the explore reveal, debug overlays, hit testing,
   anything gf reads from the ribbon renderer's buffers or sampling (`ribbon/sampling`, `samp_table`,
   `paint_model` tables). For each: stays as is, moves, or is deleted with the old renderer.
2. **Every place the old renderer is chosen or fallen back to:** the `rp` param and its defaults, `gfh`
   (should it become the default; K1729/K1730), the loss guard, a failed link, a lost context, no WebGL2 or a
   missing extension, `gfx=` test hooks, the wave-1 six programs compiled at load (K1744: with the old
   renderer gone, do they go too, and what does that do to the cold wait?). For each, what the page should
   do instead when gf cannot draw (keep the loader with a message, retry, a plain error card): propose one
   behaviour, plainly; it is a look and Levi picks it.
3. **What else depends on the old renderer:** tests and pins (list files; which are deleted, which move to
   gf, which goldens are untouched: the physics goldens must not move), probes and scripts
   (`scripts/diag_screenshot.mjs` and friends), `.claude/rules/` files, panel controls and URL params that
   only the old renderer reads (codec table: a removal bumps `CODEC_VERSION`), the pixi dependency itself
   (does anything still need pixi after?).
4. **What gf lacks against the old renderer:** any look, mode, section colour scheme, reveal mode, device
   or feature that works today only without `rp=gf`. Use the ledger for known gaps
   (`node $HOME/Repositories/claude-config/tools/ledger.mjs section "Next" --repo .`, `show K1456 K1740 K1729`)
   and the code for the rest. The phone is unmeasured under gf (K1740): say what is known from code only.
5. **The stages,** each one landable alone with the suite green and the site working: suggested shape:
   (a) gf the default with no fallback to the old renderer (the failure behaviour from 2); (b) delete the
   old renderer's code and its tests, params and lore; (c) what follows (wave 1, pixi). Per stage: files,
   rough line counts, checks, risks, what needs Levi's eyes. Say which stage must wait for the phone
   measurement.

Keep the plan under 250 lines: tables and file lists, no prose history.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1745-s0 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1745-s0 origin/master`,
work ONLY there. No builds, no servers, no measurements, no phone. Read code through the shell
(`Select-String`, ranges of `Get-Content` of at most 60 lines); never read a whole large file. Helpers on
sonnet for mechanical searches only. Commit the plan (WIP counts) on branch `k1745-s0` within 30 minutes
and at each milestone; never push, never bare `git stash`, never edit LEDGER.md.

## Stop rule

Stop when the plan answers the five points or after 1 h of wall clock, whichever first. A compaction is
not a stop: re-read this brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and
report in under 60 lines: the stage list, the failure behaviour you propose, the gaps under point 4, the
biggest risks; then `Ledger items` and the handle fields.

## Handoff

Stage 0 done 2026-12-08 (claude agent, coordinated by claude session 01SUPGULDxvE5gKXozfaFaFG). The plan is
`docs/design/K1745_plan.md` on branch `k1745-s0` (not pushed). It answers the five points. Next: Levi picks the
failure card (point 2) and gives the K1740 phone go; stage a0 (dead variants: label ink, field band, `rp=sdf`,
`gln`) can be briefed now, stage a (the flip) after the phone measurement and the cold-wait call. Key finding:
gf runs on `RibbonRenderer` in lean mode as its data model, so stage b is a split (thread model kept), not a
file deletion. Unverified (marked I in the plan): which of K1744's six load programs are today's; whether the
pulse/gold/fray params reach gf only through `paintState`; `hcl`/`gcr`; probe hooks of deleted parts.
