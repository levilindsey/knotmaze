# K1632 s1: crop a capture around a device point and scale it (nearest), optional 10 px grid.
#   pwsh crop.ps1 -In gf_b2.png -Out c.png -X 1490 -Y 940 -R 60 [-Scale 6] [-Grid]
param([Parameter(Mandatory)][string]$In, [Parameter(Mandatory)][string]$Out, [int]$X, [int]$Y, [int]$R = 60, [int]$Scale = 6, [switch]$Grid)
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Bitmap]::FromFile((Resolve-Path $In).Path)
$n = 2 * $R
$dst = [System.Drawing.Bitmap]::new($n * $Scale, $n * $Scale)
$g = [System.Drawing.Graphics]::FromImage($dst)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$g.DrawImage($src, [System.Drawing.Rectangle]::new(0, 0, $n * $Scale, $n * $Scale), [System.Drawing.Rectangle]::new($X - $R, $Y - $R, $n, $n), [System.Drawing.GraphicsUnit]::Pixel)
if ($Grid) { $pen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(110, 255, 0, 0), 1); for ($i = 0; $i -le $n; $i += 10) { $g.DrawLine($pen, $i * $Scale, 0, $i * $Scale, $n * $Scale); $g.DrawLine($pen, 0, $i * $Scale, $n * $Scale, $i * $Scale) } }
$dst.Save($Out); $src.Dispose()
"origin ($($X - $R), $($Y - $R)) size $n scale $Scale"
