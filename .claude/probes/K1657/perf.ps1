# K1657 s1: K1656's perf.ps1 (defaults for K1657's previews).
# K1635 s2: gwMs and builds per 30 s on A_4, master (-PortM) against the branch (-PortB), alternated M B M B, with
# K1604 s12's gwms12.mjs (SEC 30) on warmed profiles (copies, so a capture profile stays as it was). The link is
# K1604 s12/s13's A_4 perf link. Checks each listener's command line names its preview root first. Run under the lock:
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1635 s2" -What "K1635 s2 gwMs A_4" -Cmd "& '<this>' -PortM 5780 -PortB 5781 -RootM knotmaze-K1635-s2m -RootB knotmaze-K1635-s2b -ProfM out\profM1 -ProfB out\profS3"
param([int]$PortM = 5780, [int]$PortB = 5781, [string]$RootM = 'knotmaze-K1657-m', [string]$RootB = 'knotmaze-K1657-s1',
      [string]$ProfM = 'out\pd1s_1', [string]$ProfB = 'out\ps1_1', [int]$Rounds = 2, [string]$Tag = 's1')
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $out = Join-Path $here 'out'
$gw = (Resolve-Path (Join-Path $here '..\K1604\s12\gwms12.mjs')).Path
$srv = @{ M = @($PortM, $RootM, $ProfM); B = @($PortB, $RootB, $ProfB) }
foreach ($k in $srv.Keys) {
  $c = Get-NetTCPConnection -LocalPort $srv[$k][0] -State Listen | Select-Object -First 1
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)").CommandLine
  if ($cmd -notlike "*$($srv[$k][1])*") { throw "listener on $($srv[$k][0]) is not $k's preview: $cmd" }
  # K1657 s2: one copy per tag (a copy made for another build has that build's shaders cached, not this one's)
  $src = Join-Path $here $srv[$k][2]; $dst = Join-Path $out "perf_prof${k}_$Tag"
  if (-not (Test-Path $dst)) { Copy-Item $src $dst -Recurse }
}
$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&tlk=border&bgs=0&fw=0&snd=none'
# K1657 s2: one unrecorded warm-up load per side first, so neither side's first recorded run compiles
$env:SEC = '8'
foreach ($k in 'M', 'B') { "== warm $k $(Get-Date -Format HH:mm:ss)"; & node $gw (Join-Path $out "perf_prof${k}_$Tag") (Join-Path $out "gw_${Tag}_warm_$k.json") "http://localhost:$($srv[$k][0])/?$q" 2>&1 | Out-Null }
$env:SEC = '30'; $i = 0
for ($r = 0; $r -lt $Rounds; $r++) {
  foreach ($k in 'M', 'B') {
    $i++; "== gw $i $k $(Get-Date -Format HH:mm:ss)"
    $o = Join-Path $out "gw_${Tag}_${i}_$k.json"
    & node $gw (Join-Path $out "perf_prof${k}_$Tag") $o "http://localhost:$($srv[$k][0])/?$q" 2>&1 | ForEach-Object { "$_".Substring(0, [Math]::Min(300, "$_".Length)) }
    if (Test-Path $o) { $j = Get-Content $o -Raw | ConvertFrom-Json; "   $k gwMs p50 $($j.gwMs.p50) n(30 s) $($j.gwMs.n) tables p50 $($j.tablesMs.p50) lost $($j.contextLost)" }
  }
}
"PERF DONE $(Get-Date -Format HH:mm:ss)"
exit 0
