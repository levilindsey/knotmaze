# K1456 S26: S18's hold18.ps1 (glubo dropped; drag time = drag10 -Rounds 3 on the default query, K1771). S18: the stage's checks as budgeted steps (S17 hold17.ps1's form). One call is one perf-lock hold of at most
# -BudgetMin; a step starts only when its estimate fits; its marker in out\<Done>\ skips it on the next call. Run
# through drive26.ps1 (which takes the lock per hold) until "all done".
#   pix:   0 px at rest + one walked path on A_4, L, D_1 and the daily (K1745 cap_a.mjs; tags o, o2 = master, s = the
#          change; not "m*", which cap_a.mjs gives master's old rp=gf&gfh=1), the four links in parallel, each on its
#          own port and profile (the sim is stepped deterministically, so the load cannot move a pixel); beside them
#          cap26.ps1's chain: the drag frame (o, o2, s, d3d11), a --use-angle=gl load (o, s), the same with the block
#          forced on (o, s), and a gfx=nokhr load (o, s); and npm test + npm run build on the worktree.
#   time:  cold first gf picture on A_4 and the daily (S11 r11.ps1, three fresh profiles per build, m s s m m s), then
#          gf pass time at rest and mid-drag (S10 drag10.ps1, 2 rounds).
param([Parameter(Mandatory)][string]$Chg, [string]$Base = 'aea11db62', [int]$BudgetMin = 20, [string]$Cut = '',
  [string]$Done = 'h26-done', [string]$Skip = '', [string]$First = '')
$t0 = Get-Date
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s26'; $B = "$env:TEMP\k26-b"; $P = "$W\.claude\probes"
$K = "$P\K1456"; $O = "$K\s26\out"; $D = "$O\$Done"
New-Item -ItemType Directory $D -Force | Out-Null
foreach ($k in ($Skip -split ',' | Where-Object { $_ })) { if (-not (Test-Path "$D\$k")) { New-Item -ItemType File "$D\$k" -Force | Out-Null } }
function Log($m) { "$(Get-Date -Format HH:mm:ss) +$([int]((Get-Date) - $t0).TotalSeconds) s $m" | Out-File -Append "$O\h26.log" }
$c7 = $Chg.Substring(0, 7); $b7 = $Base.Substring(0, 7)
$steps = @(
  @{ id = 'build'; est = 2; run = { foreach ($ref in @($Base, $Chg)) { if (-not (Test-Path "$B\$ref\index.html")) { pwsh -NoProfile -File "$W\scripts\preview.ps1" -Ref $ref -Root $B -BuildOnly *> "$O\h26-build-$ref.log"; Log "build $ref exit $LASTEXITCODE" } } } },
  @{ id = 'pix'; est = 17; run = {
    $tags = "o=$Base,o2=$Base,s=$Chg"
    $j = Start-Job -ScriptBlock { param($w, $o) Set-Location $w; npm test *> "$o\h26-test.log"; $a = $LASTEXITCODE; npm run build *> "$o\h26-npmbuild.log"; "$a $LASTEXITCODE" } -ArgumentList $W, $O
    $cj = foreach ($x in @(@('A_4', 5980), @('L', 5981), @('D_1', 5982), @('daily', 5983))) {
      Start-Job -ScriptBlock { param($p, $b, $t, $o, $lk, $pt) & "$p\K1745\a\cap_a.ps1" -Root $b -Tags $t -Port $pt -Links $lk -CapMin 16 -Prof "$env:TEMP\k26_prof_cap_$lk" -OutName "k26cap-$lk" *> "$o\h26-cap-$lk.log" } -ArgumentList $P, $B, $tags, $O, $x[0], $x[1] }
    $dj = Start-Job -ScriptBlock { param($k, $b, $o, $base, $chg)
      $c = "$k\s26\cap26.ps1"
      & $c -Root $b -Tags "o=$base,o2=$base,s=$chg" -Port 5984 -OutName 'drag' -CapMin 6 *> "$o\h26-drag-hash.log"
      & $c -Root $b -Tags "o=$base,s=$chg" -Port 5984 -OutName 'gl' -Angle gl -Prof "$env:TEMP\k26_prof_gl" -CapMin 4 *> "$o\h26-gl.log"
      & $c -Root $b -Tags "o=$base,s=$chg" -Port 5984 -OutName 'nokhr' -Xq '&gfx=nokhr' -Prof "$env:TEMP\k26_prof_drag" -CapMin 4 *> "$o\h26-nokhr.log"
    } -ArgumentList $K, $B, $O, $Base, $Chg
    foreach ($c in @($cj) + $dj) { Receive-Job $c -Wait -AutoRemoveJob | Out-Null }; Log "caps + drag/gl/nokhr chain ended"
    $r = Receive-Job $j -Wait -AutoRemoveJob; Log "npm test / npm run build (beside the captures) exit $r" } },
  @{ id = 'cold'; est = 11; run = {
    foreach ($L in 'a4', 'dy') { & "$K\s11\r11.ps1" -Root $B -Port 5980 -Tags "m=$Base,s=$Chg" -Runs "m:$L,s:$L,s:$L,m:$L,m:$L,s:$L" -Out "$O\cold26-$L" -Cap 150 -Stamp "m=$b7,s=$c7" *> "$O\h26-cold-$L.log"; Log "cold $L done" } } },
  @{ id = 'dragt'; est = 12; run = { & "$K\s10\drag10.ps1" -Root $B -Tags "m=$Base,s=$Chg" -Out "$O\dragt26" -Port 5981 -Rounds 3 -Prof "$env:TEMP\k26_prof_dragt" *> "$O\h26-dragt.log" } }
)
$bud = $BudgetMin; if ($Cut) { $bud = [Math]::Min($BudgetMin, ([datetime]::ParseExact($Cut, 'HH:mm', $null) - $t0).TotalMinutes) }
$fl = @($First -split ',' | Where-Object { $_ }); $steps = @($fl | ForEach-Object { $f1 = $_; $steps | Where-Object { $_.id -eq $f1 } }) + @($steps | Where-Object { $fl -notcontains $_.id })
foreach ($s in $steps) {
  if (Test-Path "$D\$($s.id)") { continue }
  if (((Get-Date) - $t0).TotalMinutes + $s.est -gt $bud) { Log "$($s.id) deferred: budget"; "deferred"; exit 0 }
  Log "$($s.id) start"; try { & $s.run } catch { Log "$($s.id) error: $($_.Exception.Message)"; "error $($s.id): $($_.Exception.Message)"; exit 1 }; Log "$($s.id) done"; New-Item -ItemType File "$D\$($s.id)" -Force | Out-Null
}
Log "all done"; "all done"
