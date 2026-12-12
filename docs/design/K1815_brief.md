# K1815: spike - small shaders (per-pixel searches moved to tables)

Levi, 2026-12-11, on "make the shaders small instead of compiling them
faster": "Let's try it". Purpose: the cold first picture (about 12.5 s
on desktop; about 11 s is FXC compiling gf's three first-set programs).
A measurement stage: nothing lands in `src/`.

Known (S32, Handoff in `docs/design/K1456_s32_brief.md` on branch
`k1456-s32`; kits `.claude/probes/K1456/s29..s32/` there): compiled
alone, A takes 8.6 s (`layers` 7.95 of it), B 6.9 s (`lkGap` 4.18), C
6.2 s (`carry` 5.99). Loop bounds do not matter; splitting A does not
help; the WebGL floor with today's programs is about 9 s.

## The idea to test

The fragment programs are slow to compile because each pixel runs large
searches (which threads cover it, in what order, the gap search, the
carry). If the answer, or most of it, is computed outside the fragment
program (on the slice workers, or in a cheap earlier GPU pass into a
texture) and the fragment program only looks it up and shades, FXC has
little to compile.

## This stage

Worktree `.claude/worktrees/k1815 -b k1815 origin/master` (`npm ci`
there). Everything under `.claude/probes/K1815/` plus probe-only build
switches.

1. **What do the three functions compute, per pixel, from what?** For
   `layers`, `lkGap` and `carry`: inputs (which tables), outputs (how
   many values, what precision), how the output varies across the screen
   (per pixel? piecewise per thread segment? smooth?), and how often the
   inputs change (rest, drag, reveal, walk). This decides what a table
   could hold: a per-pixel result at screen or lower resolution, a
   per-tile candidate list (so the search runs over 2-4 candidates
   instead of all), or a per-segment record.
2. **Compile time first, cheaply.** Before building any table: stub each
   function's search with a lookup of the right shape (a texture fetch
   plus the shading that remains) and time the three programs alone and
   together, cold (the S32 method). This says what the best case is. If
   the best case is not under about 3 s for the set, say so and stop.
3. **Prototype the most promising one for `layers`** (program A): the
   table built on the CPU or by a small GPU pass, the fragment program
   reading it. Measure: A's cold compile; the picture against today's on
   A_4, D_1, L, the daily at rest (pixel difference, where, how much;
   view the crops yourself); the table's build cost per frame at rest,
   in a drag and during the reveal (CPU ms or GPU ms, bytes uploaded);
   the pass's draw time against today's.
4. Report whether the route reaches a cold first picture near 6 s or
   better on WebGL, what the picture costs (exact, or what differs),
   what the drag costs, how it compares with the WebGPU port (K1814:
   the same small programs would compile faster there too), and the
   stages a real build would take.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min. Other
  agents are measuring too: wait for the lock inside one blocking command.
- Never use Chrome's `--virtual-time-budget`. Never terminate the gf
  compile worker mid-link. Never remove a thread's border. Delete only
  Chrome profiles your own kit created, by their exact names.
- Stop when the questions are answered or at 2 h wall clock (`Get-Date`
  now and at each milestone). Then commit, append a `## Handoff` here and
  report as step 4 says, with paths of the crops, a `Ledger items` list
  and the handle fields.
