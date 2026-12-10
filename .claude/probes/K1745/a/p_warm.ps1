@(
@{ old = @"
// Start the warm-up on the app's renderer: wave 1 now, wave 2 when main
// asks. No WebGL (or a WebGPU renderer) means nothing to warm. ``defer``
// (K1456 S12) holds the wave-1 programs it names back until its release
// (deferGroup).
"@; new = @"
// Start the warm-up on the app's renderer: wave 1 now, wave 2 when main
// asks. No WebGL (or a WebGPU renderer) means nothing to warm. ``skip``
// (K1745) leaves the programs it names out of both waves and out of the
// link check's registry, so a cold link of one is named. ``defer``
// (K1456 S12) holds the wave-1 programs it names back until its release
// (deferGroup; unused since K1745).
"@ },
@{ old = @"
    checkLinks?: boolean;
    defer?: { name: (name: string) => boolean; release: () => boolean };
  } = {}
"@; new = @"
    checkLinks?: boolean;
    skip?: (name: string) => boolean;
    defer?: { name: (name: string) => boolean; release: () => boolean };
  } = {}
"@ },
@{ old = @"
  const wave1 = wave1Sources(ctx);
  let wave2: WarmSource[] | null = null;
  const wave2Of = () => (wave2 ??= wave2Sources(ctx));
"@; new = @"
  const skip = opts.skip;
  const kept = (list: WarmSource[]): WarmSource[] => (skip ? list.filter((s) => !skip(s.name)) : list);
  const wave1 = kept(wave1Sources(ctx));
  let wave2: WarmSource[] | null = null;
  const wave2Of = () => (wave2 ??= kept(wave2Sources(ctx)));
"@ }
)
