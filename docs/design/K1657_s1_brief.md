# K1657 stage 1: the five faulty grey strips Levi named (rp=gf)

## Levi

On the recount's page of grey strips beside a border (2026-11-30): "the problem cases to my eye are 6, 7, 14,
27, 62. We should fix these". The other strips are the approved soft fade (K1604 stage 16) and stay. Binding
looks: never remove a thread's border; never trade a hook for a point; the under pass keeps its width and its
heading; tight turns keep today's ball; do not use the old renderer as a bar.

## Known

- The places (capture px, dpr 2, border-only captures): tile 6 A_7 (1764,693) a kink at the strip's top;
  tile 7 A_c (1408,637) a dark speck inside the strip; tile 14 A_d (892,1594) a row of black specks; tile 27
  A_c (1680,492) a notch and bend; tile 62 A_b (919,385) a speck. Readings are the coordinator's, from 190 px
  tiles. Picture: recount-1130 worktree `.claude/probes/recount_1130/out/pg_item3_smudge_1.png` (its tools
  and captures are there too; master then was 263f801b1).
- Tools that read the shader's real terms: `.claude/probes/K1656/` and `.claude/probes/K1635/` (debug
  patches through `s2cap.ps1 -Patch`, decoders). K1656's handoff: a debug readout draws only paper when the
  capture compiles two programs; stage 1's one-program dE readout worked. `wdg.py` misplaces the band.
- A branch `k1656-s1` (not landed) changes the j loop's inherited cut in `lkGap`: do not build on it.

## This stage

1. Recapture the five mazes on today's master and confirm each fault is still there (close crops, viewed).
   Make coloured captures beside the border-only ones so the shape reads (K1656's `levi_pair` tool).
2. The cause at each place, as observed from the shader's terms or the scene data, and whether one rule
   covers them. If the causes differ, fix the largest group and report the rest.
3. **Done:** each fixed place clean in close crops, viewed; pixels changed against master on those mazes
   listed in full and each viewed, none worse, the approved strips pixel for pixel (master against master 0 px
   first); `gwMs` p50 on A_4 within 3% of master (perf lock, last); `npm test`, `npm run build` green; one
   page for Levi, viewed by you, `master | stage 1`, coloured x3 and border x8, one row per named place plus
   any place that got worse.

## Done report

Verdict first: ready to land, yes or no. Per place: still there or not, the cause in a sentence, fixed or not.
The rule in three sentences, every changed place with a one-line reading, the page path, numbers, tests, what
is left. Then a `Ledger items` list and handle fields.

## How to work


`Get-Date` first. PowerShell. Work in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1635-s1` on a new branch `k1657-s1` from
`origin/master` (check `git status` first; commit nothing of others). Write only inside it. Stay inside
`src/render/gpu_field/gf_look.ts` and its tests; say which functions you changed. Another agent (K1643 s5)
edits `gf_app.ts` and `gf_worker.ts`. Read code through the shell in line ranges; the Read tool only just
before an Edit, and for images. Real-time Chrome only (never `--virtual-time-budget`); ports 5780 to 5784;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. **Never `git worktree
remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** No `discard` inside
a value-returning GLSL function; the bake stays split. A patched capture takes about 4 min: one at a time.
Timings under `scripts/perf_lock.ps1` (never delete another owner's). Commit WIP at every milestone, the first
within 30 minutes, and after any compaction (`git add -f` for probe tools in `.claude/probes/K1657/`, never
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only. Keep context small.


## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit WIP, append `## Handoff (stage 1)` here, commit, and report as
under Done report.
## Handoff (stage 1)

Stage 1 stopped at 19:50 (started 18:23). **Not landed.** The rule fixes three of the five places (7, 27, 62),
and no change I viewed is worse. Two Done lines fail, though. First, gwMs on A_4 is +3.8%, over the 3% gate.
Second, the rule also changes 59 to 88 px per test maze on strips Levi did not name. Those changes are the same
specks and notches on a fade's edge; the body of the approved fade is never touched.

**State:**
- Branch `k1657-s1`, worktree `.claude/worktrees/k1635-s1`. Never pushed.
- Code is 2b8c58299 (`gf_look.ts`, `lkFringe` only). Tools are in b0132db60 and in this commit.
- Evidence is in `.claude/probes/K1657/` (tools tracked, outputs untracked):
  - `out/pages/K1657_s1.png` is the page;
  - `out/v1/d_A_{7,b,c,d}.png` are the change sheets, one tile pair per changed cluster;
  - `out/v1/d_A_*.txt` are the cluster lists;
  - `out/perf_s1*.log` are the timings.

**The rule (class a).**
1. A fringe pixel on a flagged arc that has no piece within h + aa takes stage 10's fallback, the lowest-key piece
   within h + INH_FR.
2. When that piece's arc is unflagged, master leaves the pixel uncut. That leftover shows as a dark speck or notch
   on the fade's edge.
3. Stage 1 instead cuts the pixel by the lowest *flagged* piece within h + INH_FR, and changes nothing else.

**Per place** (capture px, dpr 2):
- **Tile 6, A_7 (1764,693), kink:** still there. This is class b. Chain 55's corner-label pixels at (1771-1774,
  674-680) have cut 0. Their lkGap is evaluated at the label chain's fixed corner point (lookQs), so they get no
  cut while their neighbours get the inherited far cut. Not fixed.
- **Tile 7, A_c (1408,637), speck:** fixed. The speck itself is the dark block at (1398-1400,639-641); it was a
  status-3 fringe and now reads as a clean fade, coloured and border. A 1 px dark own-corner pixel at (1395,638) is
  unchanged from master, under the upper thread's edge. Its cause is different and it is not in this rule.
- **Tile 14, A_d (892,1594), row of specks:** still there. This is class b: chain 6's corner-label pixels at
  (894,1587), (895,1586) and (896,1584). Not fixed.
- **Tile 27, A_c (1680,492), notch:** fixed. The status-3 pixels at (1681-1683,490-493) are cut, and the dark curl
  is gone in coloured.
- **Tile 62, A_b (919,385), speck:** fixed. The status-3 pixels at (918-922,382-386) are cut, and the speck is gone
  in coloured.

**Changed places.** Master against stage 1, every cluster viewed on the sheets:
- A_7: 59 px, 23 clusters. A_b: 81 px, 23. A_c: 87 px, 29. A_d: 88 px, 27. Those counts are above master's run
  noise. Master against master was 0 / 0 / 0 px, plus 2 px at 1 level on A_d (896,196) and (900,209).
- Every cluster is a fringe pixel at a fade's edge, near a junction or a turn. Almost all read better: a black or
  grey speck or spur goes, and the fade reads cleaner. Examples are A_7 (985,354) and (1453,1511), A_b (1999,1198),
  A_c (2327,1333) and (1019,274), and A_d (1696,887) and (1818,1165), the last two eyes of tight turns. In those
  two eyes the black spurs go and the borders stay.
- Two clusters I could not call better or worse, so both are rows 6 and 7 on the page:
  - A_7 (1298,1082): the inside corner of a hook moves 1 px up over 3 px, and the bar stays 5 px.
  - A_c (1844,1276): a thread's fade starts about 4 px sooner on its left edge. The separate isolated black
    square beside it, at (1839,1276-1281), is unchanged and is a master leftover.
- No border is lost, and no ball or hook changes shape.

**Numbers.**
- gwMs p50 on A_4, under the perf lock, in four M/B pairs:
  - master: 20.8, 21.5, 20.8, 20.6 (mean 20.9);
  - stage 1: 21.7, 21.9, 21.6, 21.7 (mean 21.7).
  - That is +3.8%, and stage 1 was slower in every pair.
- tablesMs moved the same way: master 16.9, stage 1 17.5.
- The second run waited 36 s for another lock owner.
- My likely reading, not measured: the status-3 pixels that now go on to lkGap and lkMarker add the time. A second
  inlined lkWinM call site may add some too.
- `npm test` is green: 3261 passed, 8 skipped. `npm run build` is green.

**Next.** This waits on Levi, from the page:
1. Does he want the rule's extra fixes on strips he did not name? They are the same fault.
2. Is +3.8% acceptable? If not, a stage 2 has to make it cheaper.

Class b (tiles 6 and 14) would be its own stage, and only if he names it. A possible approach: a corner-label pixel
takes q from the label chain's nearest piece projection, instead of the fixed corner point.