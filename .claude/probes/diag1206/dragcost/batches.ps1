# diag1206 dragcost: writes the batch files run.ps1 reads (warm, hold1..hold4) next to this script (untracked .txt).
#   pwsh -NoProfile -File batches.ps1
# Links: K1643's A and L (.claude/probes/K1643/links.txt) with &snd=none; g = rp=gf, t = today's renderer (no rp).
# Stand: K1643 s12's (load, settle to the first sleep capped at 60 s, rest, the scripted 10 s drag), rest 5 s.
$d = $PSScriptRoot
$A = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1'; $L = '3.FCBQ1H6L4-6NPbeg8HHN09w&gfh=1'
$st = 'PROFILE=warm;PHASES=load,settle,rest,drag;SETTLE_S=60;REST_S=5;DRAG_S=10'
function Q($n) { $q = if ($n[1] -eq 'A') { $A } else { $L }; $rp = if ($n[0] -eq 'g') { '&rp=gf' } else { '' }; "$q$rp&snd=none" }
@("# warm the throwaway profile (gf programs compiled), outside the lock: not a timing",
  "wA | 5910 | $(Q 'gA') | PROFILE=warm;PHASES=load", "wL | 5910 | $(Q 'gL') | PROFILE=warm;PHASES=load",
  "wA2 | 5910 | $(Q 'gA') | PROFILE=warm;PHASES=load") | Set-Content "$d/warm.txt"
$h1 = @("# hold 1: 1x, min build 5910, warm profile; A and L, gf and today's, interleaved twice")
foreach ($r in 1, 2) { foreach ($n in 'gA', 'tA', 'gL', 'tL') { $h1 += "$n$r | 5910 | $(Q $n) | $st" } }
$h1 | Set-Content "$d/hold1.txt"
$h2 = @("# hold 2: Chrome CPU throttling 4x and 6x on main and every worker target, applied after the settle (K140): a PROXY for the Pixel")
foreach ($t in 4, 6) { foreach ($n in 'gA', 'tA', 'gL', 'tL') { $h2 += "$n${t}x | 5910 | $(Q $n) | $st;THROTTLE=$t" } }
$h2 | Set-Content "$d/hold2.txt"
$h3 = @("# hold 3: core contention as a phone proxy: node, Chrome and every child limited to 2 physical cores (5) and 4 (55), 1x")
foreach ($m in @(@('5', 'c2'), @('55', 'c4'))) { foreach ($n in 'gA', 'tA', 'gL', 'tL') { $h3 += "$n$($m[1]) | 5910 | $(Q $n) | $st;AFFINITY=$($m[0])" } }
$h3 | Set-Content "$d/hold3.txt"
# What ran on 2026-12-06 (the lock was contended): h1r1 = hold 1's first rep; h3c2 = hold 3's 2-core rows plus K1680's
# slice workers off for the channel (chanPool false) and a second gA rep.
Get-Content "$d/hold1.txt" | Where-Object { $_ -notmatch '2 \|' } | Set-Content "$d/h1r1.txt"
$h3c2 = @(Get-Content "$d/hold3.txt" | Where-Object { $_ -notmatch 'c4 \|' })
$st2 = "$st;AFFINITY=5"
$h3c2 += "# K1680's 4 slice workers off for the channel's builds (chanPool false: the gf worker alone), same 2 cores"
$h3c2 += "gAc2s0 | 5910 | $(Q 'gA') | $st2;GFOPTS={`"chanPool`":false}"
$h3c2 += "gLc2s0 | 5910 | $(Q 'gL') | $st2;GFOPTS={`"chanPool`":false}"
$h3c2 += "gAc2r | 5910 | $(Q 'gA') | $st2"
$h3c2 | Set-Content "$d/h3c2.txt"
$st4 = 'PROFILE=warm;PHASES=load,settle,rest,drag;SETTLE_S=60;REST_S=3;DRAG_S=8;PROF=1'
$h4 = @("# hold 4: CPU profiles of main and every worker (nomin 5911; attribution, not timings), 1x, then 6x for gL and tL")
foreach ($n in 'gA', 'tA', 'gL', 'tL') { $h4 += "p$n | 5911 | $(Q $n) | $st4" }
foreach ($n in 'gL', 'tL') { $h4 += "p${n}6x | 5911 | $(Q $n) | $st4;THROTTLE=6" }
$h4 | Set-Content "$d/hold4.txt"
