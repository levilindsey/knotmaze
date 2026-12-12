# K1805 s7 (hold7.ps1): s6's hold6.ps1 for s7's builds ($env:TEMP\k1805s7-b\<sha>), profiles k1805s7-prof-cold-<id> /
# k1805s7-prof-cap7, port 5988, out\cold7; -NoOpen2 drops A_4's second visits. s6's header follows.
# K1805 s6 (hold6.ps1): s2's hold2.ps1 cut to s6's step 5, in one perf-lock hold. One change build: WebGL (the link)
# against WebGPU (the link + gfb=wgpu), and master (m, the link: the no-key bar against the change's gl), interleaved
# (the kind order rotates by round), each first visit on a fresh profile (k1805s7-prof-cold-<id>, deleted by exact
# name after). `launch` navigates right after Chrome starts (s2's "browser just launched"); on A_4, gl and wg also get
# `open2`, that profile's second visit (a new Chrome on the same profile, PRE=6000, s2's "second visit"). s2's
# "open 6 s" variant is dropped (the hold's 25-min limit). wgcold6.mjs per load: the json per load in out\<Tag>\, one
# line per load in out\<Tag>\loads.txt; coldsum6.mjs sums. Tail, when 5+ min of -HoldMin remain: the no-key pictures
# m against s (s2's capwg.mjs on A_4, D_1, L, daily; one profile k1805s7-prof-cap7), compared after the hold with
# s2's cmpwg.mjs. Builds: $env:TEMP\k1805s7-b\<sha>\ (the change and master).
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1805 s6 agent' -What 'hold6: cold table' -Cmd "& '<this>' -Chg <sha>"
#   -Kinds wg,mw: the keyed change against keyed master (mw = master + gfb=wgpu: s2's runtime translation), same hold.
param([Parameter(Mandatory)][string]$Chg, [string]$Base = 'e81bd347e', [int]$Port = 5988, [int]$Rounds = 5,
  [string]$Links = 'a4,dy', [string]$Tag = 'cold7', [int]$Cap = 60, [int]$BudgetMin = 16, [int]$HoldMin = 24, [switch]$NoCap, [switch]$NoOpen2,
  [string]$Kinds = 'gl,wg,m')
$K = $PSScriptRoot; $O = "$K\out\$Tag"; New-Item -ItemType Directory $O -Force | Out-Null
$B = "$env:TEMP\k1805s7-b"
$LQ = @{ a4 = '?4.FGH1HtvQeDjm6e4BII&snd=none'; dy = '?daily=1&snd=none' }
$log = "$O\loads.txt"
function Log($m) { "$(Get-Date -Format HH:mm:ss) $m" | Tee-Object -Append $log }
foreach ($sha in @($Chg, $Base)) { if (-not (Test-Path "$B\$sha\index.html")) { Log "no build $B\$sha"; exit 2 } }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { Log "port $Port busy: refused"; exit 2 }
$srv = Start-Process node -ArgumentList @("$K\..\..\K1456\s1\serve_multi.mjs", "$Port", $B, "s=$Chg", "m=$Base") -PassThru -WindowStyle Hidden
$t0 = Get-Date
try {
  Log "cold start chg $Chg base $Base rounds $Rounds links $Links"
  :outer for ($r = 1; $r -le $Rounds; $r++) {
    foreach ($l in ($Links -split ',')) {
      # the kind order rotates by round (gl,wg,m: gl wg m / wg m gl / m gl wg)
      # (the order lives in $order: a $kinds here IS $Kinds, case-insensitively, and round 2 read "wg mw")
      $kl = @($Kinds -split '[,+ ]' | Where-Object { $_ }); $sh = ($r - 1) % $kl.Count
      $order = @($kl[$sh..($kl.Count - 1)]) + @(if ($sh -gt 0) { $kl[0..($sh - 1)] })
      foreach ($kd in $order) {
        if (((Get-Date) - $t0).TotalMinutes -gt $BudgetMin) { Log "budget reached: stop"; break outer }
        $q = if ($kd -eq 'wg' -or $kd -eq 'mw') { '&gfb=wgpu' } else { '' }
        $bt = if ($kd -eq 'm' -or $kd -eq 'mw') { 'm' } else { 's' }; $url = "http://localhost:$Port/$bt/$($LQ[$l])$q"
        $id = "${l}_${kd}_launch_r$r"
        $prof = "$env:TEMP\k1805s7-prof-cold-$id"
        $env:PRE = $null
        # WebGPU's first visits run on to 1 s past the reveal's end (wgcold6 WAITRV): the rest form's pipelines against it
        $env:WAITRV = if ($kd -eq 'wg' -or $kd -eq 'mw') { '1' } else { $null }
        $line = node "$K\..\s6\wgcold6.mjs" $url $prof "$O\$id.json" $Cap 2>&1 | Select-Object -Last 1
        $env:WAITRV = $null
        Log "$id | $line"
        if (-not $NoOpen2 -and $l -eq 'a4' -and $kd -ne 'm') {
          $env:PRE = '6000'
          $line = node "$K\..\s6\wgcold6.mjs" $url $prof "$O\${l}_${kd}_open2_r$r.json" $Cap 2>&1 | Select-Object -Last 1
          Log "${l}_${kd}_open2_r$r | $line"
          $env:PRE = $null
        }
        if ($prof -like '*\k1805s7-prof-cold-*') { Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
      }
    }
  }
  $left = $HoldMin - ((Get-Date) - $t0).TotalMinutes
  if (-not $NoCap -and $left -ge 5) {
    $env:LINKS = 'A_4,D_1,L,daily'; $profCap = "$env:TEMP\k1805s7-prof-cap7"
    Log "cap6 start ($([int]$left) min left)"
    $p = Start-Process -FilePath node -ArgumentList @("$K\..\s2\capwg.mjs", "$K\out\cap7", $profCap, "m=http://localhost:$Port/m", "s=http://localhost:$Port/s") -NoNewWindow -PassThru -RedirectStandardOutput "$K\out\cap7.log" -RedirectStandardError "$K\out\cap7.err"
    if (-not $p.WaitForExit([int](($left - 0.5) * 60000))) {
      Log "cap6 KILLED"
      Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.Id)" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    }
    $env:LINKS = $null
    if ($profCap -like '*\k1805s7-prof-cap7') { Remove-Item -LiteralPath $profCap -Recurse -Force -ErrorAction SilentlyContinue }
    Log "cap6 done"
  } else { Log "cap6 skipped ($([int]$left) min left)" }
} finally {
  $env:PRE = $null; $env:LINKS = $null
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Log "cold end ($([int]((Get-Date) - $t0).TotalMinutes) min)"
}
exit 0
