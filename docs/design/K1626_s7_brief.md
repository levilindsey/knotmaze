# K1626 stage 7: the generator fix and the pass-cover law together (src/physics/, test/)

Read first: `K1636_s1_brief.md`'s `## Handoff (stage 1)` (branch `k1636-s1`, 385b12460) and
`K1626_s6_brief.md`'s `## Handoff (stage 6)` (branch `k1626-s6`, b0876f342; the law is a2855c042).

Stage 6's law (a crossing's pass cover no longer continues through a fused joint) cut crowded places 38 to 47%
but left one red test: after physics_host's 25 fps circle gesture `?7&gs=6` never sleeps, a crossing tearing
beside a 3-particle short splice. K1636 stage 1 removes one kind of short splice from the generator and is
green except `test/physics/joint_crossing.test.ts:128` (the eye `J138xX282` no longer exists in the moved
maze). Neither is on master. This stage finds out whether they land together.

## Part A (land-ready commit of K1636 alone; do this first, commit, and say its SHA in the report)

On `k1636-s1`'s tree with master's physics: re-pick the eye that joint_crossing.test.ts:128 names (the same
kind of place: a crossing beside a junction with an eye; say which and why it is equivalent), `npm test` and
`npm run build` green. Touch nothing else.

## Part B (on top of A)

1. `git cherry-pick a2855c042`; re-freeze the pins it and A move together; name them.
2. `npm test`. If the 25 fps gesture test is still red: say whether the bridge at the tear is a kind K1636's
   rule does not cover, and run stage 6's 27-gesture sleep count on three builds (master | A | A+law).
   The bar for the law: no more non-sleeping gestures than A alone, and the suite green without loosening a
   test. If it does not meet it, find why the pass tears (primary data: the particle and the constraint that
   hold it) and fix that in `src/physics/` if the fix is small and general; else stop and report.
3. Stage 6's census on A_3, A_4, A_6, L for master | A | A+law (crowded places, closest pair, arms under 1 w,
   sharp turns, tips by `s5_tiptab.py`, sleep times), and what became of stage 6's four worse places
   (A_6 J46, A_3 J18, J12, J29: the mazes moved, so find them by graph or say they are gone).
4. One page, viewed by you, `master | A | A+law` under `rp=gf&gfh=1`, medium x3: A_3's former fat spot, Levi's
   phone spot, and the four places that differ most between A and A+law, plus any place worse than A.
5. If the law lands: the K41 line in `.claude/rules/physics-kinks.md` ("PassCover continues THROUGH a fused
   joint") is stale; correct it in the same commit.

## Done report

Verdict first, two answers: A ready to land (SHA), A+law ready to land (SHA) yes or no. Then the tables, pins
moved, page paths with a one-line reading per row, what is left, a `Ledger items` list and handle fields for
K1626 and K1636.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1626-s7`,
branch `k1626-s7`, from branch `k1636-s1` (first `git merge-base --is-ancestor d39e363fe k1636-s1` and the
same for `k1626-s6` must both exit 1); then `git merge -q origin/master` if master moved (docs and ledger
only). Bring stage 6's tools: `git checkout k1626-s6 -- .claude/probes/K1626`. `node_modules` as a directory
junction to the main checkout's (never `npm install`). Write only inside your worktree; only `src/physics/`,
`test/`, `.claude/rules/physics-kinks.md`, `.claude/probes/K1626/` (a Muse run is changing
`src/render/gpu_field/`: hands off). Read code through the shell in line ranges; the Read tool only just
before an Edit, and for images. Captures and timings: real-time Chrome only (never `--virtual-time-budget`),
under the perf lock (`scripts/perf_lock.ps1`; the Muse run holds it for long stretches, wait inside the call,
never delete another owner's), ports 5760 to 5764; refuse a busy port and check the listener's command line
names your build; perf6's harness needs its A/A control; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. Commit WIP at every
milestone, the first within 30 minutes, and after any compaction (`git add -f` for probe tools, never their
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only. Keep context small.

## Stop rule

Stop when the report can answer both verdicts or after 2 h of wall clock, whichever first. A compaction is
not a stop: re-read this brief and `git log`. Order of value: part A, B1-B2, the census, the page. On
stopping: commit WIP, append `## Handoff (stage 7)` here, commit, and report as under Done report.
