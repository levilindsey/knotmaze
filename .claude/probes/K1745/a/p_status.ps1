@(
@{ old = @"
  holdDropped = false;
  presented = false;
  ribbonsDeferred = false;
  listeners.length = 0;
"@; new = @"
  presented = false;
  faultsUsed.clear();
  listeners.length = 0;
"@ },
@{ old = @"
/** rp=gf was asked for: the line exists from here ("loading"). ``listen`` hears every change of the line. */
"@; new = @"
/** frame_loop at boot (every page since K1745): the line exists from here ("loading"). ``listen`` hears every
 * change of the line. */
"@ },
@{ old = @"
/** A writer's update; ignored until gfStatusStart (no line without rp=gf). */
"@; new = @"
/** A writer's update; ignored until gfStatusStart. */
"@ },
@{ old = @"
/** The current line, "" without rp=gf. */
"@; new = @"
/** The current line, "" before gfStatusStart. */
"@ },
@{ old = @"
/** The faults ``gfx=`` can force (K1725 s1 step 2). */
export type GfFault = "compile" | "nogl2" | "lost" | "worker" | "load" | "hang";
const FAULTS: readonly GfFault[] = ["compile", "nogl2", "lost", "worker", "load", "hang"];
"@; new = @"
/** The faults ``gfx=`` can force (K1725 s1 step 2). K1745: ``compile1`` and ``load1`` fail the first try only, so
 * the retry that follows can be seen to land. */
export type GfFault = "compile" | "compile1" | "nogl2" | "lost" | "worker" | "load" | "load1" | "hang";
const FAULTS: readonly GfFault[] = ["compile", "compile1", "nogl2", "lost", "worker", "load", "load1", "hang"];
const faultsUsed = new Set<string>();

/** True when this try of ``what`` fails by ``gfx=``: always under ``gfx=<what>``, the first time under ``gfx=<what>1``. */
export function gfFaultHits(what: "compile" | "load"): boolean {
  const f = gfFault();
  if (f === what) return true;
  if (f !== ``$`{what}1`` || faultsUsed.has(what)) return false;
  faultsUsed.add(what);
  return true;
}
"@ },
@{ old = @"
/** The fault the page was loaded with (frame_loop sets it under rp=gf), or null. */
"@; new = @"
/** The fault the page was loaded with (frame_loop sets it at boot), or null. */
"@ }
)
