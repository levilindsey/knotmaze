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
## Handoff (stage 1)

Not landed. Branch `k1656-s1` (worktree `.claude/worktrees/k1635-s1`), candidate in 1f5e53e50 (f4); tools and
captures in `.claude/probes/K1656/` (outputs untracked under `out/`). Stopped at the 2 h cap.

**Causes (observed, shader terms read by the `p_dE` / `p_dD` / `p_dC` debug patches, `dcde.py` / `dmap.py`):**
- A_5 (1938,1080), place 2: the NAMED inherited piece's hard depth gate in `lkGap`'s j loop
  (`if (!(pkey[j] > key + uZt)) continue;`). Chain 15's border has one inherited entry (O = chain 64, window
  iW 0.59-0.62, fully open); the gate margin pkey[j] - key - uZt goes -0.05 (1926,1070), -0.04 (1924,1072),
  +0.02 (1926,1072), +0.08, +0.10 ... +0.33 at (1938,1080) within 2 px along the band, so the named cut jumps
  0 -> 0.32 -> 0.95 and ink 0.98 -> 0.50. The far term is gated off there (rz 0), and K1604 s16's taper flag
  only tapers the far term, never the named piece.
- A_5 (1186,505), place 1: a LABEL switch, not a gate. Chain 24's j73 corner reads its inherited window at
  the corner's fixed anchor (lookQs(lab, lkSb): wm 0.90, lkg 0.91-1.0); at x ~1174 the label becomes chain 1's
  j9 corner, which carries no window (lkg 0, ink 1): a one-column step. The window's true end (k28, wm 0.005)
  lies inside chain 1's corner zone. Not touched by this stage.

**Finder** (`finder.py <capDir> [out.json]`, a border band whose ink drops >= 0.45 within 2 px beside a
faded strip): master A_3 98, A_4 47, A_5 68, A_6 30. Its precision is LOW and unmeasured: most hits viewed
are ordinary crossing-gap tapers, not steps. A better floor (e.g. require the strip to belong to an
inherited window, from a debug capture) is the next finder step.

**Tried:**
- f1 (rejected, `mk_pf1.py`): named piece cut below its gate, scaled by arc 0.4 x depth 0.6 (the named-piece
  analog of K1604 s14 taper (1)). 502 px changed on A_5; greyed solid borders at (1296,592), (2064,176) and
  more: the s14 lore's "adds cut where master had none".
- f2 (1fd9392fe, `mk_pf2.py`, `lkInhRzOn`, `GAP_INH_NAMED_EASE` 0.3): above the gate, the
  named cut is multiplied by ss(0, 0.3, arc along O to where O falls back to the gate), searched in 4 steps
  each way (K1604 s14 taper (3)'s form, on the named piece). Only ever less cut.
  Changed vs master (threshold 8 levels): A_5 128 px in 4 cells, A_4 13 px, A_3 0, A_6 0.
  - A_5 (1936,1074), place 2: the step becomes an ease along ~10 px. Fixed.
  - A_5 (1232,368..400): a corner's full gap turns into a grey patch. Worse (a greyed border).
  - A_5 (1008,560): a fade start moves along, no step. Neutral.
  - A_4 (1186-1189,1402-1408): grey fills a V corner's notch. Worse.
  Finder on f2 A_5: 67 (only place 2 gone, no new hits).
- f3 (`p_f3.json`, A_5 + A_4): f2 only where the taper flag iTp is 1: changes only A_5 (1232,380) (the grey patch): place 2's window is iTp 0.
- f4 (the candidate, 1f5e53e50, `p_f4.json`): f2 only where iTp is 0. Changed vs master: A_5 94 px (place 2 (1936,1072) 67, (1008,560) 27), A_4 13 px (1186-1189,1402-1408, the V corner's notch greyed: WORSE), A_3 and A_6 not captured with f4 (inferred 0: f4 eases a subset of what f2 eases, and f2 changed 0 px there). npm test + build green.

**Numbers:** master vs master (m3 vs m, separate captures, same pinned view): 0 px on A_3..A_6. npm test
(256 files, 3261 tests) and npm run build green on 1fd9392fe and 1f5e53e50. gwMs NOT measured (no lock run).

**Next:** f4's worse place (A_4 (1188,1405), the V corner) and f2's (A_5 (1232,380)) are the s14 lore's warning again ("removing cut past the gate moves the edge
instead of softening it"): an above-gate taper must not reach a place where the named cut is the corner's
whole gap. Try gating the ease to places where the named cut's arc to the gate's flip is short on BOTH the
border's length AND O's (the step is a flip within 2 px of border), or ease by the border's own arc (E's u)
rather than O's. Place 1 needs chain 1's j9 corner to see chain 24's window (or a corner-mix ease across the
label switch). Then the finder's floor, perf (gwMs on A_4 under `scripts/perf_lock.ps1`), the page.

**Tools** (`.claude/probes/K1656/`): `s2cap.ps1` (capture with `-Patch`), `cap.ps1`, `finder.py`, `diffc.py`
(changed cells), `pair.py` / `zoom.py` / `page.py` (crops, the Levi page), `mk_pd*.py` + `dcd*.py` + `dmap.py`
(debug patches and decoders), `mk_pf1.py` / `mk_pf2.py` (candidates as patches), `scene_at.py`, `chains.py`,
`edgecheck.py`, `sheet.py`. Page (m | f4, x3 and x8, 4 rows): `out/K1656_s1_page.png` (untracked).
