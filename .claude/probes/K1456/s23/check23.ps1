# K1456 S23: S22's check22.ps1 (its own root, profiles and out\checks; drag22/cold22 from s22; the quick tier is on by default since S23, so the links carry no gfx=quick). S22's header: checks under the perf lock, cold loads (a fresh profile each, deleted after), one at a time:
#   drag: drag22.mjs on A_4 + gfx=quick (a drag started on the quick tier, held through the swap);
#   nokhr: cold22.mjs on A_4 + gfx=quick,nokhr (no quick tier there by design: it must still draw);
#   gl: drag22.mjs's load with --use-angle=gl on A_4 + gfx=quick (XARGS; it must draw, swap or no swap).
#   & .\check22.ps1 -Mine <sha> [-Port 5982] [-Cases drag,nokhr,gl]
param([Parameter(Mandatory)][string]$Mine, [int]$Port = 5941, [string]$Cases = 'drag,nokhr,full,gl')
$S = $PSScriptRoot; $S22 = "$S\..\s22"; $O = "$S\out\checks"; New-Item -ItemType Directory $O -Force | Out-Null
$repo = (Resolve-Path "$S\..\..\..\..").Path
$root = Join-Path $env:TEMP 'k1456s23-b'
$ms = (git -C $repo rev-parse --short $Mine).Trim()
if (-not (Test-Path "$root\$ms\index.html")) { & "$repo\scripts\preview.ps1" -Ref $ms -Root $root -BuildOnly *> "$O\build_$ms.log" }
if (-not (Test-Path "$root\$ms\index.html")) { "no build at $root\$ms"; exit 2 }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$S\..\s1\serve_multi.mjs", "$Port", $root, "$ms=$ms") -PassThru -WindowStyle Hidden
$a4 = "http://localhost:$Port/$ms/?4.FGH1HtvQeDjm6e4BII&snd=none"
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  foreach ($c in ($Cases -split '[, ]' | Where-Object { $_ })) {
    $prof = Join-Path $env:TEMP "k1456s23-prof-chk-$c"
    switch ($c) {
      'drag' { $env:XARGS = $null; $line = node "$S22\drag22.mjs" "$a4" $prof $O drag 2>&1 }
      'gl' { $env:XARGS = '--use-angle=gl'; $line = node "$S22\drag22.mjs" "$a4" $prof $O gl 2>&1; $env:XARGS = $null }
      'full' { $env:WAITALL = $null; $line = node "$S22\cold22.mjs" "$a4&gfx=full" $prof "$O\full.json" 100 2>&1 }
      'nokhr' { $env:WAITALL = $null; $line = node "$S22\cold22.mjs" "$a4&gfx=nokhr" $prof "$O\nokhr.json" 100 2>&1 }
    }
    $msg = "$c : $(($line | Select-Object -Last 1))"; $msg; Add-Content -Path "$O\checks.txt" -Value $msg
    Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
  }
} finally { Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue }
exit 0
