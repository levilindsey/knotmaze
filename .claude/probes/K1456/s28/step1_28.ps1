# K1456 S28 step 1: where the in-load 1.4x goes. Under the perf lock, interleaved rounds of
#  (a) bare runs: S21's par21.mjs on -Src's programs (lookrev_{a,b,c}.frag as the app links them: C and A with
#      the uniform block, B the texture route), each config started together, with S21's cpu21 (GPU-process
#      threads) and clk21 (each logical processor's busy share + clock) samplers;
#  (b) real cold loads of -Links (S27's cold27.mjs, fresh profile, CPU env = cpu21 per-thread csv) with clk21.
# -Runs 'A;B;C;BB;BBB;ABC;ABC:0x5005' (config[:GPU-process affinity mask]); a config "real:a4" is a cold load.
# The run order reverses every other round. Outputs in out\<Tag>\ (run_<i>.jsonl, clk_<i>.csv, real_<i>.json).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S28' -What 'step 1' -Cmd "& '<this>' -Sha be2c4e032 -Rounds 2"
param([string]$Tag = 's1', [string]$Runs = 'A;B;C;BB;BBB;ABC;real:a4', [int]$Rounds = 2, [string]$Sha = 'be2c4e032',
  [int]$Port = 5986, [string]$Src = '', [int]$QuietPct = 10)
$S = $PSScriptRoot; $O = "$S\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$K21 = "$S\..\s21"; $K27 = "$S\..\s27"
if (-not $Src) { $Src = "$S\out\app" }
if (-not (Test-Path "$Src\lookrev_b.frag")) { "no sources at $Src"; exit 2 }
$root = Join-Path $env:TEMP 'k1456s27-b'
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none'; l = '?3.FCBQ1H6L4-6NPbeg8HHN09w&snd=none' }
function Wait-Quiet {
  $t0 = Get-Date
  while ($true) {
    try { $v = (Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 3 -MaxSamples 1 -ErrorAction Stop).CounterSamples[0].CookedValue } catch { $v = 100 }
    $el = [int]((Get-Date) - $t0).TotalSeconds
    if ($v -le $QuietPct) { return "quiet $([int]$v)% +${el}s" }
    if ($el -ge 180) { return "NOTQUIET $([int]$v)% +${el}s" }
  }
}
$list = @($Runs -split ';' | Where-Object { $_ })
$needSrv = @($list | Where-Object { $_ -like 'real:*' }).Count -gt 0
$srv = $null
if ($needSrv) {
  if (-not (Test-Path "$root\$Sha\index.html")) { "no build at $root\$Sha"; exit 2 }
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port $Port busy: refused"; exit 2 }
  $srv = Start-Process node -ArgumentList @("$S\..\s1\serve_multi.mjs", "$Port", $root, "$Sha=$Sha") -PassThru -WindowStyle Hidden
  Start-Sleep 2
}
$i = 0
try {
  for ($r = 1; $r -le $Rounds; $r++) {
    $order = if ($r % 2) { $list } else { $list[($list.Count - 1)..0] }
    foreach ($spec in $order) {
      $i++; $a = $spec -split ':'; $conf = $a[0]; $arg = if ($a.Count -gt 1) { $a[1] } else { $null }
      $qg = Wait-Quiet
      $stop = "$O\stop_$i"; Remove-Item -LiteralPath $stop -ErrorAction SilentlyContinue
      $clk = Start-Process pwsh -ArgumentList @('-NoProfile', '-File', "$K21\clk21.ps1", '-Out', "$O\clk_$i.csv", '-Stop', $stop) -PassThru -WindowStyle Hidden
      Start-Sleep 2
      $t0 = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
      if ($conf -eq 'real') {
        $prof = Join-Path $env:TEMP "k1456s28-prof-$Tag-$i"
        $env:CPU = "$O\cpu_$i.csv"; $env:WAITALL = '2'; $env:DUMPSRC = $(if ($i -le 2) { "$O\dump_$i" } else { $null })
        $env:AFFINITY = $(if ($a.Count -gt 2 -and $a[2]) { $a[2] } else { $null })
        # real:<link>[:mask[:preMs[:trace]]] - cold28.mjs is cold27.mjs plus env PRE (a wait between launch and navigation)
        $env:PRE = $(if ($a.Count -gt 3 -and $a[3]) { $a[3] } else { $null })
        $env:TRACE = $(if ($a.Count -gt 4 -and $a[4]) { "$O\trace_$i.json" } else { $null })
        $line = node "$S\cold28.mjs" "http://localhost:$Port/$Sha/$($LQ[$arg])" $prof "$O\real_$i.json" 100 2>&1
        $env:CPU = $null; $env:WAITALL = $null; $env:DUMPSRC = $null; $env:AFFINITY = $null; $env:PRE = $null; $env:TRACE = $null
        if ($prof -like '*k1456s28-prof-*') { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
        $t1 = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
        "$i r$r real $arg aff $(if ($a.Count -gt 2) { $a[2] }) pre $(if ($a.Count -gt 3) { $a[3] }) tr $(if ($a.Count -gt 4) { $a[4] }) : $line | $qg | $t0 $t1" | Tee-Object -FilePath "$O\runs.txt" -Append
      } else {
        $env:AFFINITY = $arg
        node "$K21\par21.mjs" $Src "$O\run_$i.jsonl" $conf *>> "$O\par.log"
        $env:AFFINITY = $null
        $t1 = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
        $sum = node "$K21\sumpar21.mjs" "$O\run_$i.jsonl" | Select-Object -First 1
        "$i r$r bare $conf aff $arg : $sum | $qg | $t0 $t1" | Tee-Object -FilePath "$O\runs.txt" -Append
      }
      New-Item -ItemType File $stop -Force | Out-Null; $clk.WaitForExit(5000) | Out-Null
    }
  }
} finally { if ($srv) { Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue } }
exit 0
