# K1805 s11d (checks11d.ps1): the stage's checks on build New (wgRollLoops) against Old (master's src), each part in its
# own perf-lock hold (scripts/perf_lock.ps1; every hold under 25 min), in turn:
#   loads   cold and returning visits, n 5, cells alternated (s11b hold11b.ps1 -Second -WaitRv, s11b\out\abd):
#           oa = Old A_4 auto, na / ng = New A_4 auto / gl, nda / ndg = New daily auto / gl (s11c's cells)
#   scenes  gl against auto on New: rest on A_4, D_1, L, the daily; fog, both ripples, pluck on A_4
#           (s11a run11.ps1 -Only base,fog,ripw,ripg,plk, s11a\out\s11d_sc)
#   scenes2 the drag pose and rest, gl against auto, on the four links (s11a task3b.ps1 -Parts cap, s11a\out\s11d_t3b),
#           then the no-key picture Old against New on A_4, D_1, L and the daily (s11b nokey11b.ps1, s11b\out\nokeyd)
#   drag    s10's drag10 (A_4 and the daily, gl and wg, both builds, ROUNDS 3; s10\out\s11d_drag.json)
#   faults  s11a fb11.ps1 -Part faults -Rounds 1 (s11a\out\fbd)
#   loss    s11a fb11.ps1 -Part loss (s11a\out\fbld), then s9d lossrv9d.ps1 New against Old (s9d\out\lossrvd)
#   pwsh -File checks11d.ps1 [-Parts loads,scenes,scenes2,drag,faults,loss] [-Old 80857b320] [-New 97adaab91]
param([string[]]$Parts = @('loads', 'scenes', 'scenes2', 'drag', 'faults', 'loss'), [string]$Old = '80857b320',
  [string]$New = '97adaab91')
$K = $PSScriptRoot
$repo = (Resolve-Path "$K\..\..\..\..").Path
$lock = Join-Path $repo 'scripts\perf_lock.ps1'
$own = 'claude K1805 s11d agent'
$log = Join-Path $K 'out\checks11d.log'
New-Item -ItemType Directory (Join-Path $K 'out') -Force | Out-Null
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
foreach ($p in ($Parts -join ',' -split ',')) {
  Log "checks11d part $p"
  $cmd = ''
  switch ($p) {
    'loads' {
      $cmd = "& '$K\..\s11b\hold11b.ps1' -Builds 'o=$Old,n=$New' -Cells 'oa=o:a4:&gfb=auto,na=n:a4:&gfb=auto,ng=n:a4:&gfb=gl,nda=n:dy:&gfb=auto,ndg=n:dy:&gfb=gl' -Rounds 5 -Second -WaitRv -Tag abd"
    }
    'scenes' { $cmd = "& '$K\..\s11a\run11.ps1' -Chg $New -Only 'base,fog,ripw,ripg,plk' -OutName s11d_sc" }
    'scenes2' {
      $cmd = "& '$K\..\s11a\task3b.ps1' -Chg $New -Parts cap -OutName s11d_t3b; " +
        "& '$K\..\s11b\nokey11b.ps1' -Old $Old -New $New -OutName nokeyd"
    }
    'drag' {
      $cmd = "`$env:LINKS = 'A_4,daily'; `$env:ROUNDS = '3'; `$env:KINDS = 'gl,wg'; " +
        "& '$K\..\s10\hold10.ps1' -Out '$K\..\s10\out\s11d_drag.json' -Prof `"`$env:TEMP\k1805s11d-prof-drag`" " +
        "-Builds 'm=k1805s7-b\$Old', 'n=k1805s7-b\$New' -Log '$K\..\s10\out\s11d_drag.log'"
    }
    'faults' { $cmd = "& '$K\..\s11a\fb11.ps1' -Chg $New -Part faults -Rounds 1 -Tag fbd" }
    'loss' {
      $cmd = "& '$K\..\s11a\fb11.ps1' -Chg $New -Part loss -Tag fbld; " +
        "& '$K\..\s9d\lossrv9d.ps1' -Chg $New -Base $Old -Tag lossrvd"
    }
    default { Log "unknown part $p" }
  }
  if (-not $cmd) { continue }
  pwsh -NoProfile -File $lock -Owner $own -What "s11d checks: $p" -Cmd $cmd 2>&1 | Select-Object -Last 8 | ForEach-Object { Log "  $_" }
  Log "checks11d part $p done"
}
exit 0
