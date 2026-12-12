# K1816 s-cold: interleaved cold loads with the per-phase timeline (cold16.mjs) and the machine's load during each
# one (call through scripts/perf_lock.ps1). One serve_multi.mjs port over the builds in -Root; odd rounds in tag order,
# even rounds reversed; each load on a fresh profile $env:TEMP\k1816-cold-<tag>-<round>, removed by that exact name
# after the load. LOAD: CPU seconds each process that outlived the load used during it (Get-Process before and after:
# the load's own Chrome and node have exited by then, so this is everything else on the machine), top 6 and the sum,
# and the sum over the load's wall seconds = background cores busy (of $env:NUMBER_OF_PROCESSORS logical).
#   & .\cold16.ps1 -Out <dir> -Map m=<dir>,w=<dir> [-Port 5961] [-Rounds 4] [-Query <link>]
param([Parameter(Mandatory)][string]$Out, [Parameter(Mandatory)][string[]]$Map, [int]$Port = 5961, [int]$Rounds = 4,
  [string]$Root = (Join-Path $env:TEMP "k1816-prev"), [string]$Query = "4.FGH1HtvQeDjm6e4BII")
$here = Split-Path $PSScriptRoot -Parent
$B = [ordered]@{}
foreach ($kv in @($Map | ForEach-Object { $_ -split "," } | Where-Object { $_ })) { $p = $kv -split "=", 2; $B[$p[0]] = $p[1] }
$Tags = @($B.Keys)
New-Item -ItemType Directory -Force $Out | Out-Null
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$maps = $Tags | ForEach-Object { "$_=$($B[$_])" }
$srv = Start-Process node -ArgumentList (@((Join-Path $here "K1456\s1\serve_multi.mjs"), "$Port", $Root) + $maps) -PassThru -WindowStyle Hidden
function Snap { $h = @{}; foreach ($q in Get-Process) { if ($q.CPU) { $h[$q.Id] = @($q.Name, [double]$q.CPU) } }; $h }
try {
  Start-Sleep 2
  foreach ($t in $Tags) { $h = (Invoke-WebRequest -UseBasicParsing "http://localhost:$Port/$t/" -TimeoutSec 10).Content; if ($h -notmatch "<html") { "build $t not served"; exit 3 } }
  for ($r = 1; $r -le $Rounds; $r++) {
    $order = if ($r % 2) { $Tags } else { $Tags[($Tags.Count - 1)..0] }
    foreach ($t in $order) {
      $prof = Join-Path $env:TEMP "k1816-cold-$t-$r"
      if (Test-Path $prof) { "profile $prof exists: refused"; exit 4 }
      $s0 = Snap; $w0 = Get-Date
      $line = node (Join-Path $PSScriptRoot "cold16.mjs") "http://localhost:$Port/$t/?$Query&am=instant&snd=none" $prof (Join-Path $Out "cold-$t-r$r.json")
      $wall = ((Get-Date) - $w0).TotalSeconds; $s1 = Snap
      $use = foreach ($id in $s1.Keys) { if ($s0.ContainsKey($id)) { $d = $s1[$id][1] - $s0[$id][1]; if ($d -gt 0.05) { [pscustomobject]@{ n = "$($s1[$id][0])#$id"; s = $d } } } }
      $sum = ($use | Measure-Object s -Sum).Sum
      $top = ($use | Sort-Object s -Descending | Select-Object -First 6 | ForEach-Object { "{0} {1:N1}" -f $_.n, $_.s }) -join ", "
      $load = "load over {0:N0} s: others {1:N0} cpu-s = {2:N2} cores busy of $env:NUMBER_OF_PROCESSORS; top: {3}" -f $wall, $sum, ($sum / $wall), $top
      [IO.File]::WriteAllText((Join-Path $Out "load-$t-r$r.txt"), $load)
      "$(Get-Date -Format HH:mm:ss) $t r$r  $line"
      "    $load"
      Start-Sleep 2
      if (Test-Path $prof) { [IO.Directory]::Delete($prof, $true) }
    }
  }
} finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
