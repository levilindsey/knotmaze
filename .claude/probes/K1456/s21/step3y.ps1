# K1456 S21 step 3y under the perf lock: the real cold A_4 load with the GPU process free (as users run it) against
# the GPU process held to two cores on each CCD (AFFINITY 0x5005: logical 0, 2, 12, 14), interleaved, fresh profile
# each, cpu21 on. Shows how much of the first set's time is the three FXC runs sharing one CCD's L3 (step 1c).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S21' -What 'step 3y' -Cmd "& '<this>' -Ref 4596d50d1"
param([string]$Ref = '4596d50d1', [int]$Port = 5983, [string]$Tag = 's3y', [string]$Mask = '0x5005', [int]$Rounds = 2)
$S = $PSScriptRoot; $O = "$S\out\$Tag"; New-Item -ItemType Directory "$O\free", "$O\held" -Force | Out-Null
$repo = (Resolve-Path "$S\..\..\..\..").Path
$root = Join-Path $env:TEMP 'k1456s21-b'
$sha = (git -C $repo rev-parse --short $Ref).Trim()
if (-not (Test-Path "$root\$sha\index.html")) { "no build at $root\$sha"; exit 2 }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$S\..\s1\serve_multi.mjs", "$Port", $root, "m=$sha") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  for ($n = 1; $n -le $Rounds; $n++) {
    foreach ($kind in $(if ($n % 2) { @('free', 'held') } else { @('held', 'free') })) {
      $prof = Join-Path $env:TEMP "k1456s21-prof-s3y-$kind-$(Get-Date -Format HHmmss)"
      $env:CPU = "$O\$kind\a4_${sha}_r$n.cpu.csv"
      $env:AFFINITY = if ($kind -eq 'held') { $Mask } else { $null }
      $line = node "$S\cold21.mjs" "http://localhost:$Port/m/?4.FGH1HtvQeDjm6e4BII&snd=none" $prof "$O\$kind\a4_${sha}_r$n.json" 80 2>&1
      "$kind $n : $line"
      $env:CPU = $null; $env:AFFINITY = $null
      Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
    }
  }
} finally { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue }
"== free"; node "$S\tab21.mjs" "$O\free"
"== held $Mask"; node "$S\tab21.mjs" "$O\held"
exit 0
