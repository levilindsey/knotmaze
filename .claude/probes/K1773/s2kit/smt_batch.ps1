# K1773 s2: SMT test. The bench worker alone and beside one float spinner, with Chrome (and node) held by process
# affinity (inherited by child processes) to one logical CPU, to two SMT siblings of one core (mask 0x3) or to two
# separate cores (0x5). perf lock.
$o = Join-Path $PSScriptRoot 'out'; $wasm = Join-Path $env:TEMP 'k1773s2-wasm'; $wb = Join-Path $PSScriptRoot 'wb.mjs'
foreach ($c in @(@('5', 0, 'two cores, alone'), @('3', 1, 'one core, SMT siblings'), @('5', 1, 'two cores'))) {
  $mask, $n, $what = $c
  $f = Join-Path $o "smt_${mask}_spin$n.txt"
  cmd /c start `"`" /b /wait /affinity $mask node $wb $wasm 5731 A 1 $f v=M "spin=$n" | Out-Null
  "mask 0x$mask spin=$n ($what): " + ((Select-String -Path $f -Pattern 'SUMMARY').Line -replace '.*\| drag M ([\d.]+).*', 'drag M $1 ms/substep')
}
exit 0
