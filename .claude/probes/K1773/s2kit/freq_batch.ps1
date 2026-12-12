# K1773 s2: the clock under load: bench worker alone and with 11 spinners, then the app (m: gf on, p: gf paused),
# with freqsample.ps1 logging the clock throughout (out\freq.txt; phase marks in out\freq_marks.txt). perf lock.
$o = Join-Path $PSScriptRoot 'out'; $fq = Join-Path $o 'freq.txt'; $mk = Join-Path $o 'freq_marks.txt'
foreach ($f in $fq, $mk) { if (Test-Path $f) { [IO.File]::Delete($f) } }
$sp = Start-Process pwsh -ArgumentList @('-NoProfile', '-File', (Join-Path $PSScriptRoot 'freqsample.ps1'), $fq, '330') -WindowStyle Hidden -PassThru
Start-Sleep -Seconds 5
$wasm = Join-Path $env:TEMP 'k1773s2-wasm'
foreach ($n in 0, 11) {
  Add-Content $mk "$(Get-Date -Format HH:mm:ss) start bench spin=$n"
  node (Join-Path $PSScriptRoot 'wb.mjs') $wasm 5731 A 1 (Join-Path $o "wbfreq_spin$n.txt") v=M "spin=$n" | Select-String 'SUMMARY'
  Add-Content $mk "$(Get-Date -Format HH:mm:ss) end bench spin=$n"
}
Add-Content $mk "$(Get-Date -Format HH:mm:ss) start app m,p"
& (Join-Path $PSScriptRoot 't2.ps1') -Out (Join-Path $o 'appfreq') -Map 'm=0d0366f34,p=0d0366f34' -TagDrag 'p=pause' -Port 5951 -Rounds 1 | ForEach-Object { Add-Content $mk "$(Get-Date -Format HH:mm:ss) $_"; $_ } | Select-String 'DONE'
Add-Content $mk "$(Get-Date -Format HH:mm:ss) end app"
Stop-Process -Id $sp.Id -ErrorAction SilentlyContinue
exit 0
