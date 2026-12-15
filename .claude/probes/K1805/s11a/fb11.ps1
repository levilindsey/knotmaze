# K1805 s11a (fb11.ps1): task 4, every fallback path under gfb=auto, on one build ($env:TEMP\k1805s7-b\<Chg>), in one
# perf-lock hold per part.
#   -Part faults: s8's fb8.mjs per first visit on a fresh profile (k1805s11a-prof-fb-<id>), kinds rotating by round:
#     gl = &gfb=gl (the WebGL load the time lost is measured against), au = &gfb=auto (no fault), and each gfw= fault
#     under auto (&gfb=auto&gfw=<kind>). Round 1's loads shoot their end state (<id>.png). In the rounds listed by
#     -NextRounds, the same profile's NEXT load (cold11.mjs, PRE=6000, the link without gfw=: &gfb=auto, gl's &gfb=gl)
#     shows what is remembered and what the next load does (<id>_next.json).
#   -Part loss: loss11.mjs (s8's loss8 + the record) per case under ?daily=1&gfb=auto, then the next load on its
#     profile (cold11.mjs), then s9d's lossrv9d.mjs under auto: a device lost mid-reveal, and (CASE=webgl) the WebGL
#     context lost mid-reveal.
# Out: out\<Tag>\ (loads.txt, json, png; untracked).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s11a agent' -What 'fb11 faults' -Cmd "& '<this>' -Chg <sha> -Part faults"
param([Parameter(Mandatory)][string]$Chg, [ValidateSet('faults', 'loss')][string]$Part = 'faults', [int]$Port = 5994,
  [int]$Rounds = 3, [string]$Kinds = 'gl+au+noad+soft+fxc+limit+fmt+hang+devhang+ctx+wgsl+pipe', [string]$NextRounds = '1',
  [string]$Link = '?4.FGH1HtvQeDjm6e4BII&snd=none', [string]$Tag = 'fb', [int]$Cap = 90, [int]$BudgetMin = 22,
  [string]$Cases = 'destroy+uncaptured')
$K = $PSScriptRoot; $O = "$K\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$B = "$env:TEMP\k1805s7-b"
$log = "$O\loads.txt"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
if (-not (Test-Path "$B\$Chg\index.html")) { Log "no build $B\$Chg"; exit 2 }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$K\serve11.mjs", "$Port", $B, "$O\requests.jsonl", "s=$Chg") -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 1
$t0 = Get-Date
$nr = @($NextRounds -split '[,+ ]' | Where-Object { $_ } | ForEach-Object { [int]$_ })
try {
  if ($Part -eq 'faults') {
    Log "fb11 faults chg $Chg rounds $Rounds kinds $Kinds link $Link next $NextRounds"
    $kl = @($Kinds -split '[,+ ]' | Where-Object { $_ })
    :outer for ($r = 1; $r -le $Rounds; $r++) {
      $sh = ($r - 1) % $kl.Count
      $order = @($kl[$sh..($kl.Count - 1)]) + @(if ($sh -gt 0) { $kl[0..($sh - 1)] })
      foreach ($kd in $order) {
        if (((Get-Date) - $t0).TotalMinutes -gt $BudgetMin) { Log "budget reached: stop"; break outer }
        $q = if ($kd -eq 'gl') { '&gfb=gl' } elseif ($kd -eq 'au') { '&gfb=auto' } else { "&gfb=auto&gfw=$kd" }
        $qn = if ($kd -eq 'gl') { '&gfb=gl' } else { '&gfb=auto' }
        $id = "${kd}_r$r"
        $prof = "$env:TEMP\k1805s11a-prof-fb-$id"
        if (Test-Path -LiteralPath $prof) { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
        $env:SHOT = if ($r -eq 1) { "$O\$id.png" } else { $null }
        $line = node "$K\..\s8\fb8.mjs" "http://localhost:$Port/s/$Link$q" $prof "$O\$id.json" $Cap 2>&1 | Select-Object -Last 1
        $env:SHOT = $null
        Log "$id | $line"
        if ($nr -contains $r) {
          $env:PRE = '6000'
          $line = node "$K\cold11.mjs" "http://localhost:$Port/s/$Link$qn" $prof "$O\${id}_next.json" 60 2>&1 | Select-Object -Last 1
          $env:PRE = $null
          Log "${id}_next | $line"
        }
        if ($prof -like '*\k1805s11a-prof-fb-*') { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
      }
    }
  } else {
    $dq = '?daily=1&gfb=auto&snd=none'
    foreach ($c in @($Cases -split '[,+ ]' | Where-Object { $_ })) {
      Log "loss11 $c $dq"
      node "$K\loss11.mjs" "http://localhost:$Port/s/" $O $c $dq 2>&1 | ForEach-Object { Log "  $_" }
      $prof = "$env:TEMP\k1805s11a-prof-loss-$c"
      $env:PRE = '6000'
      $line = node "$K\cold11.mjs" "http://localhost:$Port/s/$dq" $prof "$O\loss_${c}_next.json" 60 2>&1 | Select-Object -Last 1
      $env:PRE = $null
      Log "loss_${c}_next | $line"
      if ($prof -like '*\k1805s11a-prof-loss-*') { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
    }
    foreach ($cs in @('device', 'webgl')) {
      $env:CASE = if ($cs -eq 'webgl') { 'webgl' } else { $null }
      Log "lossrv9d $cs $dq"
      $line = node "$K\..\s9d\lossrv9d.mjs" "http://localhost:$Port/s/" "$O\lossrv_$cs.json" $dq 40 2>&1 | Select-Object -Last 1
      Log "lossrv_$cs | $line"
      $env:CASE = $null
    }
  }
} finally {
  $env:SHOT = $null; $env:PRE = $null; $env:CASE = $null
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Log "fb11 $Part end ($([int]((Get-Date) - $t0).TotalMinutes) min)"
}
exit 0
