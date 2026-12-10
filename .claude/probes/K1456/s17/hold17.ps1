# K1456 S17: the stage's checks, S16's hold2/hold10/hold3/hold9 as budgeted steps (S16 hold11's form). One call is one
# perf-lock hold of at most -BudgetMin; a step starts only when its estimate fits; its marker in out\h17-done\ skips it
# on the next call. Step 'off' is the offline FXC table (off17.ps1, no -Lock: it runs inside this hold). Run through drive17.ps1 (which takes the lock per hold) until "all done".
#   0 px at rest (S13 cap13.ps1: master, master again, the change) on A_4, L, D_1, start dot masked;
#   cold first gf picture on A_4 (S11 r11.ps1, three fresh profiles per build, m s s m m s);
#   npm test and npm run build on the worktree (at the change); gf pass time at rest and mid-drag (S10 drag10.ps1).
# -Done names the marker folder (one per round: Part 1 after the rebase used h17p1-done), -ColdRuns the cold step's
# order, -Skip ids that start marked (the round's checks already run on an earlier base).
param([Parameter(Mandatory)][string]$Chg, [string]$Base = '25d18a37a', [int]$BudgetMin = 20, [string]$Cut = '',
  [string]$Done = 'h17-done', [string]$ColdRuns = 'm:a4,s:a4,s:a4,m:a4,m:a4,s:a4', [string]$Skip = '', [string]$Chg2 = '', [string]$First = '') # -Cut HH:mm: no step past it
$t0 = Get-Date
$W = 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s17'; $B = "$env:TEMP\k1456s17-b"; $P = "$W\.claude\probes\K1456"; $O = "$P\s17\out"; $D = "$O\$Done"
New-Item -ItemType Directory $D -Force | Out-Null
foreach ($k in ($Skip -split ',' | Where-Object { $_ })) { if (-not (Test-Path "$D\$k")) { New-Item -ItemType File "$D\$k" -Force | Out-Null } }
New-Item -ItemType Directory $D -Force | Out-Null
function Log($m) { "$(Get-Date -Format HH:mm:ss) +$([int]((Get-Date) - $t0).TotalSeconds) s $m" | Out-File -Append "$O\h17.log" }
$tags = "m=$Base,m2=$Base,s=$Chg"
$cap = { param($lk) & "$P\s13\cap13.ps1" -Root $B -Tags $tags -Port 5970 -Links $lk -CapMin 12 -Prof "$env:TEMP\k1456s17-prof-cap" -OutName "s17cap-$lk" *> "$O\h17-cap-$lk.log" }
$ex = @('base_a','c12_a','c13_a','base_b','c13_b','base_c','c13_c' | ForEach-Object { "$O\x\$_.hlsl" }) -join ','
$steps = @(
  @{ id = 'off'; est = 6; run = { & "$P\s17\off17.ps1" -Tag t4 -NoDump -Progs '' -Reps 3 -Extra $ex *> "$O\t4.log" } },
  @{ id = 'build'; est = 2; run = { foreach ($ref in @($Base, $Chg, $Chg2 | Where-Object { $_ })) { if (-not (Test-Path "$B\$ref\index.html")) { pwsh -NoProfile -File "$W\scripts\preview.ps1" -Ref $ref -Root $B -BuildOnly *> "$O\h17-build-$ref.log"; Log "build $ref exit $LASTEXITCODE" } } } },
  # part 2: pass B's cost by part (stub17b.mjs variants of today's lookrev_b, one compile each, out\p2\st)
  @{ id = 'attrB'; est = 4; run = { $xl = @("$O\p2\src\lookrev_b.frag.hlsl") + @(Get-ChildItem "$O\p2\st\st_*.frag.hlsl" | Where-Object { $_.Name -notlike '*.vs.hlsl' } | ForEach-Object FullName)
    & "$P\s17\off17.ps1" -Tag p2a -NoDump -Progs '' -Reps 2 -QuietMin 2 -Extra ($xl -join ',') *> "$O\p2a.log" } },
  # the gf_home_glsl pins on the worktree: a pin the change moves (vitest's "expected '<new>' to be '<old>'") is
  # re-frozen in the file and the file run again, at most three times; the full suite (step 'test') runs after
  @{ id = 'pins'; est = 1; run = { Push-Location $W; $tf = "$W\test\render\gf_home_glsl.test.ts"
    for ($k = 0; $k -lt 4; $k++) {
      npx.cmd vitest run test/render/gf_home_glsl.test.ts *> "$O\h17-pins-$k.log"; $e = $LASTEXITCODE; Log "pins run $k exit $e"
      if ($e -eq 0) { break }
      $mm = [regex]::Matches((Get-Content "$O\h17-pins-$k.log" -Raw), "expected '([0-9a-f]{64})' to be '([0-9a-f]{64})'")
      if ($mm.Count -eq 0) { Log "pins: a failure that is not a pin"; break }
      $src = [IO.File]::ReadAllText($tf); $n = $src
      foreach ($x in $mm) { $n = $n.Replace($x.Groups[2].Value, $x.Groups[1].Value); Log "pins: $($x.Groups[2].Value) -> $($x.Groups[1].Value)" }
      if ($n -eq $src) { Log "pins: old value not in the file"; break }
      [IO.File]::WriteAllText($tf, $n)
    }; Pop-Location } },
  @{ id = 'capA4'; est = 9; run = { & $cap 'A_4' } },
  # 02:14: npm test and npm run build run BESIDE capL (cap12 steps the sim deterministically, phw=0 + stepUntil, so CPU
  # load cannot move its pixels), and the timing steps (off2, cold) come before capD1, so the lock wait costs least
  # 02:25: capD1 runs beside them too, on its own port and profile (the stage's 2 h cap leaves one hold at most)
  @{ id = 'par'; est = 12; run = {
    $j = Start-Job -ScriptBlock { param($w, $o) Set-Location $w; npm test *> "$o\h17-test.log"; $a = $LASTEXITCODE; npm run build *> "$o\h17-npmbuild.log"; "$a $LASTEXITCODE" } -ArgumentList $W, $O
    $jd = Start-Job -ScriptBlock { param($p, $b, $t, $o, $pr) & "$p\s13\cap13.ps1" -Root $b -Tags $t -Port 5973 -Links 'D_1' -CapMin 12 -Prof $pr -OutName 's17cap-D_1' *> "$o\h17-cap-D_1.log" } -ArgumentList $P, $B, $tags, $O, "$env:TEMP\k1456s17-prof-cap2"
    & $cap 'L'
    Receive-Job $jd -Wait -AutoRemoveJob | Out-Null; Log "capD1 (beside capL) ended"
    $r = Receive-Job $j -Wait -AutoRemoveJob; Log "npm test / npm run build (beside capL) exit $r"
    New-Item -ItemType File "$D\capL", "$D\capD1", "$D\test", "$D\npmbuild" -Force | Out-Null } },
  # t4 ('off') ran under K1424 s7's unlocked Chrome compiles (02:02): again with the compile thread's CPU time
  @{ id = 'off2'; est = 3; run = { & "$P\s17\off17.ps1" -Tag t5 -NoDump -Progs '' -Reps 3 -QuietMin 2 -Extra (@('base_a','c12_a','c13_a','base_b','base_c' | ForEach-Object { "$O\x\$_.hlsl" }) -join ',') *> "$O\t5.log" } },
  @{ id = 'test'; est = 4; run = { Push-Location $W; npm test *> "$O\h17-test.log"; Log "npm test exit $LASTEXITCODE"; Pop-Location } },
  @{ id = 'npmbuild'; est = 2; run = { Push-Location $W; npm run build *> "$O\h17-npmbuild.log"; Log "npm run build exit $LASTEXITCODE"; Pop-Location } },
  @{ id = 'cold'; est = 5; run = { & "$P\s11\r11.ps1" -Root $B -Port 5972 -Tags "m=$Base,s=$Chg" -Runs $ColdRuns -Out "$O\cold17-a4-$Done" -Cap 150 -Stamp "m=$($Base.Substring(0,7)),s=$($Chg.Substring(0,7))" *> "$O\h17-cold.log" } },
  @{ id = 'capD1'; est = 9; run = { & $cap 'D_1' } },
  @{ id = 'drag'; est = 10; run = { & "$P\s10\drag10.ps1" -Root $B -Tags "m=$Base,s=$Chg$(if ($Chg2) { ",s2=$Chg2" })" -Out "$O\drag17$(if ($Chg2) { '-' + $Done })" -Port 5971 -Rounds 2 -Prof "$env:TEMP\k1456s17-prof-drag" *> "$O\h17-drag.log" } }
)
$bud = $BudgetMin; if ($Cut) { $bud = [Math]::Min($BudgetMin, ([datetime]::ParseExact($Cut, 'HH:mm', $null) - $t0).TotalMinutes) } # S17 ran with -Cut 03:02 (its 2 h cap)
# -First: these step ids run first, in the order given (K1456 S17 part 2: the drag before the captures)
$fl = @($First -split ',' | Where-Object { $_ }); $steps = @($fl | ForEach-Object { $f1 = $_; $steps | Where-Object { $_.id -eq $f1 } }) + @($steps | Where-Object { $fl -notcontains $_.id })
foreach ($s in $steps) {
  if (Test-Path "$D\$($s.id)") { continue }
  if (((Get-Date) - $t0).TotalMinutes + $s.est -gt $bud) { Log "$($s.id) deferred: budget"; "deferred"; exit 0 }
  Log "$($s.id) start"; try { & $s.run } catch { Log "$($s.id) error: $($_.Exception.Message)"; "error $($s.id): $($_.Exception.Message)"; exit 1 }; Log "$($s.id) done"; New-Item -ItemType File "$D\$($s.id)" -Force | Out-Null
}
Log "all done"; "all done"
