# K1643 s3: cap16 A_4 captures - floor (master twice) then candidate. Call under scripts/perf_lock.ps1.
$pinRoot = Join-Path $PWD ".claude\probes\K1604\s16\out"
& pwsh -NoProfile -File .claude\probes\K1604\s16\cap16.ps1 -Port 5841 -Tag s3mm1 -Mazes A_4 -PinFrom mst28 -PinRoot $pinRoot -HashFrom none
& pwsh -NoProfile -File .claude\probes\K1604\s16\cap16.ps1 -Port 5841 -Tag s3mm2 -Mazes A_4 -PinFrom mst28 -PinRoot $pinRoot -HashFrom none
& pwsh -NoProfile -File .claude\probes\K1604\s16\cap16.ps1 -Port 5842 -Tag s3yy -Mazes A_4 -PinFrom mst28 -PinRoot $pinRoot -HashFrom none
