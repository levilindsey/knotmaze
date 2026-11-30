# K1656 stage 1: the abrupt step where a border's fade starts (rp=gf)

## Levi

The soft fade at crossings (K1604 stage 16) is his approved look. On K1635's page (2026-11-30) he kept the
grey hairline ("mostly doing the right thing") and named what worries him: "the abrupt transition from the
portion of border that's faded to the adjacent portion that isn't faded." Binding looks: never remove a
thread's border; never trade a hook for a point; the under pass keeps its width and its heading; tight turns
keep today's ball; do not use the old renderer as a bar. The hairline is not this stage's fault to remove.

## Known (handoffs in `K1635_s1..s3_brief.md`; tools `.claude/probes/K1635/`)

- Seen on master at x8: A_5 (1186,505) and A_5 (1938,1080): the border runs solid, then at one pixel column
  becomes the grey faded strip, a hard step ACROSS the border's length. Page: k1635-s1 worktree
  `.claude/probes/K1635/out/s3_master_page.png` (rows 1 and 3). Coordinator's reading, not Levi's marking.
- Possibly the same: K1635's "border fades out then returns solid" places (A_4 x106, A_3 x298, A_4 x61,
  A_3 x348; k1604-s11 worktree `out/pages/diff_1.png`).
- The fade is `lkCut`'s e-ramp in the inherited window (`lkInhAt` in `lkGap`, `gf_look.ts`). `dbg.py` with the
  `p_d*.json` patches (`s2cap.ps1 -Patch`) reads the shader's real terms; `wdg.py` misplaces the band: do not
  judge with it. Stage 2's ramp rule (k1635-s2) washed borders grey and shortened the wide fades: do not repeat.

## This stage

1. Find the cause at the two A_5 places from the shader's terms: which factor switches at the step (the
   window's start along the thread, a label change E/O, a clamp). State it as observed, with the numbers.
2. Count the kind on A_3..A_6 with a finder (a border whose ink drops by more than half within 2 px along its
   length beside a faded strip), floor first, and view a sample of its hits.
3. Fix: the border's ink eases into the fade along its length, with no step. You own the technique.
4. **Done:** the two A_5 places and every finder hit viewed in close crops with no step, no lost or greyed
   border elsewhere, no new speck, notch or block; pixels changed against master only at step places (list
   them; master against master 0 px first); `gwMs` p50 on A_4 within 3% of master (perf lock, timings last);
   `npm test`, `npm run build` green; one page for Levi, viewed by you, `master | stage 1`, x3 and x8, at
   most 6 rows, including any place that got worse.

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the rule in three, the counts, every
changed place with a one-line reading, the page path, numbers, tests, what is left. Then a `Ledger items` list
and handle fields.

## How to work

`Get-Date` first. PowerShell. Work in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1635-s1` on a new branch `k1656-s1` from
`origin/master` (check `git status` first; commit nothing of others). Write only inside it. Stay inside
`src/render/gpu_field/gf_look.ts` and its tests; say which functions you changed. Another agent (K1643 s5)
edits `gf_app.ts` and `gf_worker.ts`. Read code through the shell in line ranges; the Read tool only just
before an Edit, and for images. Real-time Chrome only (never `--virtual-time-budget`); ports 5780 to 5784;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. **Never `git worktree
remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** No `discard` inside
a value-returning GLSL function; the bake stays split. A patched capture takes about 4 min: one at a time.
Timings under `scripts/perf_lock.ps1` (never delete another owner's). Commit WIP at every milestone, the first
within 30 minutes, and after any compaction (`git add -f` for probe tools in `.claude/probes/K1656/`, never
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only. Keep context small.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit WIP, append `## Handoff (stage 1)` here, commit, and report as under
Done report.