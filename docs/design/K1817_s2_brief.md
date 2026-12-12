# K1817 s2: the island rule - re-sleep after a hard drag, the control, the browser numbers

Stage 1 (Handoff in `docs/design/K1817_brief.md` on branch `k1817`,
5e7d15e81) prototyped the rule behind `isl=1`: A_4's normal drag 10.41 ->
3.44 ms/substep in Node (JS collision both arms), load settle identical.
Open: after a hard drag the knot never re-sleeps within 40 s (317 wakes,
313 sleeps: flicker); after a normal drag it sleeps later (9.33 s vs
5.53 s); no chaos control for the look; no browser numbers; tugs are not
a wake source; the mask turns the WASM collision off.

Still a spike: nothing lands, no golden is re-frozen.

## This stage

Worktree `.claude/worktrees/k1817`, `git checkout -b k1817-s2` from
`k1817`. K1816 (more of the substep in WASM) may land on master
meanwhile; do not rebase onto it in this stage.

1. **The flicker and the late sleep.** Diagnose from records (`why17`:
   which spans wake, on what correction, from which phase, next to which
   awake or asleep neighbours) before changing the rule. A rule that
   cannot re-sleep is not a candidate: fix it (hysteresis between wake
   and sleep thresholds, waking neighbours together, the restore's
   interaction with the static-friction weld, whatever the records
   say), then show: after the hard drag and the normal drag on A_4, L
   and D_1 the whole knot sleeps no later than master + 1 s, wake and
   sleep counts after release fall to zero, and the load settle hash is
   still master's.
2. **Wire the missing wake sources** (tugs, plucks, agitation; centering
   and the viewport follow act on asleep spans how?) and say what each
   does.
3. **The control**: master against master with the pointer moved 1e-4,
   same frames, so the islands' differences (0.197 world settled, 1.1
   widths mid-drag) can be read against master's own chaos.
4. **Browser** (perf lock, interleaved with master, n >= 3, A_4 and L):
   sim/wall, ms per substep and drag fps in the normal and the hard drag,
   with the worker (the rule has to run in the worker path for this; if
   keeping the WASM collision under the mask is cheap, do it, else state
   the JS-collision handicap), first sleep on load.
5. **The pictures for Levi**: app renders (`scripts/diag_screenshot.mjs`
   or your kit, real time, never virtual time) of A_4 settled after the
   same scripted normal drag on master and with `isl=1`, the same crop
   enlarged, and three mid-drag frames at equal wall times; view them
   yourself and say what differs and whether anything pops on a wake.

## Rules

- PowerShell only. Work only in that worktree; never write in the main
  checkout or other worktrees. Commit WIP at every milestone; never push;
  never edit LEDGER.md. Probe tools tracked with `git add -f`, outputs
  untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min; wait for
  a held lock inside one blocking command and keep waiting (several
  agents share it); do unlocked work (Node correctness runs, diagnosis)
  while it is held.
- Never use Chrome's `--virtual-time-budget`. The flag stays off by
  default; the suite stays green with it off (run it). Delete only Chrome
  profiles your own kit created, by their exact names.
- Stop when steps 1-5 are answered or at 2 h wall clock (`Get-Date` now
  and at each milestone). Then commit, append a `## Handoff` here and
  report: the cause of the flicker, the rule as it stands, the tables,
  the picture paths, which tests would move, a `Ledger items` list and
  the handle fields.
