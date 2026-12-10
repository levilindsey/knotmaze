# K1749 s3: the chrome gate against the first picture, over fc9 captures. Per capture: pic (fc9's first picture),
# chrome (the first lift of html.km-intro, from navigation), d = chrome - pic, up (the loader's first up op), blinks,
# blank (table9's: frames from the trefoil's first frame on with < 50 px of ink), rehide (a km-intro add after the
# first lift: a reseed that hid the panel), and, with a reseed, whether the loader went up after the click. Then per
# label (mdy, fdy, ...): n, median / min / max pic, d's range, loads with |d| > 0.4 s, blinks, blank frames.
#   & .\stats3.ps1 [-Lines] <dir with run dirs>...
param([switch]$Lines, [Parameter(ValueFromRemainingArguments)][string[]]$Dirs)
$rows = foreach ($dir in $Dirs) {
  Get-ChildItem $dir -Directory | Where-Object { Test-Path "$($_.FullName)\fc.json" } | Sort-Object Name | ForEach-Object {
    $j = Get-Content "$($_.FullName)\fc.json" -Raw | ConvertFrom-Json
    $s = $j.summary
    $kis = @($s.ki | ForEach-Object { $a = $_ -split ':'; [pscustomobject]@{ t = [double]$a[0]; add = $a[1] -eq 'true' } })
    $lift = $kis | Where-Object { -not $_.add } | Select-Object -First 1
    $chrome = if ($lift) { $lift.t } else { [double]::NaN }
    $rehide = @($kis | Where-Object { $_.add -and $lift -and $_.t -gt $lift.t }).Count
    $blank = 0
    if ($s.ink0) { $t0 = [double]($s.ink0 -split '@')[1]; $blank = @($j.frames | Where-Object { $_.t -ge $t0 -and ($_.inC + $_.outC) -lt 50 }).Count }
    # On screen (s3 b): mz = the first screencast frame whose corner is light (c0 channel sum > 350: the
    # vellum shows through a loader past half faded; the loader page is 21,27,40) after the last dark frame
    # (sum < 120) before pic (cold loads flash light at ~0.45 s, before the loader page), cs = the first
    # frame at or after the lift; dS = cs - mz (< 0: the chrome reached the screen before the maze).
    $csum = { param($f) (("$($f.c0)" -split '[, ]+' | Where-Object { $_ } | ForEach-Object { [int]$_ }) | Measure-Object -Sum).Sum }
    $lastDark = $j.frames | Where-Object { $_.t -lt [double]$s.pic -and (& $csum $_) -lt 120 } | Select-Object -Last 1
    $t0d = if ($lastDark) { [double]$lastDark.t } else { 0 }
    $mzF = $j.frames | Where-Object { $_.t -gt $t0d -and (& $csum $_) -gt 350 } | Select-Object -First 1
    $csF = if ($lift) { $j.frames | Where-Object { $_.t -ge $lift.t } | Select-Object -First 1 } else { $null }
    $mz = if ($mzF) { [double]$mzF.t } else { [double]::NaN }
    $cs = if ($csF) { [double]$csF.t } else { [double]::NaN }
    $rs = if ($s.reseed) { "dice=$($s.reseed.dice) loaderUp=" + [bool]@($s.reseed.ops | Where-Object { $_ -match ':1\|' }).Count } else { "" }
    [pscustomobject]@{ name = $_.Name; label = ($_.Name -replace '-(c|w)\d+$', '-$1'); pic = [double]$s.pic; chrome = $chrome
      d = [double]$chrome - [double]$s.pic; up = $s.loaderUpT; blinks = [int]$s.blinks; blank = $blank; rehide = $rehide
      capped = [bool]$s.capped; err = @($s.errors).Count; rs = $rs; mz = $mz; cs = $cs; dS = $cs - $mz }
  }
}
if ($Lines) {
  $rows | ForEach-Object {
    "{0,-10} pic {1,6:n2} chrome {2,6:n2} d {3,6:n2} up {4,5} blinks {5} blank {6} rehide {7} capped {8} err {9} mz {11,6:n2} cs {12,6:n2} dS {13,6:n2} {10}" -f $_.name, $_.pic,
      $_.chrome, $_.d, $(if ($null -ne $_.up) { "{0:n2}" -f $_.up } else { "-" }), $_.blinks, $_.blank, $_.rehide, $_.capped, $_.err, $_.rs,
      $_.mz, $_.cs, $_.dS
  }
}
$rows | Group-Object label | Sort-Object Name | ForEach-Object {
  $ok = @($_.Group | Where-Object { -not $_.capped })
  $p = @($ok | ForEach-Object pic | Sort-Object)
  $n = $p.Count
  $med = if ($n -eq 0) { [double]::NaN } elseif ($n % 2) { $p[($n - 1) / 2] } else { ($p[$n / 2 - 1] + $p[$n / 2]) / 2 }
  $ds = @($ok | ForEach-Object d | Sort-Object)
  $dss = @($ok | ForEach-Object dS | Sort-Object)
  $early = @($ok | Where-Object { -not ($_.dS -ge 0) }).Count
  "{0,-4} n {1,2}  pic median {2,6:n2} ({3:n2}-{4:n2})  chrome-pic {5:n2}..{6:n2}  |d|>0.4 {7}  blinks {8}  blank {9}  rehide {10}  capped {11}  err {12}  screen chrome-maze {13:n2}..{14:n2} early {15}" -f $_.Name, $n, $med,
    ($p | Select-Object -First 1), ($p | Select-Object -Last 1), ($ds | Select-Object -First 1), ($ds | Select-Object -Last 1),
    @($ok | Where-Object { [math]::Abs($_.d) -gt 0.4 -or [double]::IsNaN($_.d) }).Count, ($_.Group | Measure-Object blinks -Sum).Sum,
    ($_.Group | Measure-Object blank -Sum).Sum, ($_.Group | Measure-Object rehide -Sum).Sum, @($_.Group | Where-Object capped).Count,
    ($_.Group | Measure-Object err -Sum).Sum, ($dss | Select-Object -First 1), ($dss | Select-Object -Last 1), $early
}
