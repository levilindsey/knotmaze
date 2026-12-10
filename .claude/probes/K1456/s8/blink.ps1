# K1456 S8: per fc8 capture, the loader's centre ink over the first 1.6 s: when the boot loader's trefoil first
# shows (inC > 3000), when it goes (first frame after it with inC < 1000: beginSettle's hide), when the lifecycle's
# loader brings it back, and the gap between. Also pass1, the fade, and the frames to view.
#   & .\blink.ps1 <dir with run dirs>...
param([Parameter(ValueFromRemainingArguments)][string[]]$Dirs)
foreach ($D in $Dirs) {
  Get-ChildItem $D -Directory | Where-Object { Test-Path "$($_.FullName)\fc.json" } | ForEach-Object {
    $j = Get-Content "$($_.FullName)\fc.json" -Raw | ConvertFrom-Json
    $f = @($j.frames | Where-Object { $_.t -le 1.8 })
    $up = $f | Where-Object { $_.t -ge 0.3 -and $_.inC -gt 3000 } | Select-Object -First 1
    $gone = $null; $back = $null
    if ($up) {
      $gone = $f | Where-Object { $_.t -gt $up.t -and $_.inC -lt 1000 } | Select-Object -First 1
      if ($gone) { $back = $f | Where-Object { $_.t -gt $gone.t -and $_.inC -gt 3000 } | Select-Object -First 1 }
    } else {
      $back = $f | Where-Object { $_.t -ge 0.3 -and $_.inC -gt 3000 } | Select-Object -First 1
    }
    $s = $j.summary
    $gap = if ($gone -and $back) { "{0:n0} ms" -f (($back.t - $gone.t) * 1000) } else { "-" }
    "{0,-12} early {1,-14} gone {2,-14} back {3,-14} gap {4,-7} pass1 {5:n2} fade {6:n2} notL {7} blank {8} ops {9}" -f $_.Name,
      $(if ($up) { "$($up.n)@$($up.t)" } else { "none" }), $(if ($gone) { "$($gone.n)@$($gone.t)" } else { "-" }),
      $(if ($back) { "$($back.n)@$($back.t)" } else { "-" }), $gap, $s.pass1, $s.fadeT, $s.nNotLoader, $s.nBlank,
      (($s.ops | Select-Object -SkipLast 2) -join " ")
  }
}
