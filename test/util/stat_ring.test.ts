import { describe, it, expect } from "vitest";
import { statRing } from "../../src/util/stat_ring";

// K1650 s3: the bounded gf telemetry series. Probes read these by absolute
// index (length at a window's start, slice(n0) at its end), so a window
// inside the ring must read exactly as the old ever-growing array did.

const fill = (cap: number, count: number) => {
  const r = statRing(cap);
  const a: number[] = [];
  for (let i = 0; i < count; i++) {
    r.push(i * 1.5);
    a.push(i * 1.5);
  }
  return { r, a };
};

describe("statRing", () => {
  it("reads as the plain array until it fills", () => {
    const { r, a } = fill(8, 6);
    expect(r.length).toBe(6);
    expect(r.slice()).toEqual(a);
    expect(r.slice(2)).toEqual(a.slice(2));
    expect(r.slice(1, 4)).toEqual(a.slice(1, 4));
    expect(r.slice(-2)).toEqual(a.slice(-2));
    expect(r.slice(-3, -1)).toEqual(a.slice(-3, -1));
    expect(r.at(-1)).toBe(a.at(-1));
    expect(r[3]).toBe(a[3]);
    expect([...r]).toEqual(a);
    expect(JSON.stringify(r)).toBe(JSON.stringify(a));
    // Probes are untyped JS: other array methods run on the kept values.
    const asArray = r as unknown as number[];
    expect(asArray.reduce((x, y) => x + y, 0)).toBe(a.reduce((x, y) => x + y, 0));
    expect(asArray.map((x) => x * 2)).toEqual(a.map((x) => x * 2));
    expect(Array.isArray(r)).toBe(true);
  });

  it("keeps the last cap values; length and indices stay absolute", () => {
    const { r, a } = fill(8, 21);
    expect(r.length).toBe(21);
    expect([...r]).toEqual(a.slice(13));
    // A value that left the ring is NaN (a number: GSL-style probes test
    // `typeof v[0] === "number"`); past the end is undefined, as an array.
    expect(r[12]).toBeNaN();
    expect(typeof r[0]).toBe("number");
    expect(r[13]).toBe(a[13]);
    expect(r[20]).toBe(a[20]);
    expect(r[21]).toBeUndefined();
    expect(r.at(-1)).toBe(a[20]);
    expect(r.at(-8)).toBe(a[13]);
    expect(r.at(-9)).toBeNaN();
    expect(12 in r).toBe(false);
    expect(13 in r).toBe(true);
  });

  it("a window opened inside the ring reads exactly", () => {
    const r = statRing(16);
    const a: number[] = [];
    for (let i = 0; i < 40; i++) {
      r.push(i);
      a.push(i);
    }
    const n0 = r.length;
    for (let i = 40; i < 50; i++) {
      r.push(i);
      a.push(i);
    }
    expect(r.slice(n0)).toEqual(a.slice(n0));
    expect(r.slice(n0, n0 + 4)).toEqual(a.slice(n0, n0 + 4));
    // A window longer than the ring returns its kept part only.
    expect(r.slice(10)).toEqual(a.slice(34));
  });

  it("pairs pushed together stay paired (showAt)", () => {
    const r = statRing(6);
    for (let k = 0; k < 10; k++) r.push(k, 100 + k);
    expect(r.length).toBe(20);
    expect([...r]).toEqual([7, 107, 8, 108, 9, 109]);
    let n = 0;
    for (let i = 1; i < r.length; i += 2) if ((r[i] as number) >= 108) n++;
    expect(n).toBe(2);
  });

  it("allocates nothing before the first push and refuses a bad capacity", () => {
    const r = statRing(4);
    expect(r.length).toBe(0);
    expect(r.slice()).toEqual([]);
    expect(r.at(-1)).toBeUndefined();
    expect([...r]).toEqual([]);
    expect(() => statRing(0)).toThrow();
    expect(() => statRing(2.5)).toThrow();
  });
});
