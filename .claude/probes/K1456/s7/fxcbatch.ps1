# K1456 s3: a batch of offline FXC compiles (fxc.ps1, one process each) in <Par> lanes, each lane pinned to its own
# physical core (both SMT siblings: logical 2k, 2k+1, cores FirstCore..), files dealt round-robin; results appended
# to <Log> as JSON lines with the lane, and the CPU load before the batch.
#   pwsh fxcbatch.ps1 -Log <log> -Flags 0xC000 -Par 9 [-FirstCore 1] <a.hlsl> [b.hlsl ...]
param([Parameter(Mandatory)][string]$Log, [int]$Flags = 0xC000, [int]$Par = 6, [int]$FirstCore = 1, [string]$Cores = '',
  [Parameter(ValueFromRemainingArguments)][string[]]$Files)
# -Cores '1,7,4': lane k on physical core Cores[k] (the 5900X's CCDs: cores 0-5 and 6-11)
$coreOf = if ($Cores) { @($Cores -split ',' | ForEach-Object { [int]$_ }) } else { @(0..($Par - 1) | ForEach-Object { $FirstCore + $_ }) }
$fxc = Join-Path $PSScriptRoot 'fxc.ps1'
$Files = @($Files | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
# K1456 S19: Get-Counter throws "a counter with a negative denominator" now and then; the load is only a note
$load = try { [int](Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 1 -MaxSamples 1 -ErrorAction Stop).CounterSamples.CookedValue } catch { -1 }
"$(Get-Date -Format HH:mm:ss) batch flags $('0x{0:X}' -f $Flags) lanes $Par load-before $load% files $($Files.Count)" | Out-File -Append $Log
$lanes = 0..($Par - 1) | ForEach-Object { $k = $_; ,@(for ($i = $k; $i -lt $Files.Count; $i += $Par) { $Files[$i] }) }
0..($Par - 1) | ForEach-Object -ThrottleLimit $Par -Parallel {
  $lane = $_; $mask = [IntPtr]([int64]3 -shl (2 * ($using:coreOf)[$lane]))
  foreach ($f in ($using:lanes)[$lane]) {
    $out = $f + ".$('{0:X}' -f $using:Flags).json"
    $p = Start-Process pwsh -PassThru -WindowStyle Hidden -ArgumentList "-NoProfile -File `"$using:fxc`" -Hlsl `"$f`" -Flags $using:Flags -Out `"$out`""
    try { $p.ProcessorAffinity = $mask } catch {}
    $p.WaitForExit()
    "$((Get-Content -Raw $out).Trim().TrimEnd('}')),`"lane`":$lane,`"end`":`"$(Get-Date -Format HH:mm:ss)`"}" | Out-File -Append $using:Log
  }
}
"$(Get-Date -Format HH:mm:ss) batch end" | Out-File -Append $Log
