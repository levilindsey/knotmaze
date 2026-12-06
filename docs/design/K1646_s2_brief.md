# K1646 stage 2: the borders stay; their notches and breaks go

Look fix, rp=gf. Start from stage 1's handoff (`docs/design/K1646_s1_brief.md` on branch `k1646-s1`, its
`.claude/probes/K1646/s1/notes.md`, patches and evaluator tools; worktree `.claude/worktrees/k1646-s1`).

## What Levi said (2026-12-06, of the proposal to paint tiny holes over)

"K1646: DO NOT REMOVE THE BLACK BORDERS! Instead, fix the notches in the black borders."

So: a tiny real hole between threads KEEPS its complete border (the standing rule: never remove a thread's
border). What is wrong is where a border is notched, broken or leaves bits.

## The places (today's master, capture pixels at device scale 2, default settings)

1. **Specks**, A_3 (875,614): the hole enclosed by c64, c31 and c62 has a real outline, but the retry corner
   k249 at j73 covers most of it and leaves specks. Wanted: the hole's border drawn whole and clean (stage 1
   saw "a small triangle-shaped hole outline" when k249 was dropped: that is the right direction), with no
   clean round elsewhere turned into a point (stage 1's foot-position rule broke A_4 j25 and j130: find a
   test that tells this corner from those).
2. **Ring**, A_6 (2153,676): a complete border of a real hole. It stays. Check only that its outline is
   clean (no notch, no step) and report; do not remove or thin it.
3. **Nick**, A_6 near (2124,670): a small tooth sticking out of the left thread's border just left of the
   ring (visible in K1696's place 1 picture at x3). Find what draws it and make that border run smooth.
4. **Spike**, A_4 (1838,661) (K1640): the lone fold of c40. One more try with a test that is not the legs'
   angle (for example how long the two borders run side by side past the mitre); A_3's clean V points at
   (1696,231), (1899,1370), (1550,1616) must not change. If it cannot be done without a miss, leave it and
   report.

## This stage

Per place: the cause (observed from the scene and a debug capture, apart from what is inferred), then the
fix. Every place the fix changes on A_3, A_4, A_5, A_6, A_7, A_a, A_c, A_d, D_1 and L: changed px per maze
(threshold 8 levels) and a page `.claude/probes/K1646/s2/out/page/index.html` (untracked), one row per
changed place (before x3 and x8, after x3 and x8, GPU captures), the named places first. View every row and
class it: a named place / the same kind (a broken or notched border made whole) / a miss. A border that
disappears or gets shorter anywhere is a miss. More than about 20 changed places: report the count and the
three clearest instead of forcing it. Rules that stand: never remove a thread's border; never trade a hook
for a point; the under pass keeps its width and heading; tight turns keep today's ball (K1572); the shadow
gap, the one-gap twist rule and the jag's rounded corner keep their looks.

**Done:** the specks are a whole border, the nick is gone, the ring is untouched or cleaner, the spike is gone
or reported; no miss row; a same-build pair is 0 px; `npm test`, `npm run build` green; gf pass timing and
table build time on A_4 level against master under the perf lock.

## Done report

Verdict first: ready to show Levi, yes or no. Per place: cause in two sentences, change in two. Changed places
with counts per class, the page's path, tests, what is left. Then `Ledger items` and the handle fields.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree before anything else:**
`git worktree add -b k1646-s2 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1646-s2 origin/master`,
then work ONLY there (not in the folder you start in); bring stage 1's tools over with
`git checkout k1646-s1 -- .claude/probes/K1646/s1 docs/design/K1646_s1_brief.md`; `node_modules` as a
directory junction to the main checkout's (never `npm install`). Probe tools in `.claude/probes/K1646/s2/`.
Ports 5880 to 5884. Another agent (K1695) changes `solveGfCorners`' far solve in `tables.ts`, and another
(K1139) the pulse code: keep your diff narrow and say which functions you changed.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets (five rows a sheet), one image
at a time. Read code ONLY through the shell; the Read tool only on the exact file just before an Edit, and
for images.

Real-time Chrome only (never `--virtual-time-budget`); look shots pass `&snd=none` and wait for
`__knotGf.stats.passes > 0`; every timing and pixel-exact capture under the perf lock
(`scripts/perf_lock.ps1`; never delete another owner's lock); refuse a busy port and check the listener is
your build; throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers
and Chromes and delete your preview build directories under `$env:TEMP` before you stop. **Never `git worktree
remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit WIP at every
milestone, the first within 30 minutes, and after any compaction, with a short
`.claude/probes/K1646/s2/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not move
gf's border strokes toward the old renderer's, and do not use the old renderer's strokes as a bar.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report. This is the second stage on these marks: what it cannot land goes back to Levi with a
picture, not to a third stage.
