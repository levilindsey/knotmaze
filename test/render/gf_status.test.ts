import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GF_WHY_MAX,
  formatGfStatus,
  gfRibbonOnlyProgram,
  gfStatus,
  gfStatusLine,
  gfStatusStart,
  nextGfStatus,
  parseGfFault,
  parseGfQuick,
  resetGfStatus,
  setGfStatus,
  type GfStatus,
} from "../../src/render/gpu_field/gf_status";

// K1725 s1: the line the panel and the stamp show under rp=gf, so a person can read why gf is not
// drawing without DevTools. These pin the wording of each state, the clock and that nothing shows
// without rp=gf.

const at = (phase: GfStatus["phase"], since: number, extra: Partial<GfStatus> = {}): GfStatus => ({
  phase,
  since,
  why: "",
  gpu: "",
  ready: 0,
  issued: 0,
  ...extra,
});

describe("formatGfStatus", () => {
  it("says nothing without a status (rp=gf not asked for)", () => {
    expect(formatGfStatus(null, 5000)).toBe("");
  });

  it("names each state, with the seconds since the stretch began", () => {
    expect(formatGfStatus(at("loading", 1000), 3500)).toBe("New renderer: loading, 2 s");
    expect(formatGfStatus(at("compiling", 0), 42_900)).toBe("New renderer: compiling, 42 s");
    expect(formatGfStatus(at("compiling", 0, { ready: 3, issued: 5 }), 1000)).toBe(
      "New renderer: compiling, 1 s (3/5 programs)",
    );
    expect(formatGfStatus(at("waiting", 0), 7000)).toBe("New renderer: ready, waiting for the reveal to end, 7 s");
    expect(formatGfStatus(at("on", 0), 99_000)).toBe("New renderer: on");
  });

  it("gives the reason and the GPU when off", () => {
    expect(formatGfStatus(at("off", 0, { why: "no WebGL2" }), 1)).toBe("New renderer off: no WebGL2");
    expect(formatGfStatus(at("off", 0, { why: "context lost twice", gpu: "ANGLE (Qualcomm, Adreno)" }), 1)).toBe(
      "New renderer off: context lost twice · ANGLE (Qualcomm, Adreno)",
    );
    expect(formatGfStatus(at("off", 0), 1)).toBe("New renderer off: unknown");
  });

  it("keeps a long reason to one capped line", () => {
    const why = `failed (compile: ${"ERROR: 0:12: 'x' : undeclared\n".repeat(40)})`;
    const line = formatGfStatus(at("off", 0, { why }), 1);
    expect(line.includes("\n")).toBe(false);
    expect(line.length).toBe("New renderer off: ".length + GF_WHY_MAX);
    expect(line.endsWith("…")).toBe(true);
  });

  it("never shows negative seconds", () => {
    expect(formatGfStatus(at("compiling", 5000), 1000)).toBe("New renderer: compiling, 0 s");
  });
});

describe("nextGfStatus", () => {
  it("keeps the stretch's start through loading, compiling and waiting", () => {
    let s = nextGfStatus(null, { phase: "loading" }, 100);
    s = nextGfStatus(s, { phase: "compiling", ready: 1, issued: 4 }, 900);
    s = nextGfStatus(s, { phase: "waiting" }, 4000);
    expect(s.since).toBe(100);
    expect(s.ready).toBe(0);
  });

  it("restarts the clock after on or off", () => {
    const on = nextGfStatus(nextGfStatus(null, { phase: "loading" }, 0), { phase: "on" }, 10);
    expect(nextGfStatus(on, { phase: "loading" }, 500).since).toBe(500);
    const off = nextGfStatus(on, { phase: "off", why: "x" }, 20);
    expect(nextGfStatus(off, { phase: "compiling" }, 800).since).toBe(800);
  });
});

describe("the page's status", () => {
  afterEach(() => {
    resetGfStatus();
    vi.useRealTimers();
  });

  it("writes nothing until rp=gf starts it", () => {
    setGfStatus({ phase: "off", why: "no WebGL2" });
    expect(gfStatus()).toBe(null);
    expect(gfStatusLine()).toBe("");
  });

  it("tells its listener each change of the line", () => {
    const lines: string[] = [];
    gfStatusStart((l) => lines.push(l));
    expect(lines).toEqual(["New renderer: loading, 0 s"]);
    setGfStatus({ phase: "compiling" });
    setGfStatus({ phase: "compiling" }); // same line: no call
    setGfStatus({ phase: "off", why: "failed (worker: boom)", gpu: "SwiftShader" });
    expect(lines).toEqual([
      "New renderer: loading, 0 s",
      "New renderer: compiling, 0 s",
      "New renderer off: failed (worker: boom) · SwiftShader",
    ]);
    setGfStatus({ phase: "off", why: "later" }); // the first reason stands until gf tries again
    expect(gfStatusLine()).toBe("New renderer off: failed (worker: boom) · SwiftShader");
  });

  it("ticks the seconds while gf is not drawing, and stops once it draws", () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "performance", "Date"] });
    const lines: string[] = [];
    gfStatusStart((l) => lines.push(l));
    setGfStatus({ phase: "compiling", ready: 0, issued: 2 });
    vi.advanceTimersByTime(2100);
    expect(lines.at(-1)).toMatch(/^New renderer: compiling, 2 s \(0\/2 programs\)$/);
    setGfStatus({ phase: "on" });
    const n = lines.length;
    vi.advanceTimersByTime(5000);
    expect(lines.length).toBe(n);
    expect(lines.at(-1)).toBe("New renderer: on");
  });
});

describe("parseGfFault", () => {
  it("reads gfx= when it names a fault", () => {
    expect(parseGfFault("?4.abc&rp=gf&gfx=compile")).toBe("compile");
    for (const f of ["compile1", "nogl2", "lost", "worker", "load", "load1", "hang", "nokhr"]) expect(parseGfFault(`?gfx=${f}`)).toBe(f);
    expect(parseGfFault("?rp=gf")).toBe(null);
    expect(parseGfFault("?gfx=boom")).toBe(null);
  });

  // K1456 S22: `gfx=quick` rides beside a fault in a comma list
  it("reads the first fault of a comma list", () => {
    expect(parseGfFault("?gfx=quick,nokhr")).toBe("nokhr");
    expect(parseGfFault("?gfx=nokhr,quick")).toBe("nokhr");
    expect(parseGfFault("?gfx=quick")).toBe(null);
  });
});

describe("parseGfQuick", () => {
  it("reads quick alone or in a comma list", () => {
    expect(parseGfQuick("?4.abc&gfx=quick")).toBe(true);
    expect(parseGfQuick("?gfx=quick,nokhr")).toBe(true);
    expect(parseGfQuick("?gfx=nokhr,quick")).toBe(true);
    expect(parseGfQuick("?gfx=nokhr")).toBe(false);
    expect(parseGfQuick("?gfx=quickly")).toBe(false);
    expect(parseGfQuick("?4.abc")).toBe(false);
  });
});

// K1745: the warm-up leaves these out (main.ts, shader_warmup.ts `skip`): today's ribbon layers never draw.
describe("the ribbon programs the warm-up skips", () => {
  it("names today's ribbon-only programs and nothing else", () => {
    const skipped = ["section-rgb", "section-rgb-explore", "section-rgb-root", "section-rgb-explore-root"];
    for (const n of [...skipped, "junction-field", "junction-field-explore", "arm-strip", "arm-strip-explore"]) expect(gfRibbonOnlyProgram(n)).toBe(true);
    for (const n of ["arm-stripx", "batch", "knot-marker", "pluck-blur", "pluck-still", "section-rgbx", "bg-fog"]) {
      expect(gfRibbonOnlyProgram(n)).toBe(false);
    }
  });
});