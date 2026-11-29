# K1604 stage 14: the soft fade must not end on a hard edge (rp=gf)

Read first: `K1604_s13_brief.md` with its `## Handoff (stage 13)` (on master; the port landed as 40a67f60f:
`src/render/gpu_field/gf_inherit.ts`, `lkGap`/`lkFringe` in `gf_look.ts`; tools in `.claude/probes/K1604/`,
the page builders and frozen-state captures in the `k1604-s11` worktree's `.claude/probes/K1604/s11/`).

## Levi's verdict (2026-11-28, on `rows_1.png` / `rows_2.png`, k1604-s11 worktree `out/pages/`)

- Row 9 (A_3 x73): good. It must not change.
- Row 11 (A_3 x166, about (1321, 1497)): "the fade ends abruptly, it'd be nice if it tapered or ended more
  gradually".
- Row 12 (A_3 x316, about (1854, 1526)): "also has a bit of abruptness, but not as bad".

What the pictures show (observed by the coordinator at x8): row 11's feather starts at full black on a hard
straight edge, detached from the solid border above it, then fades; row 12's feather fades along its length
but stops on a hard square cut at its pale end and has a hard start too. The goal is his words: every end of
a faded border resolves gradually (a taper or a fade to nothing), no hard edge across the border.

## This stage

1. **Cause, observed**: for rows 11 and 12, say which window edge or clip draws each hard edge (the inherited
   window's far end, the fade length running out, a neighbour window, the flagged-arc boundary, the tier
   route). Pixel evidence, not inference.
2. **Fix it in `src/`** so both ends at rows 11 and 12 resolve gradually. You own the technique. Bounds:
   row 9 and rows 2, 5, 6 (A_6 x326, A_3 x37, A_3 x195) keep their look; never remove a thread's border;
   the under pass keeps its width and heading; no `discard` inside a value-returning GLSL function
   (render-gpu-field.md); the bake stays split (rows in the worker, finish on main).
3. **Pages, viewed by you before reporting**: `master now | stage 14` at rows 2, 5, 6, 9, 11, 12, 13, 17 and
   at K1635's places (A_4 x106, A_3 x298, A_4 x61, A_3 x348, A_6 x42), medium x3 and close x8, same frozen
   states; plus a page of every other place where more than 20 px changed on A_3, A_4, A_6. Say for each
   place, in one line, what you see. If a K1635 fault goes away or gets worse, say so; do not chase it.
4. Numbers: px changed against master on and off the flagged arcs (off must be 0); `gwMs` p50 and builds per
   30 s on A_4 against master (within 10%, perf lock); the tier's first draw under 100 ms on a warm load.
5. `npm test` and `npm run build` green.

## Done

Verdict first: ready to land, yes or no. The cause in one or two sentences, the fix in three, the page
paths with your one-line reading of each place, the numbers, tests and build, what is left.

## How to work

`Get-Date` first. PowerShell. New worktree `...\worktrees\k1604-s14`, branch `k1604-s14`, from
`origin/master` (the new history: plain commits are fine here). Copy the untracked tools and captures you
need from the k1604-s11 and k1604-s13 worktrees. `node_modules` as a directory junction to the main
checkout's (never `npm install`). Write only inside your worktree (check your paths). Read code through the
shell in line ranges; the Read tool only just before an Edit, and for images. Real-time Chrome only; every
timing under the perf lock (`scripts/perf_lock.ps1`; read a lock before touching it, never delete another
owner's), one at a time, ports 5710 to 5714; refuse a busy port and check the listener is your build;
throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers, Chromes
and probe processes before you stop. Commit WIP at every milestone, the first within 30 minutes, and after
any compaction (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`,
never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when every Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. Order of value: the cause, the fix at rows 11 and 12, the viewed pages, the
numbers. On stopping: commit WIP, append `## Handoff (stage 14)` here, commit, and report as under Done,
plus a `Ledger items` list and the handle fields.

## Handoff (stage 14)

Stopped at the 2 h cap with Done not met: no form is ready to land. Branch `k1604-s14` (worktree
`.claude/worktrees/k1604-s14`), tip 0f2a01877; master (081a87f19) is untouched.

- Cause (observed in the mirror's `--diag`, row 11): the inherited far term's hard depth gate (`zN > key + uZt`).
  O's depth tent crosses it mid-fade, so one pixel row gets no cut (zN -0.0035 below) and the next a 0.65 cut
  (0.049 above): a straight edge across the fade. Row 12's square grey J end is a different thing (rows 5 and 6
  have it too) and is not the gate.
- Form 1, d8312b3a9 (`lkInhRz`, taper BELOW the gate by the arc to O's rise within 0.4 and the depth within 0.2):
  rows 11, 12 (the fade's start), 13, 17 and the K1635 places turn gradual; rows 2, 5, 6, 9 unchanged; off the
  flagged arcs 0 px. But it adds cut where master had none and breaks unnamed places (`out/pages/page14_other_1..8.png`):
  A_3 (870,704) V corner, (1042,1527) hook; A_4 (2035,150) a loop's border, (1221,563), (1778,1579), (2022,543)
  joins; A_6 (899,843), (883,1015), (1500,1098), (1274,1156), (883,1544). Timed: gwMs p50 +1.9%, builds per 30 s
  -2.4% on A_4, the tier's first draw 0.0 ms warm (no frame over 50 ms).
- Form 2, ae7a99482 (ramp ABOVE the gate only, by the arc to O's fall back to the key, ended at 0.2 above) and
  form 3, 0f2a01877 (by arc alone; within 15 levels of form 2 everywhere): only ever less cut, off the arcs 0 px,
  row 9 within 3 px. Closes a slit at A_6 (883,1024), a grey speck on A_3's hook (1053,1527) and some hard steps
  (A_3 (1621,1537), A_4 (861,688), (2289,1092), A_6 (1560,1529)), but at rows 11, 12, 13, 17, the K1635 places
  and A_6 (1682,824) it leaves a dark block and then a step: the edge moves instead of softening
  (`page14b_*.png`, `page14c_rows_1.png`, `z14c_row12.png`). Not timed.
- Next: find why the above-gate ramp leaves a block (mirror form 2 in `gapmir14.mts` as a new `K14_SIDE`, then
  `--diag` across row 12's block; unverified guess: O's tent foot lies near the key over the block, so the search
  finds a fall within its first step), or keep form 1 and confine its added cut to pixels inside a fade the gate
  already cuts nearby. Either needs the same pages again before any pick.
- Tests: `npm test` green at ae7a99482 (254 files, 3243 tests); 0f2a01877 passes tsc and `gf_inherit.test.ts`.
  `npm run build` green at ae7a99482. No servers, Chromes or probe processes left running; the perf lock is free.
- Mirror check after the captures (`gapmir14.mts` `K14_SIDE=above` = form 3, `--diag`; outputs `out/dg_*.json`):
  at row 12 master's fade is a smooth ramp except where the gate truncates its start, and form 3 turns its first
  stretch into near-full ink (the dark block) before the ramp resumes. Removing cut can only push the start later,
  so the "less cut only" family cannot make the start gradual: drop forms 2 and 3. Form 1 is the right direction
  (it continues the ramp below the gate), but where it breaks places it adds up to 0.8-0.9 cut on pixels whose O
  sits at depth 0 outside its window with the key at -0.06 to -0.09 (A_3 V corner, A_4 loop border), the same
  numbers as row 12's fade start, or with O under at -0.03 to -0.12 (A_6 Y join, A_3 hook). Neither the depth
  nor the piece kind (j0 in both) tells them apart, so a guard needs another signal, for example whether the
  far term already cuts this E nearby above the gate. Two stages have now missed this look (s11's gate, s14):
  per the two-stage stop it goes back to Levi with form 1's pictures (rows fixed, 11 places broken) before a third.
