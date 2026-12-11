# K1456 S21 step 1b under the perf lock: the first set's sources of -Ref (one cold A_4 load, DUMPSRC), then par21 on
# them: C, A, B alone and ABC (sep); ABC and BBB with the GPU process pinned to one logical processor per core
# (AFFINITY 0x555555); BBB in one browser; and three browsers at once with one B each (three GPU processes).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S21' -What 'step 1b' -Cmd "& '<this>' -Ref 4596d50d1"
param([string]$Ref = '4596d50d1', [int]$Port = 5982, [string]$Tag = 's1b')
$S = $PSScriptRoot; $O = "$S\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$repo = (Resolve-Path "$S\..\..\..\..").Path
$root = Join-Path $env:TEMP 'k1456s21-b'
$sha = (git -C $repo rev-parse --short $Ref).Trim()
if (-not (Test-Path "$root\$sha\index.html")) { "no build at $root\$sha"; exit 2 }
$src = "$O\src"
if (-not (Test-Path "$src\lookrev_b.frag")) {
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
  $srv = Start-Process node -ArgumentList @("$S\..\s1\serve_multi.mjs", "$Port", $root, "m=$sha") -PassThru -WindowStyle Hidden
  try {
    Start-Sleep 2
    $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
    if ($own -ne $srv.Id) { "port $Port listener $own is not my server: refused"; exit 2 }
    $prof = Join-Path $env:TEMP "k1456s21-prof-dump-$(Get-Date -Format HHmmss)"
    $env:DUMPSRC = $src
    $line = node "$S\cold21.mjs" "http://localhost:$Port/m/?4.FGH1HtvQeDjm6e4BII&snd=none" $prof "$O\dump.json" 60 2>&1
    "dump: $line"
    $env:DUMPSRC = $null
    Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
  } finally { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue }
}
Get-ChildItem $src | ForEach-Object { "  $($_.Name) $($_.Length)" }
node "$S\par21.mjs" $src "$O\alone.jsonl" 'C,A,B,ABC,BBB' *>> "$O\par.log"; "alone exit $LASTEXITCODE"
$env:AFFINITY = '0x555555'
node "$S\par21.mjs" $src "$O\aff.jsonl" 'ABC,BBB' *>> "$O\par.log"; "affinity exit $LASTEXITCODE"
$env:AFFINITY = $null
$ps = 1..3 | ForEach-Object { Start-Process node -ArgumentList @("$S\par21.mjs", $src, "$O\three_$_.jsonl", 'B') -PassThru -WindowStyle Hidden }
$ps | ForEach-Object { $_.WaitForExit() }; "three browsers done"
node "$S\par21.mjs" $src "$O\alone2.jsonl" 'B,A,C' *>> "$O\par.log"; "alone2 exit $LASTEXITCODE"
foreach ($f in @('alone', 'aff', 'three_1', 'three_2', 'three_3', 'alone2')) { "== $f"; node "$S\sumpar21.mjs" "$O\$f.jsonl" }
exit 0
