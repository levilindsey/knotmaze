# diag1206 coldload batch 1 (run under the perf lock): link A cold under rp=gf (CONT: every program's link), the same
# profile warm, link A cold under today's renderer, and a second cold rp=gf load with a gpu.angle trace.
#   pwsh scripts/perf_lock.ps1 -Owner "claude diag1206 coldload" -What "cold loads A (5900)" -Cmd "& '.claude\probes\diag1206\coldload\run1.ps1'"
param([int]$Port = 5900, [string]$Dir = "$env:TEMP\diag-coldload-prev\master", [string]$Only = "")
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
$out = Join-Path $here "out\b1"
New-Item -ItemType Directory -Force $out | Out-Null
"start $(Get-Date -Format HH:mm:ss)"
if (-not (Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)) { & (Join-Path $here "srv.ps1") -Port $Port -Dir $Dir }
$A = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none"
$An = "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&snd=none"
$base = "http://127.0.0.1:$Port"
$prof = Join-Path $env:TEMP "diag-coldload-keep-A"
$cases = @(
  @{ n = "s0"; q = "3&am=instant&snd=none"; s = 12; env = @{} },
  @{ n = "gfcold1"; q = $A; s = 330; env = @{ CONT = "1"; PROFILE = $prof } },
  @{ n = "gfwarm1"; q = $A; s = 60; env = @{ PROFILE = $prof } },
  @{ n = "oldcold1"; q = $An; s = 45; env = @{} },
  @{ n = "gfcold2"; q = $A; s = 160; env = @{ TRACE = "1" } }
)
foreach ($c in $cases) {
  if ($Only -and $c.n -notmatch $Only) { continue }
  foreach ($k in 'CONT', 'PROFILE', 'TRACE', 'KEEP') { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
  foreach ($k in $c.env.Keys) { Set-Item "Env:$k" $c.env[$k] }
  "== $($c.n) $(Get-Date -Format HH:mm:ss)"
  node (Join-Path $here "cold.mjs") $base $c.q $out $c.n $c.s *> (Join-Path $out "$($c.n).txt")
  Get-Content (Join-Path $out "$($c.n).txt") | Select-String -Pattern "^switched|^created|GPU process|^final|error|lost|Error" | Select-Object -First 8 | ForEach-Object { $_.Line.Substring(0, [Math]::Min(300, $_.Line.Length)) }
}
foreach ($k in 'CONT', 'PROFILE', 'TRACE', 'KEEP') { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
"done $(Get-Date -Format HH:mm:ss)"
exit 0
