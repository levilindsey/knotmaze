# K1456 S19: the stage's checks as budgeted steps (S17 hold17's form). Call it INSIDE one perf-lock hold:
#   pwsh scripts/perf_lock.ps1 -Owner 'claude K1456 S19' -What 'hold19 checks' -Cmd "& '<this>' -Chg <sha> [-Cut HH:mm]"
# A step starts only when its estimate fits the hold's budget (-BudgetMin, under 20); its marker in out\<Done>\ skips it
# on the next call. Steps:
#   build    preview builds of -Base (master) and -Chg (and -Chg2) into $env:TEMP\k1456s19-b
#   off      offline FXC of the three first programs, master's and the change's (out\x\{m,s}_{c,a,b}.hlsl), 3 runs
#   pins     the gf_home_glsl pins on the worktree, re-frozen from vitest's "expected '<new>' to be '<old>'"
#   par      0 px at rest + one walked path (K1745 cap_a: o, o2 = master, s = the change) on A_4, L, D_1, daily, each
#            on its own port and profile, beside npm test and npm run build (cap_a steps the sim deterministically)
#   cold     one cold A_4 pair (S11 r11, fresh profiles, WAITALL=1: every program's ready time)
#   drag     gf pass ms at rest and mid-drag (S10 drag10, K1762 hold_d's form: 5 rounds interleaved)
param([Parameter(Mandatory)][string]$Chg, [string]$Base = 'e7d43c614', [int]$BudgetMin = 19, [string]$Cut = '',
  [string]$Done = 'h19-done', [string]$Skip = '', [string]$Chg2 = '', [string]$First = '', [string]$Only = '')
$t0 = Get-Date
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s19'; $B = "$env:TEMP\k1456s19-b"; $P = "$W\.claude\probes\K1456"
$O = "$P\s19\out"; $D = "$O\$Done"; $K = "$W\.claude\probes\K1745\a"
New-Item -ItemType Directory $D -Force | Out-Null
foreach ($k in ($Skip -split ',' | Where-Object { $_ })) { if (-not (Test-Path "$D\$k")) { New-Item -ItemType File "$D\$k" -Force | Out-Null } }
function Log($m) { "$(Get-Date -Format HH:mm:ss) +$([int]((Get-Date) - $t0).TotalSeconds) s $m" | Out-File -Append "$O\h19.log" }
$tags = "o=$Base,o2=$Base,s=$Chg"
$steps = @(
  @{ id = 'build'; est = 3; run = { foreach ($ref in @($Base, $Chg, $Chg2 | Where-Object { $_ })) { if (-not (Test-Path "$B\$ref\index.html")) {
    pwsh -NoProfile -File "$W\scripts\preview.ps1" -Ref $ref -Root $B -BuildOnly *> "$O\h19-build-$ref.log"; Log "build $ref exit $LASTEXITCODE" } } } },
  @{ id = 'off'; est = 4; run = { $xl = @('m_c','s_c','m_a','s_a','m_b','s_b' | ForEach-Object { "$O\x\$_.hlsl" }) -join ','
    & "$P\s19\off19.ps1" -Tag cmp -NoDump -Progs '' -Reps 3 -QuietMin 2 -Extra $xl *> "$O\cmp.log" } },
  @{ id = 'pins'; est = 1; run = { Push-Location $W; $tf = "$W\test\render\gf_home_glsl.test.ts"
    for ($k = 0; $k -lt 4; $k++) {
      npx.cmd vitest run test/render/gf_home_glsl.test.ts *> "$O\h19-pins-$k.log"; $e = $LASTEXITCODE; Log "pins run $k exit $e"
      if ($e -eq 0) { break }
      $mm = [regex]::Matches((Get-Content "$O\h19-pins-$k.log" -Raw), 'Expected: "(?<o>[0-9a-f]{64})"\s*\r?\nReceived: "(?<n>[0-9a-f]{64})"') # vitest truncates the message's copies
      if ($mm.Count -eq 0) { Log "pins: a failure that is not a pin"; break }
      $src = [IO.File]::ReadAllText($tf); $n = $src
      foreach ($x in $mm) { $n = $n.Replace($x.Groups['o'].Value, $x.Groups['n'].Value); Log "pins: $($x.Groups['o'].Value) -> $($x.Groups['n'].Value)" }
      if ($n -eq $src) { Log "pins: old value not in the file"; break }
      [IO.File]::WriteAllText($tf, $n)
    }; Pop-Location } },
  @{ id = 'par'; est = 16; run = {
    $j = Start-Job -ScriptBlock { param($w, $o) Set-Location $w; npm test *> "$o\h19-test.log"; $a = $LASTEXITCODE; npm run build *> "$o\h19-npmbuild.log"; "$a $LASTEXITCODE" } -ArgumentList $W, $O
    $cj = foreach ($x in @(@('A_4', 5980), @('L', 5981), @('D_1', 5982), @('daily', 5983))) {
      Start-Job -ScriptBlock { param($k, $b, $t, $o, $lk, $pt, $pr, $dn) & "$k\cap_a.ps1" -Root $b -Tags $t -Port $pt -Links $lk -CapMin 14 -Prof $pr -OutName "s19cap-$lk-$dn" *> "$o\h19-cap-$lk-$dn.log" } `
        -ArgumentList $K, $B, $tags, $O, $x[0], $x[1], "$env:TEMP\k1456s19-prof-cap-$($x[0])", $Done }
    foreach ($c in $cj) { Receive-Job $c -Wait -AutoRemoveJob | Out-Null }; Log "caps A_4, L, D_1, daily ($Done) ended"
    $r = Receive-Job $j -Wait -AutoRemoveJob; Log "npm test / npm run build (beside the captures) exit $r" } },
  @{ id = 'cold'; est = 6; run = { $env:WAITALL = '1'; & "$P\s11\r11.ps1" -Root $B -Port 5984 -Tags "m=$Base,s=$Chg" -Runs 'm:a4,s:a4' -Out "$O\cold19-$Done" -Cap 150 -Stamp "m=$($Base.Substring(0,7)),s=$($Chg.Substring(0,7))" *> "$O\h19-cold.log"; $env:WAITALL = $null } },
  @{ id = 'drag'; est = 17; run = { & "$P\s10\drag10.ps1" -Root $B -Tags "m=$Base,s=$Chg" -Out "$O\drag19-$Done" -Port 5984 -Rounds 5 -WarmCapS 150 -Prof "$env:TEMP\k1456s19-prof-drag" *> "$O\h19-drag.log" } }
)
$bud = $BudgetMin; if ($Cut) { $bud = [Math]::Min($BudgetMin, ([datetime]::ParseExact($Cut, 'HH:mm', $null) - $t0).TotalMinutes) }
$fl = @($First -split ',' | Where-Object { $_ }); $steps = @($fl | ForEach-Object { $f1 = $_; $steps | Where-Object { $_.id -eq $f1 } }) + @($steps | Where-Object { $fl -notcontains $_.id })
$ol = @($Only -split ',' | Where-Object { $_ })
foreach ($s in $steps) {
  if ($ol.Count -and $ol -notcontains $s.id) { continue }
  if (Test-Path "$D\$($s.id)") { continue }
  if (((Get-Date) - $t0).TotalMinutes + $s.est -gt $bud) { Log "$($s.id) deferred: budget"; "deferred $($s.id)"; exit 0 }
  Log "$($s.id) start"; try { & $s.run } catch { Log "$($s.id) error: $($_.Exception.Message)"; "error $($s.id): $($_.Exception.Message)"; exit 1 }; Log "$($s.id) done"; New-Item -ItemType File "$D\$($s.id)" -Force | Out-Null
}
Log "all done"; "all done"
