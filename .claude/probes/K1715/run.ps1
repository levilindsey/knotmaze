# K1715: build the worktree (once) into $env:TEMP\k1715-prev, serve it on -Port, run shots.mjs, stop the server.
# Call it through scripts/perf_lock.ps1 (every capture here is pixel-exact):
#   pwsh scripts/perf_lock.ps1 -Owner "claude K1715 diag" -What "cold/warm gf stills" -Cmd "& '.claude/probes/K1715/run.ps1' -Out r1 -Rounds 3"
param([string]$Out = "r1", [int]$Rounds = 3, [int]$Port = 5975, [string]$Link = "A_4", [string]$Root = "$env:TEMP\k1715-prev", [switch]$Rebuild, [string]$Env = "", [string]$Dist = "")
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $here "..\..\..")).Path
$sha = (git -C $wt rev-parse --short HEAD).Trim()
# -Dist: serve an existing build (one whose src matches HEAD's) instead of building HEAD.
$dist = if ($Dist) { $Dist } else { Join-Path $Root "worktree-$sha" }
if ($Rebuild -or -not (Test-Path (Join-Path $dist "index.html"))) {
  & pwsh -NoProfile -File (Join-Path $wt "scripts\preview.ps1") -BuildOnly -Root $Root 2>&1 | Select-Object -Last 3
}
if (Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue) { throw "port $Port busy" }
$log = Join-Path $here "out\server_$Port.log"
New-Item -ItemType Directory (Join-Path $here "out") -Force | Out-Null
$srv = Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "npx vite preview --outDir `"$dist`" --port $Port --strictPort --host 127.0.0.1" -WorkingDirectory $wt -PassThru -WindowStyle Hidden -RedirectStandardOutput $log
try {
  $ok = $false
  for ($i = 0; $i -lt 60; $i++) { Start-Sleep 1; try { $r = Invoke-WebRequest "http://127.0.0.1:$Port/" -UseBasicParsing -TimeoutSec 3; if ($r.StatusCode -eq 200) { $ok = $true; break } } catch {} }
  if (-not $ok) { throw "server did not start" }
  $own = Get-NetTCPConnection -State Listen -LocalPort $Port | Select-Object -First 1
  "server pid tree root $($srv.Id), listener pid $($own.OwningProcess), dist $dist"
  $env:LINK = $Link
  foreach ($kv in ($Env -split ' ' | Where-Object { $_ })) { $k, $v = $kv -split '=', 2; Set-Item "Env:$k" $v }
  Push-Location $here
  try { & node shots.mjs "http://127.0.0.1:$Port" (Join-Path $here "out\$Out") $Rounds 2>&1 | Tee-Object (Join-Path $here "out\$Out.log") | Select-Object -Last 40 }
  finally { Pop-Location }
} finally {
  $l = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($l) { Stop-Process -Id $l.OwningProcess -Force -ErrorAction SilentlyContinue }
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
}
