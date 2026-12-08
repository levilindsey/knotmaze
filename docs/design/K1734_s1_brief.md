# K1734 stage 1: the traveled-path highlight has no border of its own (rp=gf, gfh=1)

Levi, 2026-12-08, playing `https://levi.dev/knotmaze/?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1` (the border link
look, gold traveled path): "The traveled-path highlight should not have it's own border". He sent no
picture. In earlier crops of this look the gold band shows a darker olive edge of its own along its sides
and at its ends, beside or over the thread's black border.

## This stage

1. **Look.** Desktop Chrome, the link with `&snd=none`, walk a route of 20 or more moves through junctions,
   crossings (over and under) and a turn back; at rest, gf drawing. Crop at x4: a straight run, an over
   pass, an under pass, a junction the route turns at, the route's end at the head, a place the path
   doubles back. Say exactly what border the highlight draws (colour, width, where: sides, ends, at
   crossings) and which code draws it (`lkRoute` and its helpers in `src/render/gpu_field/gf_look.ts`; the
   route band; any casing or rim). Check the same on the default look (`?4&rp=gf&gfh=1`, no link look) and on
   L (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`).
2. **Remove it.** The highlight is a flat colour that fills the thread between the thread's own borders:
   no darker or lighter line of its own along its sides or at its ends. The thread's own border stays
   exactly as it is off the route (never remove, thin or recolour a thread's border; crossing gaps stay).
   Where the highlight ends mid-thread (the head, a branch) it ends without a line. You own the technique.
   If two readings of "its own border" exist on screen (say a side edge and an end cap), make a sheet of
   each removed separately and both removed, and report: do not pick for Levi beyond the plain reading.
3. Others are at work in the same file: K1456 S3 restructures gf's shader sources with no pixel change,
   K1733 s1 fixes the crossing gap shadow's width (`lkGap`). Keep the change small and local to the route's
   paint; `git fetch; git rebase origin/master` before your first src commit and before you stop. Branch
   `k1424-s4` holds unlanded `lkRoute` work (the neighbour-fan cover): do not take it.

**Checks:** master | fix at x4 for each crop of step 1 on the three links, same walk (`PRELOAD=1`, page
chrome masked, `&phw=0`); 0 px against master off the route and with no route walked; gf pass time at rest
level with master. View each sheet.

**Done:** no border of the highlight's own in any crop, the thread's borders and gaps as master; `npm test`,
`npm run build` green; no physics golden re-frozen (name each pin moved).

## How to work, stop rule

As `docs/design/K1729_s1_brief.md` ("How to work" and "Stop rule", same rules, 2 h cap, same report shape),
with: worktree and branch `k1734-s1` from origin/master, probes in `.claude/probes/K1734/` (walk and junction
tools: `git checkout k1424-s4 -- .claude/probes/K1424/s4 .claude/probes/K1424/s5`; capture tools:
`git checkout k1729-s1 -- .claude/probes/K1729`), ports 5990 to 5994. Put the sheets Levi will be shown in
`C:\Users\lsl\AppData\Local\Temp\claude\C--Users-lsl-Repositories-knotmaze\09c7a672-a414-402a-97da-b3176839a2e5\scratchpad\route`.
