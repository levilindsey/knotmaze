# K1456 S23: the sheets from captures already on disk (no browser). Per maze: blobs of mine's quick vs full (lum > 40
# and > 120), then x4 sheets S22 | mine | full for each kind (junction, crossing, end) at the places S22's quick
# differed most (s22worst) and at the places mine differs most (mineworst), and the whole-maze quick | full pair.
#   & .\sheets23.ps1 -Mine mine5 -Tag z [-N 12]
param([string]$Mine = 'mine5', [string]$Tag = 'z', [int]$N = 12, [string]$Links = 'A_4,daily,L,D_1')
$S = $PSScriptRoot; $O = "$S\out"; $sh = "$O\sheets"; New-Item -ItemType Directory $sh -Force | Out-Null
$py = "$S\diff23.py"
# S22's quick and full (master f9d47b45e, gfx=quick held then swapped) and its blobs against full with places
$s22 = @{ A_4 = "$S\..\s22\out\s23_master"; daily = "$S\..\s22\out\s23_master"; L = "$S\..\s22\out\s23_master"; D_1 = "$O\master2" }
$s22b = @{ A_4 = 'A_4_blobs40.json'; daily = 'daily_blobs40.json'; L = 'L_blobs.json'; D_1 = 'D_1_blobs.json' }
foreach ($l in ($Links -split ',')) {
  $mp = "$O\$Mine\${l}_${Tag}_pre.png"; $mf = "$O\$Mine\${l}_${Tag}_full.png"
  if (-not (Test-Path $mp)) { "MISSING $mp"; continue }
  $sp = "$($s22[$l])\${l}_q_pre.png"
  foreach ($thr in 40, 120) { python $py blobs $mp $mf "$O\$Mine\${l}_${Tag}_places.json" $thr "$O\$Mine\${l}_blobs$thr.json" | Select-Object -First 1 }
  python $py pair "$sh\${l}_pair_quick_full.png" $mp $mf
  # a sample: 8 places of each kind spread evenly over the maze's place list, differing or not (pseudo blobs)
  $P = Get-Content "$O\$Mine\${l}_${Tag}_places.json" -Raw | ConvertFrom-Json; $smp = @()
  $J = @($P.pois | Where-Object { $_.name -like 'j*' }); $T = @($P.pois | Where-Object { $_.name -like 't*' }); $X = @($P.crossings)
  foreach ($kv in @(@('junction', $J), @('end', $T), @('crossing', $X))) {
    $arr = $kv[1]; $n8 = [Math]::Min(8, $arr.Count)
    for ($i = 0; $i -lt $n8; $i++) {
      $e = $arr[[int][Math]::Floor(($i + 0.5) * $arr.Count / $n8)]
      if ($kv[0] -eq 'crossing') { $at = $e; $nm = "x$([int][Math]::Floor(($i + 0.5) * $arr.Count / $n8))" } else { $at = $e.at; $nm = $e.name }
      $smp += [pscustomobject]@{ id = $smp.Count; cx = [int][Math]::Round($at[0]); cy = [int][Math]::Round($at[1]); px = 0; kind = $kv[0]; near = $nm }
    }
  }
  ConvertTo-Json -InputObject $smp -Depth 3 | Set-Content -Path "$O\$Mine\${l}_sample.json" -Encoding ascii
  foreach ($k in 'junction', 'crossing', 'end') {
    python $py sheet "$sh\${l}_${k}_s22worst.png" "$($s22[$l])\$($s22b[$l])" $k $N "S22=$sp" "S23=$mp" "full=$mf"
    python $py sheet "$sh\${l}_${k}_mineworst.png" "$O\$Mine\${l}_blobs40.json" $k $N "S22=$sp" "S23=$mp" "full=$mf"
    python $py sheet "$sh\${l}_${k}_sample.png" "$O\$Mine\${l}_sample.json" $k 8 "S22=$sp" "S23=$mp" "full=$mf"
  }
}
exit 0
