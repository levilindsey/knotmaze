// K1650 s3: a bounded telemetry series that reads like the growing array
// it replaces. gf's per-pass probe stats (__knotGf.stats.cpuPassMs, .px,
// .showMs, .showAt and __knotGf.gpuMs, .emptyMs) were plain arrays pushed
// once a pass and never trimmed: 8 B a pass each, the whole of main's
// post-GC heap growth on a still page.
//
// Probes read those arrays by ABSOLUTE index: they note `length` when a
// window opens and `slice(n0)` when it closes, index pairs (showAt), take
// `at(-1)`, or count `length`. A ring keeps those reads exact for any
// window inside its last `cap` values: `length` counts every value ever
// pushed, an index, `at` and `slice` address that count, and a value that
// has left the ring reads as NaN (still a number, so a probe's
// `typeof v[0] === "number"` test keeps recognising the series, and any
// comparison with it is false); `slice` returns only the kept part of its
// range. Iteration, spread, `toJSON` and the other array methods see the
// kept values, in order. `Array.isArray` is true (the proxy's target is an
// array). The values live in a Float64Array allocated on the first push, so
// a page that never pushes pays nothing.

export interface StatRing {
  /** Values ever pushed (not the number kept). */
  readonly length: number;
  /** Absolute index; NaN once the value has left the ring, undefined past the end. */
  readonly [index: number]: number | undefined;
  push(...v: number[]): number;
  /** Absolute indices, negative ones from `length`, as Array.slice; only kept values. */
  slice(start?: number, end?: number): number[];
  at(i: number): number | undefined;
  [Symbol.iterator](): IterableIterator<number>;
  toJSON(): number[];
}

const INDEX = /^(?:0|[1-9]\d*)$/;

export function statRing(cap: number): StatRing {
  if (!(Number.isInteger(cap) && cap > 0)) throw new Error(`statRing: bad capacity ${cap}`);
  let buf: Float64Array | null = null;
  let n = 0;
  const first = (): number => Math.max(0, n - cap);
  const get = (i: number): number | undefined => (i < 0 || i >= n ? undefined : i < first() ? NaN : buf![i % cap]);
  const range = (a: number, b: number): number[] => {
    const out: number[] = [];
    for (let i = Math.max(a, first()); i < b; i++) out.push(buf![i % cap]);
    return out;
  };
  const kept = (): number[] => range(first(), n);
  const rel = (x: number | undefined, dflt: number): number => {
    if (x === undefined) return dflt;
    const t = Math.trunc(x) || 0;
    return t < 0 ? Math.max(0, n + t) : Math.min(t, n);
  };
  const own: Record<PropertyKey, unknown> = {
    push(...v: number[]): number {
      buf ??= new Float64Array(cap);
      for (const x of v) buf[n++ % cap] = x;
      return n;
    },
    slice(start?: number, end?: number): number[] {
      return range(rel(start, 0), rel(end, n));
    },
    at(i: number): number | undefined {
      const t = Math.trunc(i) || 0;
      return get(t < 0 ? n + t : t);
    },
    [Symbol.iterator](): IterableIterator<number> {
      return kept()[Symbol.iterator]();
    },
    toJSON: kept,
  };
  return new Proxy([] as number[], {
    get(target, key, recv) {
      if (key === "length") return n;
      if (typeof key === "string" && INDEX.test(key)) return get(Number(key));
      if (Object.hasOwn(own, key)) return own[key];
      const f: unknown = key === "constructor" ? undefined : Reflect.get(Array.prototype, key);
      if (typeof f === "function") return (...args: unknown[]) => (f as (...a: unknown[]) => unknown).apply(kept(), args);
      return Reflect.get(target, key, recv);
    },
    has(target, key) {
      if (typeof key === "string" && INDEX.test(key)) return Number(key) >= first() && Number(key) < n;
      return key === "length" || Object.hasOwn(own, key) || Reflect.has(target, key);
    },
  }) as unknown as StatRing;
}
