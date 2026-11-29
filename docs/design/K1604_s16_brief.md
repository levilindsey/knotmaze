# K1604 stage 16: land version 1's gradual fade with the two guards that separate (rp=gf)

Read first: `K1604_s15_brief.md` with its `## Handoff (stage 15)` (on master; the signal table, also
`.claude/probes/K1604/s15/out/tab15.md` in the k1604-s15 worktree) and `K1604_s14_brief.md`'s handoff.
Base: version 1, d8312b3a9 (`lkInhRz`), as stage 15 left it on branch `k1604-s15` (004bca76f).

## Levi's verdict (2026-11-28, on `s15_good_vs_joins.png`, master | version 1)

"In all cases, the right column seems better than the left. (883,1015) is the only broken case that I'm
actually worried about, and it's still better than its original." So **version 1's look is approved at the
good places and at the five joins** (A_4 (1221,563), (1778,1579), (2022,543); A_6 (883,1015), (1274,1156)):
they must keep version 1's pixels. He has not seen the other nine broken or suspicious places.

## This stage

1. **Build the guard for "no master cut nearby"** (stage 15: a4loop (2035,150), a6_899, a6_1500, a6_883b
   (883,1544), a4_1103, a6_2288): version 1 adds no cut there; those places equal master.
2. **The three touching-ink places** (a3V (870,704), a3hook (1042,1527), a4_1950): version 1 removes border
   there (a notch in a V corner). Return them to master only if a general guard does it without moving the
   joins or the good places (stage 15: centreline distance alone overlaps the joins; try it together with
   what kind of place it is, a crossing against a join of E into O). If none does, leave them as version 1
   and say so: they go to Levi as pictures.
3. Done when, in real captures on A_3, A_4, A_6: good places (rows 11, 13, 17, four K1635 places) and the
   five joins equal version 1 (0 px over 6 levels within 60 px); the six no-master-cut places equal master;
   rows 2, 5, 6, 9 unchanged against master; 0 px against master off the flagged arcs.
4. **Pages, viewed by you**: `master | stage 16`, medium x3 and close x8: one page of the three touching
   places (for Levi, large, at most 3 rows); pages of every other place over 20 px changed against master on
   A_3, A_4, A_6, with a one-line reading each. Name any place where border is lost or a thread looks wrong.
5. Numbers: `gwMs` p50 and builds per 30 s on A_4 against master (within 10%, perf lock); the tier's first
   draw under 100 ms warm. `npm test` and `npm run build` green. A lore line for the guard in
   `.claude/rules/render-gpu-field.md`.

Bounds: no `discard` inside a value-returning GLSL function; the bake stays split; the under pass keeps its
width and heading; no place-by-place tuning.

## Done

Verdict first: ready to land, yes or no (yes needs 3, 5 and no new lost border outside the three touching
places). The guard in three sentences, the page paths with readings, the numbers, tests and build, what is
left.

## How to work

`Get-Date` first. PowerShell. New worktree `...\worktrees\k1604-s16`, branch `k1604-s16`, from
`origin/master`; bring the work with `git checkout k1604-s15 -- src test .claude/probes/K1604 .claude/rules`
(check `git diff origin/master --stat` shows only that). Copy the untracked captures you need from the
k1604-s14 and k1604-s15 worktrees' `out/`. `node_modules` as a directory junction to the main checkout's
(never `npm install`). Write only inside your worktree. Read code through the shell in line ranges; the Read
tool only just before an Edit, and for images. Real-time Chrome only; every timing under the perf lock
(`scripts/perf_lock.ps1`; read a lock before touching it, never delete another owner's), one at a time,
ports 5720 to 5724; refuse a busy port and check the listener is your build; throwaway Chrome profiles only
(never `$env:TEMP\k1482s27live-profile-20548`); kill your servers, Chromes and probe processes before you
stop. Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add -f`
for probe tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never
touch the phone. Helpers on sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when every Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. Order of value: the no-master-cut guard in real pixels, the identity checks, the
viewed pages, the touching places, the numbers. On stopping: commit WIP, append `## Handoff (stage 16)`
here, commit, and report as under Done, plus a `Ledger items` list and the handle fields.

## Handoff (stage 16)

Stopped 2026-11-28 ~20:25, all of Done held. Branch `k1604-s16` (worktree `.claude/worktrees/k1604-s16`), from
origin/master 548ee3e4e (post-K1493 history: a plain merge is safe). Verdict: ready to land, yes.

- The guard (variant b, 2cf450d78): `gfInheritRows` bakes a per-arm flag `mc` (gap table B.w, `iTp` in `lkGap`);
  version 1's below-gate taper runs only where `mc` is 1, else `rz` is master's hard gate exactly. `mc` is 1 when
  one of three border samples (h-W, h-W/2, h-aa) has cut > `INH_MC_CUT` 0.05 with O more than `INH_MC_E` 0.15
  above the key there; the good places and joins have margins 0.23-0.91, the shallow contacts 0.03-0.07.
  Variant a (E 0, df764f84d) returned the six nomc places but none of the touching ones.
- Step 3 (A_3/A_4/A_6, captures pinned to s11's hashes, master-master control 0 px): 0 px against master off the
  flagged arcs; rows 2, 5, 6, 9 0 px; good places and joins equal version 1 at 0 px over 6 (r11: 2 px, its far
  arm keeps master's outline where version 1 notched it); a4_1103, a6_2288 0 px against master, a4loop 3,
  a6_1500 5, a6_883b 10, a6_899 11 px over 6: the stub across the crossing keeps the approved fade (its own arm
  master cuts), the outline Levi named is master's (`out/nomc16b_1.png`).
- Step 2: a4_1950 back to master (0 px), a3V's point back (10 px left, its lower stub's fade start); a3hook stays
  version 1 (26 px, the hook's tip curl greys): its margins (0.77, 0.90) read like the joins, so no general guard
  separates it. Levi's page: `out/touch16b_1.png`.
- Also back to master: 7 unnamed places where version 1 greyed a border beside a near pass
  (`out/flipbv1_1.png`, version 1 | stage 16; `flipb_1`, `flipb2_1` show 0 change against master).
- Step 4: `out/other16b_1..5.png`, 27 places > 20 px, each with its reading: master's hard step or square cut on
  a stub end becomes the gradual fade; no lost outline, no wrong thread.
- Step 5 (A_4, perf lock): gwMs p50 20.6/20.7 master, 21.1/21.2 stage 16 (+2.4%); builds per 30 s 860/861 against
  827/819 (-4.3%); the tier's first draw warm: frame 0 0.1 ms, frame 1 28 ms, none > 50 ms of 400 (master 0.0,
  2.4). npm test 254 files / 3246 tests green, build green (`out/npmtest16b.log`, `out/npmbuild16b.log`).
- Lore: `.claude/rules/render-gpu-field.md`, THE TAPER FLAG.
- Remains: Levi's look at a3hook (and a3V's stub) on touch16b_1; landing. Outputs are untracked, in this
  worktree only: keep it until the pages are copied.
