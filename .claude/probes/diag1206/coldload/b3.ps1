# diag1206 coldload batch 3 (under the perf lock): idx 0 of 2026-12-01 (K1673 s2 A1, 110,843 chars) against today's
# (116,931, two copies), and today's with its constant loop bounds made opaque (mkvar.mjs: l24, lall), plus worker idx 3 (57.4k, a corner-set program) for size scaling, all linked at once in one Chrome (same machine load for
# every copy): with KHR_parallel_shader_compile enabled after the link (as the compile worker does; -Only early adds a run with it enabled before).
# Then a third cold in-app load of link A with screenshots (wait / gf) for the picture question.
#   pwsh scripts/perf_lock.ps1 -Owner "claude diag1206 coldload" -What "idx0 old/new parallel + cold A shots (5900)" -Cmd "& '.claude\probes\diag1206\coldload\b3.ps1'"
param([int]$Port = 5900, [string]$Only = "")
$ErrorActionPreference = "Continue"
Set-Location $PSScriptRoot
$out = "out\b3"
New-Item -ItemType Directory -Force $out | Out-Null
"start $(Get-Date -Format HH:mm:ss)"
foreach ($k in 'SERIAL', 'LATE', 'HLSL', 'CONT', 'PROFILE', 'TRACE', 'APP', 'SHOT') { Remove-Item "Env:$k" -ErrorAction SilentlyContinue }
$vs = "out\b1\gfcold1_src\0.vert"
$fr = "out\old\old.a.frag", "out\old\new.a.frag", "out\old\new.b.frag", "out\old\new.l24.frag", "out\old\new.lall.frag", "out\old\new.lmax.frag", "out\old\g3.frag"
if (-not $Only -or 'late' -match $Only) { "== late $(Get-Date -Format HH:mm:ss)"; $env:LATE = "1"; node ctime2.mjs $vs "$out\late.json" @fr 2>&1 | Select-Object -First 6; Remove-Item Env:LATE }
if ($Only -and 'early' -match $Only) { "== early $(Get-Date -Format HH:mm:ss)"; node ctime2.mjs $vs "$out\early.json" @fr 2>&1 | Select-Object -First 6 }
if (-not $Only -or 'shots' -match $Only) {
  if (-not (Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)) { & ".\srv.ps1" -Port $Port -Dir "$env:TEMP\diag-coldload-prev\master" }
  "== gfcold3 $(Get-Date -Format HH:mm:ss)"
  $env:SHOT = "1"
  node cold.mjs "http://127.0.0.1:$Port" "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none" $out "gfcold3" 240 *> "$out\gfcold3.txt"
  Remove-Item Env:SHOT
  Get-Content "$out\gfcold3.txt" | Select-String -Pattern "^switched|^created|^shot|lost|rror" | Select-Object -First 8 | ForEach-Object { $_.Line.Substring(0, [Math]::Min(250, $_.Line.Length)) }
}
"done $(Get-Date -Format HH:mm:ss)"
exit 0
