# K1456 S21 step 2 under the perf lock: build -Ref (once) into $env:TEMP\k1456s21-b, serve it on -Port, then cold
# loads (fresh profile each) of each -Links with a Chrome trace and the cpu21 sampler, then tl21 + trace21 summaries.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S21' -What 'step 2' -Cmd "& '<this>' -Ref 49b6274c4"
param([string]$Ref = '49b6274c4', [int]$Port = 5980, [string]$Links = 'a4,dy', [string]$Tag = 's2', [int]$Trace = 1, [int]$WaitAll = 1)
$S = $PSScriptRoot; $O = "$S\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$repo = (Resolve-Path "$S\..\..\..\..").Path
$root = Join-Path $env:TEMP 'k1456s21-b'
$sha = (git -C $repo rev-parse --short $Ref).Trim()
if (-not (Test-Path "$root\$sha\index.html")) {
  & "$repo\scripts\preview.ps1" -Ref $sha -Root $root -BuildOnly *> "$O\build_$sha.log"
  "build $sha exit $LASTEXITCODE"
}
if (-not (Test-Path "$root\$sha\index.html")) { "no build at $root\$sha"; exit 2 }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$S\..\s1\serve_multi.mjs", "$Port", $root, "m=$sha") -PassThru -WindowStyle Hidden
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none' }
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  $html = (Invoke-WebRequest "http://localhost:$Port/m/" -UseBasicParsing).Content
  "served m=$sha ($($html.Length) bytes html)"
  foreach ($l in ($Links -split ',')) {
    $id = "${l}_${sha}_$(Get-Date -Format HHmmss)"
    $prof = Join-Path $env:TEMP "k1456s21-prof-$id"
    $env:CPU = "$O\$id.cpu.csv"
    $env:TRACE = if ($Trace) { "$O\$id.trace.json" } else { $null }
    $env:WAITALL = "$WaitAll"
    $line = node "$S\cold21.mjs" "http://localhost:$Port/m/$($LQ[$l])" $prof "$O\$id.json" 150 2>&1
    "$id : $line"
    $env:TRACE = $null; $env:CPU = $null; $env:WAITALL = $null
    Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
    node "$S\tl21.mjs" "$O\$id.json" *> "$O\$id.tl.txt"
    if ($Trace) { node --max-old-space-size=8192 "$S\trace21.mjs" "$O\$id.json" "$O\$id.trace.json" "$O\$id.cpu.csv" *> "$O\$id.trace.txt" }
  }
} finally { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue }
exit 0
