# K1756 s1: the white page (K1753) over fc9 captures. Per capture: f0 = the first screencast frame's time (from
# navigation; before it nothing is presented), its corner color, and white = the screen time of light frames
# (corner channel sum > 350) before the first dark one (sum < 120), i.e. first dark frame - first light frame
# (0 when the first frame is already dark). Then per label: n, median / min / max of f0 and white.
#   & .\white.ps1 [-Lines] <dir with run dirs>...
param([switch]$Lines, [Parameter(ValueFromRemainingArguments)][string[]]$Dirs)
$sum = { param($c) (("$c" -split '[, ]+' | Where-Object { $_ } | ForEach-Object { [int]$_ }) | Measure-Object -Sum).Sum }
$rows = foreach ($dir in $Dirs) {
  Get-ChildItem $dir -Directory | Where-Object { Test-Path "$($_.FullName)\fc.json" } | Sort-Object Name | ForEach-Object {
    $j = Get-Content "$($_.FullName)\fc.json" -Raw | ConvertFrom-Json
    # (18,18,18) is the browser's blank tab before the page draws anything: skipped, so f0 is the page's first frame.
    $fr = @($j.frames | Sort-Object { [double]$_.t } | Where-Object { "$($_.c0)" -ne "18,18,18" })
    $f0 = $fr[0]
    $dark = $fr | Where-Object { (& $sum $_.c0) -lt 120 } | Select-Object -First 1
    $tDark = if ($dark) { [double]$dark.t } else { [double]::NaN }
    $light = $fr | Where-Object { [double]$_.t -lt $tDark -and (& $sum $_.c0) -gt 350 } | Select-Object -First 1
    $white = if ($light) { $tDark - [double]$light.t } else { 0 }
    [pscustomobject]@{ name = $_.Name; label = ($_.Name -replace '-(c|w)\d+$', '-$1'); f0 = [double]$f0.t; c0 = $f0.c0; dark = $tDark; white = $white }
  }
}
if ($Lines) { $rows | ForEach-Object { "{0,-10} f0 {1,5:n2} ({2}) dark {3,5:n2} white {4,5:n2}" -f $_.name, $_.f0, $_.c0, $_.dark, $_.white } }
$med = { param($v) $s = @($v | Sort-Object); if ($s.Count % 2) { $s[[int][math]::Floor($s.Count / 2)] } else { ($s[$s.Count / 2 - 1] + $s[$s.Count / 2]) / 2 } }
$rows | Group-Object label | ForEach-Object {
  $f = $_.Group.f0; $w = $_.Group.white; $d = $_.Group.dark
  "{0,-8} n {1,2}  first frame {2:n2} s ({3:n2}-{4:n2})  dark at {5:n2} s ({6:n2}-{7:n2})  white {8:n2} s ({9:n2}-{10:n2})" -f $_.Name, $_.Count,
    (& $med $f), ($f | Measure-Object -Minimum).Minimum, ($f | Measure-Object -Maximum).Maximum,
    (& $med $d), ($d | Measure-Object -Minimum).Minimum, ($d | Measure-Object -Maximum).Maximum,
    (& $med $w), ($w | Measure-Object -Minimum).Minimum, ($w | Measure-Object -Maximum).Maximum
}
