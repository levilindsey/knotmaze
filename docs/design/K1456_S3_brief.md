# K1456 S3: make gf's full fragment program cheaper for FXC to compile

S2 (`docs/design/K1456_S2_brief.md` and its `## Handoff` on branch `k1456-s2`, last commit c3e15064e; notes and
tools `.claude/probes/K1456/s2/` there: `cold.mjs`, `batch_a.ps1`, `batch_c.ps1`, `px.ps1`, the trace tools)
found: the whole cold wait is ONE FXC D3DCompile of the full fragment program (source i0, 131,260 chars;
279.7 s traced under load, about 80 s on an idle machine); translation is at most 105 ms; programs do compile
side by side. Biggest pieces of the flattened source: `layers()` 46k chars, `lkGap` 38k, `lkPulse` 13k. The
lite first program is closed (it drops the crossing gaps; Levi's rule: no thread contact without a dark line).
Levi's links now carry `&gfh=1` (home membership + the corner retry: homeForm / retryForm in `gf_glsl.ts` on
every program): measure and cut THAT variant, `?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`.

## This stage

1. **What FXC spends on, observed.** Offline or in a traced Chrome: compile time of i0 (gfh=1 form) with each
   big piece stubbed in turn, and with loops/branches in its known slow shapes changed (loops FXC unrolls,
   texture fetches inside dynamic branches forcing flattening, large inlined helpers called from many
   sites, `[unroll]`-style bounded loops with large bounds). One table: piece, chars, seconds, share.
2. **Cut it without changing a pixel.** You own the technique: fewer call sites of the big helpers, loop
   bounds FXC does not unroll, splitting the one program into two passes or two programs that compile side
   by side (each drawing its own part, composited), moving work to the vertex stage or a table.
   0 px against master at rest on A_4, L and D_1 (`?1&tlk=border`), each with `&rp=gf&gfh=1`, fill and border
   (`PRELOAD=1`, page chrome masked, `&phw=0`). Pass time at rest no worse than master (A_4 gfh=1: 5.3 ms).
   Warm return no slower.

**Done:** cold first gf picture on A_4 gfh=1 at most half of master's, same day and machine, three fresh
profiles each, interleaved, the machine's load noted beside each number; step 2's checks; `npm test`,
`npm run build` green; pins moved named (shader text pins move: name them). If no cut reaches half, land
nothing unless a smaller cut is 0 px and at least 25% faster: then say so and it lands as a step.

## How to work, stop rule

As `docs/design/K1456_S2_brief.md` (same rules, 2 h cap, same report shape), with: worktree and branch
`k1456-s3` from origin/master (`git worktree add -b k1456-s3 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s3 origin/master`),
probes in `.claude/probes/K1456/s3/` (take S2's tools with `git checkout k1456-s2 -- .claude/probes/K1456/s2`),
ports 5975 to 5979. Another agent (K1732 s1) edits `src/app/frame_loop.ts`, `gf_app.ts`'s status calls,
`gf_status.ts` and the loader: stay out of those; keep `stats.fallback`, `stats.passes` and the status calls
as they are.
