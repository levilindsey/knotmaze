# K1654 s1: K1657's perf.ps1 with an explicit run order (default M B B M, then the master-master control M M M M:
# its slots 2+3 against 1+4 read the order's own bias). gwMs per 30 s on A_4 (K1604 s12's gwms12.mjs, SEC 30) on
# copies of warmed capture profiles (one per side). Checks each listener names its preview root. Run under the lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1654 s1" -What "K1654 gwMs" -Cmd "pwsh -NoProfile -File <this> -Tag p1"
param([int]$PortM = 5851, [int]$PortB = 5852, [string]$RootM = 'knotmaze-K1654-m', [string]$RootB = 'knotmaze-K1654-s1',
      [string]$ProfM = 'out\profM', [string]$ProfB = 'out\profB', [string]$Order = 'M,B,B,M,M,M,M,M', [string]$Tag = 'p1')
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $out = Join-Path $here 'out'
$gw = (Resolve-Path (Join-Path $here '..\K1604\s12\gwms12.mjs')).Path
$srv = @{ M = @($PortM, $RootM, $ProfM); B = @($PortB, $RootB, $ProfB) }
foreach ($k in $srv.Keys) {
  $c = Get-NetTCPConnection -LocalPort $srv[$k][0] -State Listen | Select-Object -First 1
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)").CommandLine
  if ($cmd -notlike "*$($srv[$k][1])*") { throw "listener on $($srv[$k][0]) is not $k's preview: $cmd" }
  $src = Join-Path $here $srv[$k][2]; $dst = Join-Path $out "perf_prof${k}_$Tag"
  if (-not (Test-Path $dst)) { Copy-Item $src $dst -Recurse }
}
$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
$env:SEC = '8'
foreach ($k in 'M', 'B') { "== warm $k $(Get-Date -Format HH:mm:ss)"; & node $gw (Join-Path $out "perf_prof${k}_$Tag") (Join-Path $out "gw_${Tag}_warm_$k.json") "http://localhost:$($srv[$k][0])/?$q" 2>&1 | Out-Null }
$env:SEC = '30'; $i = 0
foreach ($k in ($Order -split ',')) {
  $i++; "== gw $i $k $(Get-Date -Format HH:mm:ss)"
  $o = Join-Path $out "gw_${Tag}_${i}_$k.json"
  & node $gw (Join-Path $out "perf_prof${k}_$Tag") $o "http://localhost:$($srv[$k][0])/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(300, "$_".Length)) }
  if (Test-Path $o) { $j = Get-Content $o -Raw | ConvertFrom-Json; "   $i $k gwMs p50 $($j.gwMs.p50) n(30 s) $($j.gwMs.n) tables p50 $($j.tablesMs.p50) lost $($j.contextLost)" }
}
"PERF DONE $(Get-Date -Format HH:mm:ss)"
exit 0
