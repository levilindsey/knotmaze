# K1456 S19: the 0 px captures again, one link at a time and in this process (hold 2 ran four cap_a.ps1 calls in
# Start-Job beside npm test; none printed a line in 14 min, no profile was ever written, all were killed), one
# shared profile (the first link pays the cold compiles), then npm test if the budget still has room. Call it through
# scripts/perf_lock.ps1. Log: out\h4.log; each link's cap_a output: out\h4-cap-<link>.log.
#   & .\hold4.ps1 [-Base e7d43c614] [-Chg 6f3e1c329] [-Links A_4,daily,L,D_1] [-BudgetMin 19] [-NoTest]
param([string]$Base = "e7d43c614", [string]$Chg = "6f3e1c329", [string[]]$Links = @("A_4", "daily", "L", "D_1"),
  [int]$BudgetMin = 19, [switch]$NoTest, [switch]$TestFirst, [int]$MaxCap = 10)
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s19'; $B = "$env:TEMP\k1456s19-b"
$O = "$W\.claude\probes\K1456\s19\out"; $K = "$W\.claude\probes\K1745\a"; $t0 = Get-Date
function Log($m) { "$(Get-Date -Format HH:mm:ss) +$([int]((Get-Date) - $t0).TotalSeconds) s $m" | Out-File -Append "$O\h4.log" }
function Left { $BudgetMin - ((Get-Date) - $t0).TotalMinutes }
$tags = @("o=$Base", "o2=$Base", "s=$Chg"); $prof = "$env:TEMP\k1456s19-prof-cap4"
function RunTest { if ((Left) -lt 5) { Log "SKIP npm test (budget)" } else { Push-Location $W; npm test *> "$O\h4-test.log"; $e = $LASTEXITCODE; Pop-Location; Log "npm test exit $e" } }
if ($TestFirst -and -not $NoTest) { RunTest }
Log "start: links $($Links -join ','), tags $($tags -join ','), budget $BudgetMin min"
foreach ($lk in $Links) {
  $cap = [int][Math]::Floor([Math]::Min($MaxCap, (Left) - 0.5))
  if ($cap -lt 3) { Log "SKIP $lk (budget: $([Math]::Round((Left), 1)) min left)"; continue }
  & "$K\cap_a.ps1" -Root $B -Tags $tags -Port 5980 -Links $lk -CapMin $cap -Prof $prof -OutName "s19cap4-$lk" *> "$O\h4-cap-$lk.log"
  Log "cap $lk (cap $cap min) ended"
}
if (-not $NoTest -and -not $TestFirst) { RunTest }
# exact19's `none` (gapOnly with lkGap stubbed: the scan and the write alone) beside gapOnly, two runs each
if ((Left) -gt 1.5) {
  $e2 = "$O\ex2"; $fs = @()
  foreach ($v in "none", "gapOnly") {
    $h = if ($v -eq "none") { "$e2\ex_none.frag.hlsl" } else { "$O\ex\ex_gapOnly.frag.hlsl" }
    foreach ($r in 1, 2) { $d = "$e2\ex_$v.frag.h4r$r.hlsl"; Copy-Item $h $d -Force; $fs += $d }
  }
  & pwsh -NoProfile -File "$W\.claude\probes\K1456\s7\fxcbatch.ps1" -Log "$e2\fxc_h4.log" -Par 2 -Cores '1,7' -Files ($fs -join ',') *> "$O\h4-fxc.log"
  Log "fxc none/gapOnly ended"
}
Log "end"
