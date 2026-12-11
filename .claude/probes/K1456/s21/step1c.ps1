# K1456 S21 step 1c under the perf lock: where the 3-way FXC slowdown is. par21 on step1b's dumped first set (B alone,
# BBB, BBB with the GPU process held to CCD0's 12 logical processors, BBB held to CCD1's) while clk21.ps1 records each
# logical processor's busy share and clock (% Processor Performance); then per run the busy CPUs and their clocks.
# -RunSpec 'BB:0x5;BB:0x1001' gives other runs (config:affinity mask; logical 0-11 are CCD0, 2k/2k+1 SMT siblings).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S21' -What 'step 1c' -Cmd "& '<this>'"
param([string]$Tag = 's1c', [string]$RunSpec = '')
$S = $PSScriptRoot; $O = "$S\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$src = "$S\out\s1b\src"
if (-not (Test-Path "$src\lookrev_b.frag")) { "no sources at $src"; exit 2 }
$runs = if ($RunSpec) { $RunSpec -split ';' | ForEach-Object { $a = $_ -split ':'; ,@($a[0], $(if ($a.Count -gt 1) { $a[1] } else { $null })) } } else { @(@('B', $null), @('BBB', $null), @('BBB', '0x000FFF'), @('BBB', '0xFFF000'), @('B', $null)) }
$i = 0
foreach ($r in $runs) {
  $i++; $stop = "$O\stop_$i"; Remove-Item -LiteralPath $stop -ErrorAction SilentlyContinue
  $clk = Start-Process pwsh -ArgumentList @('-NoProfile', '-File', "$S\clk21.ps1", '-Out', "$O\clk_$i.csv", '-Stop', $stop) -PassThru -WindowStyle Hidden
  Start-Sleep 2
  $env:AFFINITY = $r[1]
  $t0 = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  node "$S\par21.mjs" $src "$O\run_$i.jsonl" $r[0] *>> "$O\par.log"
  $t1 = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  $env:AFFINITY = $null
  New-Item -ItemType File $stop -Force | Out-Null; $clk.WaitForExit(5000) | Out-Null
  "run $i $($r[0]) aff $($r[1]) exit $LASTEXITCODE $t0 $t1"
  node "$S\sumpar21.mjs" "$O\run_$i.jsonl" | Select-Object -First 3
  # busy CPUs (time > 80%) per sample in the run, and their clocks; the median over the run
  $rows = Get-Content "$O\clk_$i.csv" | ForEach-Object { $a = $_ -split ','; [pscustomobject]@{ t = [long]$a[0]; cpu = [int]$a[1]; tm = [double]$a[2]; pf = [double]$a[3] } } | Where-Object { $_.t -gt $t0 + 3000 -and $_.t -lt $t1 - 6000 }
  $busy = $rows | Where-Object { $_.tm -gt 80 }
  $byCpu = $busy | Group-Object cpu | Sort-Object Count -Descending | Select-Object -First 8 | ForEach-Object { "cpu$($_.Name)x$($_.Count)@$([math]::Round(($_.Group.pf | Measure-Object -Average).Average))%" }
  $idle = $rows | Where-Object { $_.tm -lt 20 }
  "  busy: $($byCpu -join ' ') | samples $(@($rows | Group-Object t).Count) | other cpus' mean clock $([math]::Round(($idle.pf | Measure-Object -Average).Average))% | all cpus busy-share sum $([math]::Round(($rows.tm | Measure-Object -Sum).Sum / [math]::Max(1, @($rows | Group-Object t).Count) / 100, 2)) cores"
}
exit 0
