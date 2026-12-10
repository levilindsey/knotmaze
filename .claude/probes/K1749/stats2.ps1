# K1749 s2: per label (mdy, fdy, mgf, ...) over fc9 captures: n, median / min / max first picture, the loads whose
# chrome gate (html.km-intro) lifted within 1.5 s, blinks, captures with a blink, blank frames, capped runs, errors.
#   & .\stats2.ps1 <dir with run dirs>...
param([Parameter(ValueFromRemainingArguments)][string[]]$Dirs)
$rows = foreach ($d in $Dirs) {
  Get-ChildItem $d -Directory | Where-Object { Test-Path "$($_.FullName)\fc.json" } | ForEach-Object {
    $s = (Get-Content "$($_.FullName)\fc.json" -Raw | ConvertFrom-Json).summary
    $off = @($s.ki | Where-Object { $_ -like '*:false' } | ForEach-Object { [double]($_ -split ':')[0] }) | Select-Object -First 1
    [pscustomobject]@{ label = ($_.Name -replace '-.*$', ''); pic = [double]$s.pic; blinks = [int]$s.blinks; blank = [int]$s.nBlank
      capped = [bool]$s.capped; err = @($s.errors).Count; early = ($null -ne $off -and $off -lt 1.5) }
  }
}
$rows | Group-Object label | Sort-Object Name | ForEach-Object {
  $p = @($_.Group | Where-Object { -not $_.capped } | ForEach-Object pic | Sort-Object)
  $n = $p.Count
  $med = if ($n -eq 0) { [double]::NaN } elseif ($n % 2) { $p[($n - 1) / 2] } else { ($p[$n / 2 - 1] + $p[$n / 2]) / 2 }
  "{0,-4} n {1,2}  median {2,6:n2}  min {3,6:n2}  max {4,6:n2}  chrome<1.5s {5,2}  blinks {6} (in {7})  blank {8}  capped {9}  err {10}" -f $_.Name, $n, $med,
    ($p | Select-Object -First 1), ($p | Select-Object -Last 1), @($_.Group | Where-Object early).Count,
    ($_.Group | Measure-Object blinks -Sum).Sum, @($_.Group | Where-Object { $_.blinks -gt 0 }).Count,
    ($_.Group | Measure-Object blank -Sum).Sum, @($_.Group | Where-Object capped).Count, ($_.Group | Measure-Object err -Sum).Sum
}
