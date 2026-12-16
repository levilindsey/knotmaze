# K1805 s11c (checks11c.ps1): the stage's checks on build New (the fix) against Old, each part in its own perf-lock
# hold (scripts/perf_lock.ps1; every hold under 25 min), in turn:
#   scenes  task 3: gl against auto with the panel open on A_4, and after a resize to 900x700 (run11c.ps1, out\panc,
#           out\rszc), then the no-key picture Old against New on A_4, D_1, L and the daily (s11b nokey11b.ps1,
#           s11b\out\nokeyc)
#   loads   cold and returning visits, n 5, cells alternated (s11b hold11b.ps1 -Second -WaitRv, s11b\out\abc):
#           oa = Old A_4 auto, na / ng = New A_4 auto / gl, nda / ndg = New daily auto / gl
#   faults  s11a fb11.ps1 -Part faults -Rounds 1 (s11a\out\fbc)
#   loss    s11a fb11.ps1 -Part loss (s11a\out\fblc)
#   pwsh -File checks11c.ps1 [-Parts scenes,loads,faults,loss] [-Old 538ce969b] [-New 80857b320]
param([string[]]$Parts = @('scenes', 'loads', 'faults', 'loss'), [string]$Old = '538ce969b', [string]$New = '80857b320')
$K = $PSScriptRoot
$repo = (Resolve-Path "$K\..\..\..\..").Path
$lock = Join-Path $repo 'scripts\perf_lock.ps1'
$own = 'claude K1805 s11c agent'
$a4 = '4.FGH1HtvQeDjm6e4BII'
foreach ($p in ($Parts -join ',' -split ',')) {
  "$(Get-Date -Format HH:mm:ss) checks11c part $p"
  $cmd = ''
  switch ($p) {
    'scenes' {
      $cmd = "& '$K\run11c.ps1' -OutName panc -Sha $New -Tags 'gl,au' -Env 'PANEL=1' -Pairs 'panA_4=$a4'; " +
        "& '$K\run11c.ps1' -OutName rszc -Sha $New -Tags 'gl,au' -Env 'RESIZE=900x700' -Pairs 'rszA_4=$a4'; " +
        "& '$K\..\s11b\nokey11b.ps1' -Old $Old -New $New -OutName nokeyc"
    }
    'loads' {
      $cmd = "& '$K\..\s11b\hold11b.ps1' -Builds 'o=$Old,n=$New' -Cells 'oa=o:a4:&gfb=auto,na=n:a4:&gfb=auto,ng=n:a4:&gfb=gl,nda=n:dy:&gfb=auto,ndg=n:dy:&gfb=gl' -Rounds 5 -Second -WaitRv -Tag abc"
    }
    'faults' { $cmd = "& '$K\..\s11a\fb11.ps1' -Chg $New -Part faults -Rounds 1 -Tag fbc" }
    'loss' { $cmd = "& '$K\..\s11a\fb11.ps1' -Chg $New -Part loss -Tag fblc" }
    default { "unknown part $p" }
  }
  if (-not $cmd) { continue }
  pwsh -NoProfile -File $lock -Owner $own -What "s11c checks: $p" -Cmd $cmd 2>&1 | Select-Object -Last 6
  "$(Get-Date -Format HH:mm:ss) checks11c part $p done"
}
exit 0
