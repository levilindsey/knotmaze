# K863 stage: cursive, where it stands on J3NW_a and its worst joins fixed

Levi, 2026-12-11: "please fix any remaining cursive issues" (cursive was paused since 2026-11-11; this
resumes it). He picked the word-end o tail J3NW_a on 2026-12-10; its template is tracked at
`.claude/probes/K863/trace/out39/cursive_template.svg` (he may hand-edit it: read it, never rewrite it
wholesale). Lore: `docs/design/K863_trace.md`, `docs/design/K863_o_tail_brief.md` (Handoff on branch
`k863-otail`), ledger notes `## K863`, `## K1112` in `docs/ledger_notes.md` (read the LAST section of each
only), and the open items K937 (joins into o), K949 (fe, bk off the font), K1006 (leads and tails), K991
(cusp entries), K1112 (one join rule), K1747 (run climb.txt on the current sheet first), K977, K998.
The cursive kit and its unlanded pipeline live in the main checkout's untracked
`.claude/probes/K863/` (`C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\`): copy what you need, do
not edit it in place.

## This stage

1. State of play, observed: what the app draws for cursive text today (which data, which version) against
   J3NW_a; whether the pipeline reads the tracked template; what it takes to make the app draw J3NW_a. If
   that is wiring only (no look change beyond adopting the picked sheet), do it.
2. Run the kit's measures (K1747's climb.txt and the join census) on J3NW_a over the review words plus
   K998's missing pairs. Rank every join and letter fault by size.
3. Fix the worst ones, numerically bounded: joins whose offset from the font exceeds the kit's own bound
   (K937, K949), knees and notches over bound (K1006, K977). Never change a letter body's shape beyond what
   the measure requires; b, v, w, c, m, u keep their presets (K1112's re-scope). Levi's approved looks stand:
   every join you touch must measure closer to the font AND look no worse at x4 beside the approved sheet.
4. A review sheet for the coordinator and Levi: the review words on J3NW_a before | after, each changed join
   circled, plus a list of what still measures over bound and was left (with its number).

**Checks:** the kit's measures before and after as one table; `npm test` green if any `src/` or tracked data
changed (take `scripts/perf_lock.ps1` for it; other agents time loads); nothing else in the app moves (0 px
on a maze without text).

**Done:** steps 1 to 4. Two failed attempts on one join: leave it, list it.

## How to work

`Get-Date` first. PowerShell. Own worktree:
`git fetch -q; git worktree add -b k863-s40 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k863-s40 origin/master`;
`node_modules` as a directory junction to the main checkout's (never `npm install`). Tools in
`.claude/probes/K863/s40/` (`git add -f` tools only, never outputs). Ports 5930 to 5934. Keep context small:
long output to files, read at most 40 lines; code through the shell, the Read tool only just before an Edit
and for images. Kill your servers and Chromes before stopping; never force-remove a worktree or recursively
delete a folder holding a `node_modules` junction. Commit WIP within 30 minutes and every 30 after. Never
push, never bare `git stash`, never edit LEDGER.md. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 40 lines:
state of play first, then the table, what was fixed, what was left, the sheet paths; then `Ledger items` and
the handle fields.