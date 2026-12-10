@(
@{ old = @"
import { gfDefersRibbons, gfReleasesRibbons, gfRibbonOnlyProgram } from "./render/gpu_field/gf_status";
"@; new = @"
import { gfRibbonOnlyProgram } from "./render/gpu_field/gf_status";
"@ },
@{ old = @"
  // K1456 S12: under rp=gf on Direct3D, today's ribbon programs wait for gf's first picture (gf_status.ts).
  const warmDefer =
    new URLSearchParams(location.search).get("rp") === "gf" &&
    gfDefersRibbons((app.renderer as unknown as { gl?: unknown }).gl)
      ? { defer: { name: gfRibbonOnlyProgram, release: gfReleasesRibbons } }
      : {};
"@; new = @"
  // K1745: today's ribbon layers never draw (gf draws the threads), so their programs are not warmed at all
  // (gf_status.ts gfRibbonOnlyProgram).
  const warmDefer = { skip: gfRibbonOnlyProgram };
"@ }
)
