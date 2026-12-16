# K1805 s11b (hold11b.ps1): s11a's hold11.ps1 on cold11b.mjs, profiles k1805s11b-prof-<id>, plus -Trace: each second
# visit (-Second) records a Chrome trace (out\<Tag>\<id>_v2.trace.json). From s11a: cold first pictures, in one perf-lock hold. Each cell is
# name=build:link:suffix[:flags]; the cells run in turn each round, the order rotating by round (A B / B A for two),
# every first visit on a fresh profile (k1805s11b-prof-<id>, deleted by exact name after). -Second adds that
# profile's second visit (a new Chrome on the same profile, PRE=6000: what a returning player gets). cold11.mjs per
# load: json in out\<Tag>\, one line per load in out\<Tag>\loads.txt; serve11.mjs logs every request to
# out\<Tag>\requests.jsonl (sum11.mjs cuts it per load). Builds: $env:TEMP\k1805s7-b\<sha>.
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s11a agent' -What 'hold11 t1' -Cmd "& '<this>' -Builds 's=a77cf4561,m=777bc1c0c' -Cells 'dys=s:dy:,dym=m:dy:' -Rounds 12 -Tag t1"
# flags: nowg = --disable-features=WebGPU (task 5), nobf = --disable-blink-features=WebGPU (Chrome 158 keeps
# navigator.gpu under both, t5b), nogpu = cold11's NOGPU=1 (navigator.gpu removed in the page before any script),
# nosvc = --disable-features=WebGPUService (navigator.gpu kept, requestAdapter() null: gpucheck11, the blocklisted case). Links: a4 = A_4, dy = the daily (#1); every link gets &snd=none.
param([Parameter(Mandatory)][string]$Builds, [Parameter(Mandatory)][string]$Cells, [int]$Rounds = 5, [string]$Tag = 't',
  [int]$Port = 5991, [int]$Cap = 60, [int]$BudgetMin = 22, [switch]$Second, [switch]$WaitRv, [int]$Stay = 0, [switch]$Trace)
$K = $PSScriptRoot; $O = "$K\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$B = "$env:TEMP\k1805s7-b"
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none'; d1 = '?1&tlk=border&snd=none'; l = '?3.FCBQ1H6L4-6NPbeg8HHN09w&snd=none' }
# FlagMap, not $FL: the cell loop's $fl overwrote a hashtable named $FL (case-insensitive), so t5's first run passed no flag.
$FlagMap = @{ nowg = '--disable-features=WebGPU'; nobf = '--disable-blink-features=WebGPU'; nosvc = '--disable-features=WebGPUService' }
$log = "$O\loads.txt"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
$maps = @(); foreach ($bm in ($Builds -split ',')) { $tg, $sha = $bm -split '='; if (-not (Test-Path "$B\$sha\index.html")) { Log "no build $B\$sha"; exit 2 }; $maps += "$tg=$sha" }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList (@("$K\..\s11a\serve11.mjs", "$Port", $B, "$O\requests.jsonl") + $maps) -PassThru -WindowStyle Hidden
$cl = @($Cells -split ',' | Where-Object { $_ })
$t0 = Get-Date
try {
  Log "hold11 $Tag builds $Builds cells $Cells rounds $Rounds second $Second waitrv $WaitRv"
  :outer for ($r = 1; $r -le $Rounds; $r++) {
    $sh = ($r - 1) % $cl.Count
    $order = @($cl[$sh..($cl.Count - 1)]) + @(if ($sh -gt 0) { $cl[0..($sh - 1)] })
    foreach ($c in $order) {
      if (((Get-Date) - $t0).TotalMinutes -gt $BudgetMin) { Log "budget reached: stop"; break outer }
      $name, $spec = $c -split '=', 2
      $bt, $lk, $suf, $fl = $spec -split ':'
      $url = "http://localhost:$Port/$bt/$($LQ[$lk])$suf"
      $id = "${name}_r$r"
      $prof = "$env:TEMP\k1805s11b-prof-$id"
      if (Test-Path -LiteralPath $prof) { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
      $env:FLAGS = if ($fl -and $FlagMap[$fl]) { $FlagMap[$fl] } else { $null }
      $env:NOGPU = if ($fl -eq 'nogpu') { '1' } else { $null } # Chrome 158 keeps navigator.gpu under both switches (t5b)
      $env:PRE = $null; $env:TRACE = $null; $env:WAITRV = if ($WaitRv) { '1' } else { $null }; $env:STAY = if ($Stay -gt 0) { "$Stay" } else { $null }
      $line = node "$K\cold11b.mjs" $url $prof "$O\$id.json" $Cap 2>&1 | Select-Object -Last 1
      Log "$id | $line"
      if ($Second) {
        $env:PRE = '6000'; $env:WAITRV = $null; $env:STAY = $null
        $env:TRACE = if ($Trace) { "$O\${name}_r${r}_v2.trace.json" } else { $null }
        $line = node "$K\cold11b.mjs" $url $prof "$O\${name}_r${r}_v2.json" $Cap 2>&1 | Select-Object -Last 1
        Log "${id}_v2 | $line"
        $env:PRE = $null
      }
      $env:FLAGS = $null; $env:NOGPU = $null; $env:WAITRV = $null; $env:STAY = $null
      if ($prof -like '*\k1805s11b-prof-*') { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
    }
  }
} finally {
  $env:PRE = $null; $env:TRACE = $null; $env:FLAGS = $null; $env:NOGPU = $null; $env:WAITRV = $null; $env:STAY = $null
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Log "hold11 end ($([int]((Get-Date) - $t0).TotalMinutes) min)"
}
exit 0
