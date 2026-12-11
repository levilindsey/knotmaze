# K1456 S21 step 3 check under the perf lock: is the real cold load's first set slower than the same three sources
# linked bare (par21 ABC)? Interleaved: real A_4, bare ABC, real A_4 &phy=0, bare ABC, real A_4 (fresh profile each,
# cpu21 on every run). Sources from step1b's dump (out\s1b\src, the same build's first set).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S21' -What 'step 3x' -Cmd "& '<this>' -Ref 4596d50d1"
param([string]$Ref = '4596d50d1', [int]$Port = 5983, [string]$Tag = 's3x')
$S = $PSScriptRoot; $O = "$S\out\$Tag"; New-Item -ItemType Directory "$O\real", "$O\phy0" -Force | Out-Null
$repo = (Resolve-Path "$S\..\..\..\..").Path
$root = Join-Path $env:TEMP 'k1456s21-b'
$sha = (git -C $repo rev-parse --short $Ref).Trim()
$src = "$S\out\s1b\src"
if (-not (Test-Path "$root\$sha\index.html")) { "no build at $root\$sha"; exit 2 }
if (-not (Test-Path "$src\lookrev_b.frag")) { "no sources at $src"; exit 2 }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$S\..\s1\serve_multi.mjs", "$Port", $root, "m=$sha") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  $real = 0; $bare = 0
  foreach ($step in @('real', 'bare', 'phy0', 'bare', 'real')) {
    $t = Get-Date -Format HHmmss
    if ($step -eq 'bare') {
      $bare++
      node "$S\par21.mjs" $src "$O\bare_$bare.jsonl" 'ABC' *>> "$O\par.log"
      "bare $bare exit $LASTEXITCODE"
      continue
    }
    $q = '?4.FGH1HtvQeDjm6e4BII&snd=none'
    if ($step -eq 'phy0') { $q += '&phy=0'; $dir = "$O\phy0"; $n = 1 } else { $real++; $dir = "$O\real"; $n = $real }
    $prof = Join-Path $env:TEMP "k1456s21-prof-s3x-$step-$t"
    $env:CPU = "$dir\a4_${sha}_r$n.cpu.csv"
    $line = node "$S\cold21.mjs" "http://localhost:$Port/m/$q" $prof "$dir\a4_${sha}_r$n.json" 80 2>&1
    "$step $n : $line"
    $env:CPU = $null
    Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
  }
} finally { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue }
"== real"; node "$S\tab21.mjs" "$O\real"
"== phy0"; node "$S\tab21.mjs" "$O\phy0"
foreach ($f in @('bare_1', 'bare_2')) { "== $f"; node "$S\sumpar21.mjs" "$O\$f.jsonl" }
exit 0
