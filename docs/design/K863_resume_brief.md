# K863 resume: where cursive stands, as one sheet Levi can mark up

Levi, 2026-12-08: "I am going to want to continue with cursive work. Maybe we can do that now as well."
Cursive was paused 2026-11-11. This stage changes no letter and no `src/` file: it rebuilds the picture of
where the work stopped, so Levi's next look notes can restart it.

Start from the ledger handles and their briefs (do not guess from memory):
`node $HOME/Repositories/claude-config/tools/ledger.mjs show K863 K1112 K1197 K1225 --repo .`, then
`docs/design/K863_cursive_j3n.md`, `docs/design/K863_trace.md` and the `## K863` / `## K1112` entries of
`docs/ledger_notes.md` (by `Select-String` and ranges, never whole). The kit is untracked in the MAIN
checkout: `C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\trace\work38\` (tools, `cand/J3NV`,
`NOTES_k863n.md`), sheets in `out38/png/`. If any of it is gone, say exactly what is missing and what can be
rebuilt from tracked files.

## Deliver

1. **`docs/design/K863_status.md`** (under 120 lines): the build that is current (J3NV?) and how to rebuild
   its sheet; what Levi last approved and what he last asked for, quoted with dates; each open problem (the
   o notch of J3m, the letters that keep v6.8's presets: c, b, v, w, m, u, and why), each with the letter
   pairs that show it; what the next fix stage would be; and how cursive reaches the screen in the game
   today (the label ink path, `src/render/label/`, `lbi`/`lbp`, today's renderer only) with what a port to
   the gpu-field renderer needs, since today's renderer is being deleted (K1745, `docs/design/K1745_plan.md`).
   Observed (file:line, sheet path) or inferred, marked.
2. **One review sheet, large** (PNG, at least 2400 px wide, in `.claude/probes/K863/resume/`, untracked):
   the current build's alphabet and a set of words covering every open problem, each problem place circled
   and numbered to match the status file; beside each, the approved reference (v6.8 or the font) where one
   exists. Rebuild from the kit's tools; view the sheet yourself before reporting and say what you see at
   each number.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k863-resume C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k863-resume origin/master`
for the tracked file; read the kit in the main checkout in place and write only under
`.claude/probes/K863/resume/` there (change no tracked file in the main checkout, delete nothing). No
servers needed unless the kit's sheet tool needs one (ports 5985 to 5989; no perf lock needed, but take no
timings). Read code and notes through the shell in ranges of at most 60 lines; the Read tool for images
and just before an Edit. Commit on `k863-resume` within 30 minutes and at each milestone; never push,
never bare `git stash`, never edit LEDGER.md. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when both deliverables exist or after 1.5 h of wall clock, whichever first. A compaction is not a
stop: re-read this brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report
in under 50 lines: the sheet's path, the numbered problems, what Levi must answer to restart, anything
missing; then `Ledger items` and the handle fields.

## Handoff

2026-12-08, 21:50 to 22:12, the resume stage agent coordinated by claude session 01SUPGULDxvE5gKXozfaFaFG. Both
deliverables are done; the stop is "deliverables exist".

- Status: `docs/design/K863_status.md` (118 lines), committed 42757bd37.
- Sheet: `.claude/probes/K863/resume/K863_resume_review.png` (3404 x 12220, untracked). The top is the
  rebuilt sheet (font | v6.8 | J3NV, the alphabet and 14 words, eight numbered problems). Below it are 17
  zoomed details, all viewed. `K863_status.md` says what each one shows.
- The tools sit beside it: `resume_sheet.py` (the kit's `sheet_k863n.py` plus circles), `marks.json`,
  `details.ps1` and `probe_src.py`, with their outputs. The status file has the rebuild commands.
- Correction to this brief: cursive does not reach the screen through label ink. In-game text is
  Hershey strands built by text_graph, which every renderer draws, gf included. `src/render/label/`
  holds no cursive code. See the status file's last section.
- Correction to this brief: b, v and w no longer keep v6.8's presets. J3m replaced them with fitted
  exits. Only c, m and u keep their presets by decision.
- Restart: Levi answers K1297 (iterating done, so export the J3NV template for his hand edits; or more
  notes, by number on the sheet).
- Missing:
  - `climb.txt` covers J3N only, not J3NV;
  - J3NV has no template SVG;
  - f's spur has not been viewed at the game's thread width.
