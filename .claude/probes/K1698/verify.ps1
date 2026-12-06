# K1698 verification (anneal in src): both grids + the 83-seed load census.
pwsh .claude/probes/K1698/grid.ps1 -Set 1 -Out .claude/probes/K1698/out/grid1_anneal.jsonl
pwsh .claude/probes/K1698/grid.ps1 -Set 2 -Out .claude/probes/K1698/out/grid2_anneal.jsonl
pwsh .claude/probes/diag1206/sleepers/run_k372.ps1 -Jobs .claude/probes/K1698/load_jobs.json -Tag k1698_anneal -Par 3
