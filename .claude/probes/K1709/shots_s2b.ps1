# K1709 s2b: the golden pictures in one sequence (run it under scripts/perf_lock.ps1): builds and serves
# master and the new build with scripts/preview.ps1 (-Root $env:TEMP\k1709s2b_prev), runs gshots.ps1 with
# the args given, then stops both servers (process trees) whatever happens.
#   pwsh .claude/probes/K1709/shots_s2b.ps1 -BaseRef 58c01b885 -NewRef <sha> -GshotsArgs @{...}
param([string]$BaseRef, [string]$NewRef, [int]$BasePort = 5980, [int]$NewPort = 5981, [hashtable]$GshotsArgs = @{},
  [switch]$Trace, [string]$TraceQuery = '', [string]$TraceOrder = 'bnn')
$wt = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$root = Join-Path $env:TEMP 'k1709s2b_prev'
foreach ($p in @($BasePort, $NewPort)) {
  if (Get-NetTCPConnection -State Listen -LocalPort $p -ErrorAction SilentlyContinue) { throw "port $p busy" }
}
$logs = Join-Path $PSScriptRoot 'out\shots_s2b'; New-Item -ItemType Directory $logs -Force | Out-Null
$procs = @()
function Stop-Tree([int]$id) {
  Get-CimInstance Win32_Process -Filter "ParentProcessId=$id" -ErrorAction SilentlyContinue | ForEach-Object { Stop-Tree $_.ProcessId }
  Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
}
try {
  $t0 = Get-Date
  # One preview at a time: two starting together each sweep the root's leftovers, and on 2026-12-07 one
  # unlinked the other's node_modules junction mid-sweep (preview_5980.log: Delete() on a missing path).
  foreach ($s in @(@{ r = $BaseRef; p = $BasePort }, @{ r = $NewRef; p = $NewPort })) {
    $pr = Start-Process -FilePath "$PSHOME\pwsh.exe" -ArgumentList @('-NoProfile', '-File', (Join-Path $wt 'scripts\preview.ps1'), '-Port', $s.p, '-Ref', $s.r, '-Root', $root) `
      -WorkingDirectory $wt -RedirectStandardOutput (Join-Path $logs "preview_$($s.p).log") -RedirectStandardError (Join-Path $logs "preview_$($s.p).err") -NoNewWindow -PassThru
    $procs += $pr
    $t1 = Get-Date
    while (((Get-Date) - $t1).TotalSeconds -lt 300 -and -not (Get-NetTCPConnection -State Listen -LocalPort $s.p -ErrorAction SilentlyContinue)) {
      if ($pr.HasExited) { throw "preview $($s.p) exited early: see $logs" }
      Start-Sleep -Seconds 2
    }
  }
  $up = @($BasePort, $NewPort | Where-Object { Get-NetTCPConnection -State Listen -LocalPort $_ -ErrorAction SilentlyContinue })
  if ($up.Count -ne 2) { throw "previews not up after 300 s each" }
  Start-Sleep -Seconds 2
  "servers up after $([int]((Get-Date) - $t0).TotalSeconds) s"
  if ($Trace) {
    # -Trace: simtrace.mjs on -TraceQuery, the builds in -TraceOrder (b = base, n = new), 50 s each.
    $k = 0
    foreach ($c in $TraceOrder.ToCharArray()) {
      $k++; $port = if ($c -eq 'b') { $BasePort } else { $NewPort }
      node (Join-Path $PSScriptRoot 'simtrace.mjs') "http://localhost:$port/$TraceQuery" 50 *> (Join-Path $logs "trace_${k}_$c.txt")
      "trace $k $c done"
    }
  } else {
    & (Join-Path $PSScriptRoot 'gshots.ps1') -BasePort $BasePort -GatePort $NewPort @GshotsArgs
  }
} finally {
  foreach ($p in $procs) { Stop-Tree $p.Id }
}
