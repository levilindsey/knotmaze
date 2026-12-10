# K1762 stage 2: the corner join without its cost, and the T corner the sag limit drops

Read `docs/design/K1762_s1_brief.md` first (Levi's words and screenshot, his rules, the spots), then its Handoff
on branch `k1762-s1` (`git show k1762-s1:docs/design/K1762_s1_brief.md`): what stage 1 found, its fix, its tools
(`.claude/probes/K1762/`: `hold_d.ps1`, `hold_checks.ps1`, `cjcount.mts`, `pdiff.mjs`, `mdiff.mts`, `sheet.mjs`).
The "How to work" section there applies here unchanged, with branch `k1762-s2`, worktree
`.claude/worktrees/k1762-s2` (from origin/master, then `git cherry-pick b35cd206f 0fa5945a9` for stage 1's fix
and pins), probe tools in `.claude/probes/K1762/s2/`, ports 5990 to 5994.

Where it stands: stage 1's fix (`b35cd206f`: a corner cut by a THIRD thread now gets its join; spot 3 shows one
round border) is right to the eye and changes nothing else on five mazes, compiles no slower, tests green, but
the gf pass is 17% slower at rest and 39% mid-drag (19.2 to 22.4 ms, 17.0 to 23.6 ms; limit 5%). Cause not
known: the CPU copy counts only 20% more piece lookups inside corner joins that touch 2.7% of pixels.

## This stage

1. **Why it costs.** Build the fix with its new branch switched off by a uniform: if that build is as slow, the
   cost is how the shader compiles (say what changed in the HLSL); if not, it is the extra work. Observed.
2. **Make it cheap.** If it is the work: have `tables.ts` give each corner the one other-chain piece that cuts
   its arc (or none), so the shader tests only that piece and only at corners that have one. If it is the
   compile: restructure until the pass is level. Bar: gf pass at rest and mid-drag within 3% of master
   (`hold_d.ps1`, 7 runs per build), spot 3 still one round border, nothing else changed on A_4, L, D_1, the
   daily and seed 7, and a master-vs-master control for the pixel diff (stage 1 saw 4 stray px without one).
3. **Spot 1, the T corner** (only once 2 holds; commit 2 first so it can land alone): at a T where a thread
   ends on another (A_4: chain 54 on 62), the corner solve in `tables.ts` drops the corner when its sag passes
   0.35h (here 0.467h), so the two border sides meet in a V. Try capping the radius at the sag limit instead of
   dropping. This moves the tables pins and may change about 40 corners on A_4: produce a sheet with EVERY
   corner it changes on A_4, L and seed 7, master | new at x8, and say for each kind whether it is better,
   unchanged to the eye, or worse. Tight turns keep today's ball (K1572); never trade a hook for a point; never
   remove a border. If any kind looks worse, leave 3 out and report it with the sheet.

Other agents are editing nearby: K1456 S17 in pass A's shader text (`gf_glsl.ts`, `gf_halves.ts`), K1424 s7 in
the route cover of `gf_look.ts`, K1764 in `gf_app.ts`. Keep to the corner join and the corner tables; name every
function you touch.

**Checks:** the bars in 2 (and the sheet in 3); offline compile of the three first programs no more than 3% up;
`npm test` (only under the perf lock) and `npm run build` green; pins moved named; no golden re-frozen. A busy
lock is a wait, never a reason to skip a check; keep the last 40 minutes for the checks.

**Done:** 2 holds with every check run (landable alone), and 3 either holds with its sheet or is reported out.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this brief
and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 45 lines: verdict first
(which commit is landable), the cause of the cost, the fix, the pass times, the sheets' paths, the corners 3
changes by kind, checks, pins; then `Ledger items` and the handle fields.