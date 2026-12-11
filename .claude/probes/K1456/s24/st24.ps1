# K1456 S24 under the perf lock: interleaved cold loads (fresh profile each) of each link in each variant, -Rounds
# rounds, the variant order reversed every other round (S22's step22 with S24's variants and an optional trace).
# Builds -Base and -Mine (once) into $env:TEMP\k1456s24-b. One line per load into out\<Tag>\loads.txt (cold24's line).
# -Trace 1: a Chrome trace + cpu21 samples per load, then tl21 / trace21 summaries (<id>.tl.txt, <id>.trace.txt).
# Variants (-Kinds): m = -Base; o = -Mine; w = -Mine + gfx=quick (quick beside the first set, the default "with");
# n = w with qwarm 1e9 (the quick program compiles, never draws); bw = -Base + gfx=quick; bn = -Base n
# (keys are case-insensitive: never two that differ only by case);
# extra variants: -Extra '<k>=<base|mine>|<query>|<opts json>;...'.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S24' -What 'cold' -Cmd "& '<this>' -Base 51ebba995 -Mine <sha> -Kinds m,o"
param([string]$Base, [string]$Mine, [string]$Kinds = 'm,o', [int]$Port = 5945, [string]$Links = 'a4', [string]$Tag = 'cold',
  [int]$Rounds = 1, [int]$Start = 1, [int]$Trace = 0, [string]$Wait = '2', [int]$Cap = 100, [string]$Extra = '', [int]$BuildOnly = 0,
  [int]$QuietPct = 10, [double]$QuietMax = 6, [string]$Src = '', [string]$Dump = '', [int]$Warm = 0)
# -Warm 1: after each cold load, a second (warm) load on the same profile, logged as "<id> warm :".
# kind `bare`: par21 ABC on -Src (no page); -Dump <dir>: each load also writes its first set's sources there.
# Quiet gate (other agents' cold captures and censuses run without the perf lock): before each load, wait until the
# machine's total CPU over 3 s is <= -QuietPct % (up to -QuietMax min), and log the mean total CPU during the load
# (`cpu` = whole machine, %, 2 s samples; a quiet machine's cold load reads about 13-17: the page's three FXC runs).
function Wait-Quiet {
  $t0 = Get-Date
  while ($true) {
    $v = (Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 3 -MaxSamples 1).CounterSamples[0].CookedValue
    $el = [int]((Get-Date) - $t0).TotalSeconds
    if ($v -le $QuietPct) { return "quiet $([int]$v)% +${el}s" }
    if ($el -ge $QuietMax * 60) { return "NOTQUIET $([int]$v)% +${el}s" }
  }
}
$S = $PSScriptRoot; $O = "$S\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$repo = (Resolve-Path "$S\..\..\..\..").Path
$root = Join-Path $env:TEMP 'k1456s24-b'
$bs = (git -C $repo rev-parse --short $Base).Trim(); $ms = (git -C $repo rev-parse --short $Mine).Trim()
foreach ($sha in @($bs, $ms)) {
  if (-not (Test-Path "$root\$sha\index.html")) { & "$repo\scripts\preview.ps1" -Ref $sha -Root $root -BuildOnly *> "$O\build_$sha.log"; "build $sha exit $LASTEXITCODE" }
  if (-not (Test-Path "$root\$sha\index.html")) { "no build at $root\$sha"; exit 2 }
}
if ($BuildOnly) { exit 0 }
$V = @{
  m = @{ sha = $bs; q = ''; opts = '' }
  o = @{ sha = $ms; q = ''; opts = '' }
  w = @{ sha = $ms; q = '&gfx=quick'; opts = '' }
  n = @{ sha = $ms; q = '&gfx=quick'; opts = '{"qwarm":1000000000}' }
  bw = @{ sha = $bs; q = '&gfx=quick'; opts = '' }
  bn = @{ sha = $bs; q = '&gfx=quick'; opts = '{"qwarm":1000000000}' }
}
foreach ($e in ($Extra -split ';' | Where-Object { $_ })) {
  $k, $rest = $e -split '=', 2; $p = $rest -split '\|', 3
  $V[$k] = @{ sha = $(if ($p[0] -eq 'base') { $bs } else { $ms }); q = $p[1]; opts = $p[2] }
}
$kl = @($Kinds -split '[, ]' | Where-Object { $_ })
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$S\..\s1\serve_multi.mjs", "$Port", $root, "$bs=$bs", "$ms=$ms") -PassThru -WindowStyle Hidden
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none' }
try {
  Start-Sleep 2
  $own = (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if ($own -ne $srv.Id) { "port $Port listener $own is not my server $($srv.Id): refused"; exit 2 }
  for ($r = $Start; $r -lt $Start + $Rounds; $r++) {
    $order = if ($r % 2) { $kl } else { $kl[($kl.Count - 1)..0] }
    foreach ($l in ($Links -split '[, ]' | Where-Object { $_ })) {
      foreach ($k in $order) {
        $vr = $V[$k]; $id = "${l}_${k}_r$r"
        $prof = Join-Path $env:TEMP "k1456s24-prof-$id"
        $env:WAITALL = $Wait; $env:OPTS = $vr.opts
        if ($Trace) { $env:TRACE = "$O\$id.trace.json"; $env:CPU = "$O\$id.cpu.csv" }
        $qg = Wait-Quiet
        if ($k -eq 'bare') {
          # par21 ABC on -Src (the first set's sources, dumped by a load with -Dump): the bare page's link times, ms from issue
          $line = node "$S\..\s21\par21.mjs" $Src "$O\$id.jsonl" 'ABC' 2>&1 | Select-Object -Last 1
          "$id bare : $line | $qg" | Tee-Object -FilePath "$O\loads.txt" -Append
          continue
        }
        if ($Dump) { $env:DUMPSRC = $Dump }
        $smp = Start-Job { Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 90 | % { [double]$_.CounterSamples[0].CookedValue } }
        $line = node "$S\cold24.mjs" "http://localhost:$Port/$($vr.sha)/$($LQ[$l])$($vr.q)" $prof "$O\$id.json" $Cap 2>&1
        Stop-Job $smp; $cs = @(Receive-Job $smp -ErrorAction SilentlyContinue | Where-Object { $_ -is [double] }); Remove-Job $smp -Force
        $cm = if ($cs.Count) { [int](($cs | Measure-Object -Average).Average) } else { -1 }
        "$id cold : $line | $qg cpu $cm" | Tee-Object -FilePath "$O\loads.txt" -Append
        if ($Warm) {
          $env:TRACE = $null; $env:CPU = $null; $env:DUMPSRC = $null
          $line = node "$S\cold24.mjs" "http://localhost:$Port/$($vr.sha)/$($LQ[$l])$($vr.q)" $prof "$O\${id}_warm.json" 60 2>&1
          "$id warm : $line" | Tee-Object -FilePath "$O\loads.txt" -Append
        }
        $env:WAITALL = $null; $env:OPTS = $null; $env:TRACE = $null; $env:CPU = $null; $env:DUMPSRC = $null
        Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
        if ($Trace) {
          node "$S\..\s21\tl21.mjs" "$O\$id.json" *> "$O\$id.tl.txt"
          node --max-old-space-size=8192 "$S\..\s21\trace21.mjs" "$O\$id.json" "$O\$id.trace.json" "$O\$id.cpu.csv" *> "$O\$id.trace.txt"
        }
      }
    }
  }
} finally { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue }
exit 0
