@(
@{ old = @"
export function createGfApp(ctx: SceneExportCtx, requestFrame: () => void): GfApp {
"@; new = @"
// K1745: `failed(why, gpu, retry)` hears a fallback (frame_loop: one retry of the whole pass where `retry`, else
// the failure card). Without it a fallback only says "off" in the status.
export function createGfApp(
  ctx: SceneExportCtx,
  requestFrame: () => void,
  failed?: (why: string, gpu: string, retry: boolean) => void,
): GfApp {
"@ },
@{ old = @"
  let hidden: Container[] = [];
  // K1369 s2: the renderer whose fillet layer attach() took, and the layer.
  let filletsOff: { r: { filletLayer: Container | null }; layer: Container } | null = null;
  // K1369 s3: the renderer attach() put in lean mode.
  let leanOn: { lean: boolean } | null = null;
"@; new = @"
  // K1369 s2: the renderer whose fillet layer attach() took, and the layer.
  let filletsOff: { r: { filletLayer: Container | null }; layer: Container } | null = null;
"@ },
@{ old = @"
  // K1456: true once gf has taken the screen over from today's renderer (attach() has hidden it);
  // until then today's ribbons draw every frame while gf's programs compile.
  let switched = false;
  // K1456: attach() hides today's ribbons, but the composite's first presentation lags a frame or two
  // (the RenderContainer's first render), so the hide lands only once composites have presented
  // (in after()); until then today's last frame stays under the composite.
  let hidePending = false;
"@; new = @"
  // K1456: true once gf has taken the screen over (attach() added its composite). K1745: today's ribbons never
  // draw (app/scene.ts hides them and makes the renderer lean at construction), so before the switch the
  // threads are simply not drawn; the hold's loader covers that stretch.
  let switched = false;
  // K1456: the composite's first presentation lags a frame or two (the RenderContainer's first render): the
  // hold's loader goes only once composites have presented (after(): markGfPresented).
  let hidePending = false;
"@ },
@{ old = @"
        if (gfFault() === "worker") {
          fallback("failed (worker: forced by gfx=worker)");
          return;
        }
"@; new = @"
        if (gfFault() === "worker") {
          // K1745: a failed worker is not the end of gf: its builds run on main (dropWorker), as for onerror.
          dropWorker("failed (forced by gfx=worker)");
          force = true;
          return;
        }
"@ },
@{ old = @"
        if (d.error !== undefined || !d.T || !d.samples) {
          fallback(``failed (worker channel: `${d.error ?? "no tables"})``);
          return;
        }
"@; new = @"
        if (d.error !== undefined || !d.T || !d.samples) {
          // K1745: builds move to main (dropWorker) rather than gf giving up.
          dropWorker(``failed (worker channel: `${d.error ?? "no tables"})``);
          force = true;
          return;
        }
"@ },
@{ old = @"
      if (d.error !== undefined || !d.T) {
        fallback(``failed (worker: `${d.error ?? "no tables"})``);
        return;
      }
"@; new = @"
      if (d.error !== undefined || !d.T) {
        // K1745: builds move to main (dropWorker) rather than gf giving up.
        dropWorker(``failed (worker: `${d.error ?? "no tables"})``);
        force = true;
        return;
      }
"@ },
@{ old = @"
    const root = r.root;
    hidden = [root.children[0], root.children[1]].filter((c): c is Container => !!c && c.visible);
    for (const c of hidden) c.visible = false;
"@; new = @"
    const root = r.root;
    // K1745: hidden since the renderer's construction (app/scene.ts); kept hidden here for any other caller.
    for (const c of root.children.slice(0, 2)) c.visible = false;
"@ },
@{ old = @"
    // K1369 s3: the renderer's LEAN mode (ribbon_renderer.ts ``lean``) by
    // default. Of update()'s per-crossing gap solve (~8.8 ms of a desktop
    // drag update) gf's gather reads only diagData's x, y (slottedEmergent's
    // dedupe), and it reads none of the base fill meshes (~2.5 ms), which
    // it hides; lean computes only the former and skips both. While a pluck
    // is live the renderer solves in full only the slots on a plucked chain
    // (their footprints and gap ids, what the pluck reads; K1648), and it
    // refreshes before a pick or a pluck, so a pluck looks as it does
    // without lean. ``lean: false``
    // keeps it off for A/Bs; detach() turns it off, and the next update
    // re-solves.
    if (opts().lean !== false) {
      r.lean = true;
      leanOn = r;
    }
"@; new = @"
    // K1369 s3: the renderer's LEAN mode (ribbon_renderer.ts ``lean``). Of update()'s per-crossing gap solve
    // (~8.8 ms of a desktop drag update) gf's gather reads only diagData's x, y (slottedEmergent's dedupe), and
    // it reads none of the base fill meshes (~2.5 ms), which it hides; lean computes only the former and skips
    // both. While a pluck is live the renderer solves in full only the slots on a plucked chain (their
    // footprints and gap ids, what the pluck reads; K1648), and it refreshes before a pick or a pluck, so a
    // pluck looks as it does without lean. K1745: on from the renderer's construction (app/scene.ts), never off.
"@ },
@{ old = @"
    // K1456: un-hide again until the first composites present (see hidePending). K1456 S12: not at a held
    // switch whose ribbon programs the warm-up holds back (gf_status.ts): the loader covers the switch, and a
    // draw of them there would link them cold.
    hidePending = true;
    compositesAtSwitch = stats.composites;
    if (!(gfRibbonsDeferred() && gfAwaitsPresent())) for (const c of hidden) c.visible = true;
  };
  const detach = (): void => {
    switched = false;
    hidePending = false;
    for (const c of hidden) c.visible = true;
    hidden = [];
"@; new = @"
    // K1456: the loader goes once the first composites present (see hidePending). K1745: today's ribbons
    // stay hidden (no un-hide until then: the loader covers the switch).
    hidePending = true;
    compositesAtSwitch = stats.composites;
  };
  // K1745: today's ribbons stay hidden and the renderer stays lean after a detach (a rebuild, a dispose, a
  // retry): nothing but gf ever draws the threads.
  const detach = (): void => {
    switched = false;
    hidePending = false;
"@ },
@{ old = @"
    if (leanOn) {
      leanOn.lean = false;
      leanOn = null;
    }
"@; new = "" },
@{ old = @"
  const fallback = (why: string): void => {
    off = true;
    stats.fallback = why;
    setGfStatus({ phase: "off", why, gpu: gpuName((ctx.app.renderer as unknown as { gl?: unknown }).gl) });
    if (!warned) {
      warned = true;
      console.warn(``K1362 gf: `${why}; rp=gf off``);
    }
    release();
    requestFrame();
  };
"@; new = @"
  // K1745: gf gives up. ``retry``: a failed link or compile, or a throw in a frame: frame_loop starts the pass over
  // once (``failed``) before the failure card; without ``retry`` (no WebGL 2, the loss guard's limit) the card at once.
  const fallback = (why: string, retry = false): void => {
    off = true;
    stats.fallback = why;
    const gpu = gpuName((ctx.app.renderer as unknown as { gl?: unknown }).gl);
    if (!warned) {
      warned = true;
      console.warn(``K1362 gf: `${why}``);
    }
    release();
    if (failed) failed(why, gpu, retry);
    else setGfStatus({ phase: "off", why, gpu });
    requestFrame();
  };
"@ },
@{ old = @"
    if (compileFailed) { fallback(``failed (shader compile: `${compileFailed})``); return true; }
"@; new = @"
    if (compileFailed) { fallback(``failed (shader compile: `${compileFailed})``, true); return true; }
"@ },
@{ old = @"
      fallback(``failed (`${e instanceof Error ? e.message : String(e)})``);
      return;
    } finally {
"@; new = @"
      fallback(``failed (`${e instanceof Error ? e.message : String(e)})``, true);
      return;
    } finally {
"@ },
@{ old = @"
    // K1456: composites have presented since the switch: today's ribbons may go now.
    if (hidePending && stats.composites > compositesAtSwitch + 1) {
      hidePending = false;
      for (const c of hidden) c.visible = false;
      markGfPresented(); // K1732 s1: the hold's loader may go now
"@; new = @"
    // K1456: composites have presented since the switch.
    if (hidePending && stats.composites > compositesAtSwitch + 1) {
      hidePending = false;
      markGfPresented(); // K1732 s1: the hold's loader may go now
"@ }
)

