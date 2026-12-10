# K1749 s1: one line per fc9 capture (S8's blink.ps1, over the whole span from the loader's first up op to the first
# picture instead of the first 1.6 s). up = the loader's first "1|" op; ink0 = its first frame with the trefoil
# (inC > 3000); pic = the first picture; fade = the loader's hide after it; blinks = downs that came back up before
# pic; gone = frames with the trefoil gone before pic; gap = the longest screencast silence in that span (ms@s).
#   & .\table9.ps1 <dir with run dirs>...
param([Parameter(ValueFromRemainingArguments)][string[]]$Dirs)
foreach ($D in $Dirs) {
  Get-ChildItem $D -Directory | Where-Object { Test-Path "$($_.FullName)\fc.json" } | Sort-Object Name | ForEach-Object {
    $j = Get-Content "$($_.FullName)\fc.json" -Raw | ConvertFrom-Json
    $s = $j.summary
    # blank = frames from the trefoil's first frame (ink0) on with < 50 px of ink (fc9's own count starts at up)
    $blank = "-"
    if ($s.ink0) { $t0 = [double]($s.ink0 -split '@')[1]; $blank = @($j.frames | Where-Object { $_.t -ge $t0 -and ($_.inC + $_.outC) -lt 50 }).Count }
    $rs = if ($s.reseed) { " reseed dice=$($s.reseed.dice) " + ($s.reseed.ops -join " ") } else { "" }
    "{0,-10} up {1,5} ink0 {2,-10} pic {3,6} fade {4,6} blinks {5} downs {6} gone {7} gap {8}@{9} blank {10} notL {11} err {12} cap {13}{14}" -f $_.Name,
      $(if ($null -ne $s.loaderUpT) { "{0:n2}" -f $s.loaderUpT } else { "-" }), $s.ink0,
      $(if ($null -ne $s.pic) { "{0:n2}" -f $s.pic } else { "-" }), $(if ($null -ne $s.fadeT) { "{0:n2}" -f $s.fadeT } else { "-" }),
      $s.blinks, $s.downs, $s.nGone, $s.maxFrameGapMs, $s.maxFrameGapAt, $blank, $s.nNotLoader, @($s.errors).Count, $s.capped, $rs
  }
}
