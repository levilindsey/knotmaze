# K1604 stage 15: keep version 1's gradual fade, stop it cutting borders it should not (rp=gf)

Read first: `K1604_s14_brief.md` with its `## Handoff (stage 14)` on branch `k1604-s14` (211fb5f44). Your
base is **version 1, d8312b3a9** (`lkInhRz`: the inherited far term tapers in below its depth gate), not the
branch tip (versions 2 and 3 are dropped: removing cut only moves the hard edge). Tools:
`.claude/probes/K1604/s14/` (captures, sheets, on/off-arc counts, digit maps, the mirror's `--diag`).

## Known (stage 14; pages viewed by the coordinator)

Version 1 turns the hard steps into gradual fades at rows 11, 13, 17 and at K1635's A_4 x106, A_3 x298,
A_4 x61, A_3 x348, and at most other changed places. It also adds cut where master had none, which removes
border that must stay (a rule: never remove a thread's border):
A_3 (870,704) V corner, (1042,1527) hook; A_4 (2035,150) loop bite, joins (1221,563), (1778,1579),
(2022,543); A_6 (899,843), (883,1015), (1500,1098), (1274,1156), (883,1544); suspicious: A_4 (1103,162),
(1950,1287), A_6 (2288,653). Depth and piece kind do not separate these from the good places (handoff).

## This stage

1. **Find what does separate them, observed**: at each broken place and at each good place (rows 11, 13, 17,
   the four K1635 places), what the far term does just above the gate on the same thread, how far along the
   arc the place is from the crossing, which thread the cut border belongs to, whether a hard step existed
   on master there. State the separating signal with its values at every listed place in one table.
2. **Guard version 1 in `src/`** so it adds cut only where it continues a fade that master already starts
   (the hard step), and nowhere else. Done when: the good places keep version 1's look within noise; every
   broken and suspicious place equals master (0 px over 6 levels within 60 px); rows 2, 5, 6, 9 unchanged;
   0 px against master off the flagged arcs.
3. **Pages, viewed by you**: `master | stage 15`, medium x3 and close x8, at rows 2, 5, 6, 9, 11, 12, 13, 17,
   the five K1635 places, every broken and suspicious place above, and every other place over 20 px changed
   on A_3, A_4, A_6. One line each on what you see. Row 12's square pale end (shared with rows 5 and 6) is
   out of scope: leave it.
4. Numbers: on/off-arc px against master; `gwMs` p50 and builds per 30 s on A_4 (within 10%, perf lock); the
   tier's first draw under 100 ms warm. `npm test` and `npm run build` green.

Bounds: no `discard` inside a value-returning GLSL function; the bake stays split; the under pass keeps its
width and heading. If no signal separates the places, say so with the table and stop: do not ship a guard
tuned place by place.

## Done

Verdict first: ready to land, yes or no. The signal in two sentences, the table, the page paths with your
readings, the numbers, tests and build, what is left.

## How to work

`Get-Date` first. PowerShell. New worktree `...\worktrees\k1604-s15`, branch `k1604-s15`, from
`origin/master`; bring version 1 with `git checkout d8312b3a9 -- src test` and the tools with
`git checkout k1604-s14 -- .claude/probes/K1604/s14 .claude/rules` (check `git diff origin/master --stat`
shows only those). Copy the untracked captures you need from the k1604-s14 worktree's `out/`.
`node_modules` as a directory junction to the main checkout's (never `npm install`). Write only inside your
worktree. Read code through the shell in line ranges; the Read tool only just before an Edit, and for
images. Real-time Chrome only; every timing under the perf lock (`scripts/perf_lock.ps1`; read a lock
before touching it, never delete another owner's), one at a time, ports 5715 to 5719; refuse a busy port and
check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers, Chromes and probe processes before you stop.
Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add -f` for probe
tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Helpers on sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when every Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. Order of value: the signal table, the guard, the viewed pages, the numbers. On
stopping: commit WIP, append `## Handoff (stage 15)` here, commit, and report as under Done, plus a
`Ledger items` list and the handle fields.
