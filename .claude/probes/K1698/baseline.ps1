# K1698 baseline (master, before the anneal): both grids + the 83-seed load census.
pwsh .claude/probes/K1698/grid.ps1 -Set 1 -Out .claude/probes/K1698/out/grid1_master.jsonl
pwsh .claude/probes/K1698/grid.ps1 -Set 2 -Out .claude/probes/K1698/out/grid2_master.jsonl
pwsh .claude/probes/diag1206/sleepers/run_k372.ps1 -Jobs .claude/probes/K1698/load_jobs.json -Tag k1698_master -Par 2
