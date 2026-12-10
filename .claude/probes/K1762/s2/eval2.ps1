# K1762 s2: step 2's checks from hold2.ps1's outputs, one summary file (out\eval2.txt): FXC m vs n, every capture
# pair n vs m and the control m2 vs m (pdiff at T 0 and 6), the builds, npm test and npm run build exits.
#   pwsh eval2.ps1
$here = $PSScriptRoot
$od = Join-Path $here 'out'
$cd = (Resolve-Path (Join-Path $here '..\out\s2')).Path
$sum = Join-Path $od 'eval2.txt'
$lines = @("eval2 $(Get-Date -Format HH:mm:ss)")
$lines += (Get-Content (Join-Path $od 'hold2.log') -ErrorAction SilentlyContinue)
$lines += '--- fxc (n vs m)'
$lines += (node (Join-Path $here 'fxcsum.mjs') (Join-Path $od 'fxc\fxc.log') 2>&1)
$lines += (Get-Content (Join-Path $od 'fxc\fxc.log') -TotalCount 1 -ErrorAction SilentlyContinue)
$links = @{ z = 'A_4'; a = 'A_4'; l = 'L'; d = 'D_1'; y = 'dy'; s = 'S7' }
foreach ($d in 'z', 'a', 'l', 'd', 'y', 's') {
  $b = Join-Path $cd "$d\$($links[$d])"
  foreach ($p in @(@('m', 'n'), @('m', 'm2'))) {
    foreach ($t in 0, 6) {
      $r = node (Join-Path $here '..\pdiff.mjs') "$($b)_$($p[0])" "$($b)_$($p[1])" $t 4 2>&1
      $lines += "[$d T$t] " + ($r | Select-Object -First 1)
      if ($t -eq 6) { $lines += ($r | Select-Object -Skip 1 -First 6) }
    }
  }
}
foreach ($f in 'test.log', 'build.log') { $lines += "--- $f"; $lines += (Get-Content (Join-Path $od $f) -Tail 6 -ErrorAction SilentlyContinue) }
$lines | Out-File $sum -Encoding utf8
"wrote $sum ($($lines.Count) lines)"
