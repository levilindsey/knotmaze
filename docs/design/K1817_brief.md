# K1817: spike - simulate only what the drag can reach

Levi, 2026-12-11, on "simulate only what the drag can reach (chains far
from the grab stay asleep and wake as motion reaches them)": "sgtm".
Purpose: the drag's sim/wall on large mazes (A_4: 0.70; the drag pays
the full awake step for the whole knot, K1773 s1).

A spike: nothing lands. It changes physics results, and no stage that
re-freezes the physics goldens lands before Levi has seen numbers and a
settled before/after picture.

## This stage

Worktree `.claude/worktrees/k1817 -b k1817 origin/master` (`npm ci`
there). Probes under `.claude/probes/K1817/`; the change behind a probe
switch.

1. **How local is a drag?** On A_4, L and the daily, in the standard
   drag and a harder one (long pull, fast shake): per substep, which
   particles move more than the stick threshold, how far from the grab
   (along threads, through crossings and contacts, and in plain
   distance), and how that region grows over time. What fraction of the
   step's cost belongs to particles that do not move?
2. **Design the island rule** from that: the unit that sleeps (a chain,
   a span of a chain, a spatial cell), what wakes it (a neighbour's
   motion over a threshold through a spring, a crossing binding, a
   collision or repulsion contact; the centering force and the viewport
   follow; agitation; plucks), what puts it back to sleep (the sleep
   gate's quiet window, per island), and how a sleeping island acts on
   awake neighbours (a static collider and anchor). Read
   `sleep_gate.ts`, the K63/K41 lore and the friction notes in CLAUDE.md
   first: the whole-knot sleep was hard to get right.
3. **Prototype it** and measure against master (interleaved, n >= 3,
   perf lock): ms per substep, sim/wall and drag fps in the drags of
   step 1; the load settle (time to sleep; must not be later); that the
   knot still sleeps after release (no island that never sleeps, no
   wake/sleep flicker).
4. **What it does to the look**: the same scripted drag on master and
   the prototype, frames at the same wall times and the settled picture
   after release, side by side with pixel differences (view the crops
   yourself): does anything pop when an island wakes, does the pull feel
   propagate, does the knot settle to a visibly different shape?
5. Report: the locality numbers, the rule, the speedup, the look
   comparison with paths of the pictures (a settled before/after pair
   on A_4 ready to show Levi), which tests and goldens would move, the
   risks, and the stages a real build would take.

Another agent (K1816) is porting more of the substep to WebAssembly in
its own worktree and lands first; write the prototype in the JS path
(force `KNOT_COLLISION=js`-style switches as needed) and say how the
rule would carry to the WASM functions. Do not touch other worktrees.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min; wait
  for a held lock inside one blocking command.
- Never use Chrome's `--virtual-time-budget`. Do not re-freeze any
  golden (run the prototype off by default so the suite stays green).
  Delete only Chrome profiles your own kit created, by their exact names.
- Stop when the questions are answered or at 2 h wall clock (`Get-Date`
  now and at each milestone). Then commit, append a `## Handoff` here and
  report as step 5 says, with a `Ledger items` list and the handle fields.
