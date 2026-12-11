# K1456 S25: the three full programs' compile seconds

Levi, 2026-12-08: "We've really got to fix the initial load time." Target:
full look 12 s cold on the desktop. Bar: the picture does not change (0 px
at rest on A_4, D_1, L and the daily).

## What S24 measured (docs/design/K1456_s24_brief.md, Handoff)

A cold A_4 load is start-up 0.7-0.9 s, then the D3D compiles of full0 /
full1 / full2, started together at about one core each: 15.4 / 20.4 /
21.9 s (bare: 14.7 / 19.6 / 22.8 s), then a 0.45 s tail. Nothing in the
load's sequencing is worth more than about 1.3 s. The lever left is how
long the driver takes to compile each program, that is, the shader text.

## This stage

1. Read, through the shell, the Handoff sections of the earlier K1456 and
   K1643 briefs that touched compile time (`Select-String -Pattern
   'compile' docs/design/K1456_S*.md, docs/design/K1643*.md -List`), and
   `.claude/rules/render-gpu-field.md` and `render-shaders.md`. List in
   your report, in five lines, what was already tried and what it gave, so
   this stage repeats none of it.
2. Build (or reuse: S24's bare harness, `.claude/probes/K1456/s24/`) a
   harness that compiles ONE program's text in a cold Chrome (fresh
   profile, D3D11 ANGLE as Levi's desktop runs) and reports its seconds.
   Timings on this machine are noisy (other agents run): take the perf
   lock through `scripts/perf_lock.ps1`, interleave variants A B A B, and
   report medians of at least 4 with ranges. Call a difference real only
   when the ranges do not overlap.
3. Attribute the slowest program's seconds to its parts: compile variants
   with one part stubbed out at a time (each gap-search loop, the paint
   library, the section and FX paths, each data-table fetch helper, each
   loop with a non-constant bound, each big inlined function called from
   several sites). A stubbed variant draws wrong; it is a measurement, not
   a candidate. Deliver a table: part, seconds it accounts for.
4. For the two or three costliest parts, write a real variant that draws
   the same picture and compiles faster. Known directions, none of them
   prescribed: loops the HLSL translator unrolls (bounded `for` with
   `break`, texture fetches inside loops, which force unrolling or
   gradient fixes: use `texelFetch`/`textureLod`); the same big function
   inlined at many call sites (call it once, select inputs before the
   call); work that could move to a data table or a second cheap pass;
   splitting one slow program into programs that compile in parallel on
   separate cores (three compile at once today; the machine has more
   cores) if the split draws the same pixels.
5. Land-ready means: 0 px at rest against master on A_4, D_1, L and the
   daily (the kit's compare), drag frame time on A_4 not worse (median of
   3, under the lock), `npm test` green, and the cold full look measured
   interleaved against master. If no variant is land-ready by the cap,
   the attribution table and the measured variants are the deliverable.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- Branch `k1456-s25` in its own worktree off origin/master, PowerShell
  only. Commit WIP at every milestone; never push; never edit LEDGER.md.
  Probe tools under `.claude/probes/K1456/s25/` (tools tracked with
  `git add -f`, outputs untracked).
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes.
- K1456 S23 is changing the quick tier's borders in the same folder
  (`src/render/gpu_field/`): keep out of the quick program's text and of
  `gf_app.ts`'s quick sequencing; if you must touch a shared file, keep
  the edit small and say so.
- Stop when step 5 holds for a variant, or at 2 h wall clock (`Get-Date`
  now and at each milestone), whichever comes first. Then commit, append
  a `## Handoff` here, and report: the tried-before list, the attribution
  table, each variant's seconds (observed, with n and ranges; anything
  inferred marked so), what is land-ready, a `Ledger items` list and the
  handle fields.
