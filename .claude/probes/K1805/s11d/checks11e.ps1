# K1805 s11e (checks11e.ps1): the checks s11d left, on New (9b528f498: wgRollLoops on gf's field passes) against Old
# (80857b320 = origin/master ef166d2a6's src), each part in its own perf-lock hold (scripts/perf_lock.ps1, under 25 min):
#   drag    s10's drag10.mjs, WebGPU (gfb=wgpu) only, GPUT=1 (every WebGPU render pass's GPU ms by timestamp query),
#           A_4 and the daily, both builds alternated by round, ROUNDS 5 (s10's n) + one warm-up load each
#           (s10\out\s11e_drag.json; profile $env:TEMP\k1805s11e-prof-drag, removed after)
#   dragq   the same without the timestamp hook, gl and wg (the gl rows are the control: WebGL's text is the same),
#           ROUNDS 2 (s10\out\s11e_dragq.json)
#   cap     s11a task3b.ps1 -Parts cap: rest and the drag pose, gl against auto, A_4, D_1, L, the daily (s11a\out\s11e_t3b)
#   faults  s11a fb11.ps1 -Part faults -Rounds 1 (s11a\out\fbe)
#   loss    s11a fb11.ps1 -Part loss (s11a\out\fble), then s9d lossrv9d.ps1 New against Old (s9d\out\lossrve)
#   loads   s11b hold11b.ps1 -Second -WaitRv, n 5, cells alternated: oa/na/ng (A_4: Old auto, New auto, New gl),
#           nda/ndg (the daily: New auto, New gl) (s11b\out\abe)
#   pwsh -File checks11e.ps1 [-Parts drag,dragq,cap,faults,loss,loads] [-Old 80857b320] [-New 9b528f498]
param([string[]]$Parts = @('drag', 'cap', 'faults', 'loss', 'loads'), [string]$Old = '80857b320', [string]$New = '9b528f498')
$K = $PSScriptRoot
$repo = (Resolve-Path "$K\..\..\..\..").Path
$lock = Join-Path $repo 'scripts\perf_lock.ps1'
$own = 'claude K1805 s11e agent'
$log = Join-Path $K 'out\checks11e.log'
foreach ($d in 's11d', 's10', 's11a', 's11b', 's9d') { New-Item -ItemType Directory "$K\..\$d\out" -Force | Out-Null }
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
$drag = {
  param($name, $env1)
  "$env1 & '$K\..\s10\hold10.ps1' -Out '$K\..\s10\out\$name.json' -Prof `"`$env:TEMP\k1805s11e-prof-$name`" " +
  "-Builds 'm=k1805s7-b\$Old', 'n=k1805s7-b\$New' -Log '$K\..\s10\out\$name.log'; " +
  "Remove-Item -LiteralPath `"`$env:TEMP\k1805s11e-prof-$name`" -Recurse -Force -ErrorAction SilentlyContinue"
}
foreach ($p in ($Parts -join ',' -split ',')) {
  Log "checks11e part $p"
  $cmd = ''
  switch ($p) {
    'drag' { $cmd = & $drag 's11e_drag' "`$env:LINKS = 'A_4,daily'; `$env:ROUNDS = '5'; `$env:KINDS = 'wg'; `$env:GPUT = '1';" }
    'dragq' { $cmd = & $drag 's11e_dragq' "`$env:LINKS = 'A_4,daily'; `$env:ROUNDS = '2'; `$env:KINDS = 'gl,wg'; `$env:GPUT = '0';" }
    'cap' { $cmd = "& '$K\..\s11a\task3b.ps1' -Chg $New -Parts cap -OutName s11e_t3b" }
    'faults' { $cmd = "& '$K\..\s11a\fb11.ps1' -Chg $New -Part faults -Rounds 1 -Tag fbe" }
    'loss' {
      $cmd = "& '$K\..\s11a\fb11.ps1' -Chg $New -Part loss -Tag fble; " +
        "& '$K\..\s9d\lossrv9d.ps1' -Chg $New -Base $Old -Tag lossrve"
    }
    'loads' {
      $cmd = "& '$K\..\s11b\hold11b.ps1' -Builds 'o=$Old,n=$New' -Cells 'oa=o:a4:&gfb=auto,na=n:a4:&gfb=auto,ng=n:a4:&gfb=gl,nda=n:dy:&gfb=auto,ndg=n:dy:&gfb=gl' -Rounds 5 -Second -WaitRv -Tag abe"
    }
    default { Log "unknown part $p" }
  }
  if (-not $cmd) { continue }
  pwsh -NoProfile -File $lock -Owner $own -What "s11e checks: $p" -Cmd $cmd 2>&1 | Select-Object -Last 8 | ForEach-Object { Log "  $_" }
  Log "checks11e part $p done"
}
exit 0
