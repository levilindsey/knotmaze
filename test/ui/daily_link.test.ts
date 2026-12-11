import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DAILY_DEF,
  DAILY_EXEMPT_KEYS,
  DAILY_MAX_AHEAD,
  MAZE_PARAM_KEYS,
  applyDailyPrefs,
  dailyParams,
  dailyQuery,
  dailySeed,
  dailyTitle,
  isDailyDesign,
  isDesignParam,
  LOOK_KEYS,
  linkLookActive,
  matchesDesign,
  mazeKey,
  mergeDailyPrefs,
  parseLaunch,
  rolloverDaily,
  sameMaze,
} from "../../src/ui/daily_link";
import {
  ENUM_OPTIONS,
  PARAM_DEFAULTS,
  paramsFromValues,
  parseParams,
} from "../../src/ui/url_state";
import type { UrlParams } from "../../src/ui/url_state";
import { generateLatticeKnotwork } from "../../src/core/lattice_grower";
import { buildMazePlan, DEFAULT_MAZE_PARAMS } from "../../src/core/maze_plan";
import { planAnchors } from "../../src/core/shapes";
import { applyMazePlan, applyMazeCuts } from "../../src/core/maze_apply";
import { buildWalkGraph } from "../../src/core/walk_graph";

afterEach(() => {
  vi.restoreAllMocks();
});

// The walk graph main.ts builds for a design (its rebuild() path).
function walkOf(p: UrlParams) {
  const graph = generateLatticeKnotwork({
    gridSize: p.gridSize,
    weaveDensity: p.weaveDensity,
    turnBias: p.turnBias,
    randSeed: p.seed,
    shape: p.shape,
  });
  const plan = buildMazePlan(graph, {
    ...DEFAULT_MAZE_PARAMS,
    branchDensity: p.branchDensity,
    fourWayFraction: p.fourWayFraction,
    deadEndDensity: p.deadEndDensity,
    deadEndLength: p.deadEndLength,
    hCutShare: p.hCutShare,
    entranceClearance: p.entranceClearance,
    exitClearance: p.exitClearance,
    junctionSpacing: p.junctionSpacing,
    ...planAnchors(p.shape, p.gridSize, p.startAnchor, p.exitAnchor),
  });
  const hueGroup = applyMazePlan(graph, plan);
  applyMazeCuts(graph, plan, hueGroup);
  return buildWalkGraph(graph)!;
}

describe("the daily design", () => {
  it("pins the daily seeds", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => dailySeed(n))).toEqual([
      1470545611, 485302668, 1613290376, 148971763, 229430507, 147565272,
      813041015, 3303307049,
    ]);
    // Distinct for years of dailies.
    const seen = new Set<number>();
    for (let n = 1; n <= 5000; n++) seen.add(dailySeed(n));
    expect(seen.size).toBe(5000);
  });

  // K132: nothing freezes a daily. It is today's defaults on the day's
  // seed, so a default edit moves it (accepted before launch).
  it("is today's defaults on the day's seed", () => {
    for (const n of [1, 2, 77]) {
      expect(dailyParams(n)).toEqual(paramsFromValues(dailySeed(n), PARAM_DEFAULTS));
      expect(dailyParams(n).mazeFabric).toBe(true);
    }
    const D = PARAM_DEFAULTS as unknown as Record<string, unknown>;
    const saved = { ...D };
    try {
      D.gridSize = 9;
      expect(dailyParams(4).gridSize).toBe(9);
    } finally {
      Object.assign(D, saved);
    }
    // What results and attempts record (1 = the frozen DAILY_V1 era).
    expect(DAILY_DEF).toBe(2);
  });

  // GOLDEN: dailies #1-#3 as built today. A failure means a default or the
  // generation code changed and EVERY daily moved: re-freeze, and name what
  // moved in the commit. Re-frozen by K74 (2026-10-13; before:
  // 85.647/200/302, 75.359/194/294, 85.433/194/295). K132 moved none: the
  // frozen DAILY_V1 base differed from today's defaults only in trailLength.
  // Re-frozen by K74 stage 3 (2026-10-16, corridor 24 + away flank:
  // before: 97.106/189/283, 84.020/183/270, 109.737/182/271).
  // Re-frozen by K74 stage 2 (2026-10-14, H1 at share 1: the fused arm cuts
  // move branch points, not their count; before: 86.677/189/283,
  // 68.423/183/270, 103.734/182/271).
  // Re-frozen by K1636 stage 1 (2026-11-29, loop-mouth splices move to a
  // substitute or drop: fewer branch points; before: 122.610/189/283,
  // 66.483/185/273, 122.679/183/273).
  it("builds the same mazes it always has (golden)", () => {
    const golden = [
      { n: 1, optimal: 122.61022842252392, vertices: 185, edges: 277 },
      { n: 2, optimal: 69.19699642352313, vertices: 171, edges: 253 },
      { n: 3, optimal: 129.24216243125665, vertices: 179, edges: 266 },
    ];
    // All three in one comparison, so a failure prints every new value.
    const got = golden.map((g) => {
      const w = walkOf(dailyParams(g.n));
      return {
        n: g.n,
        optimal: w.optimalLength,
        vertices: w.vertices.size,
        edges: w.edges.length,
      };
    });
    expect(got).toEqual(golden);
  });
});

describe("the cartouche and the daily (K115 stage 4a)", () => {
  it("stays empty on a daily; maze identity, never exempt", () => {
    expect(dailyParams(12).cartouche).toBe("");
    expect(MAZE_PARAM_KEYS).toContain("cartouche");
    expect((DAILY_EXEMPT_KEYS as readonly string[]).includes("cartouche")).toBe(
      false
    );
    expect(isDailyDesign({ ...dailyParams(12), cartouche: "knot" }, 12)).toBe(
      false
    );
    expect(
      sameMaze(dailyParams(12), { ...dailyParams(12), cartouche: "knot" })
    ).toBe(false);
    expect(DAILY_DEF).toBe(2);
  });

  it("cartoucheShape: stays empty on a daily; maze identity, never exempt (K115 5b)", () => {
    expect(dailyParams(12).cartoucheShape).toBe("");
    expect(MAZE_PARAM_KEYS).toContain("cartoucheShape");
    expect((DAILY_EXEMPT_KEYS as readonly string[]).includes("cartoucheShape")).toBe(false);
    expect(isDailyDesign({ ...dailyParams(12), cartoucheShape: "star" }, 12)).toBe(false);
    expect(sameMaze(dailyParams(12), { ...dailyParams(12), cartoucheShape: "star" })).toBe(false);
  });

  it("emblem: stays empty on a daily; maze identity, never exempt (K115 5a)", () => {
    expect(dailyParams(12).emblem).toBe("");
    expect(MAZE_PARAM_KEYS).toContain("emblem");
    expect((DAILY_EXEMPT_KEYS as readonly string[]).includes("emblem")).toBe(false);
    expect(isDailyDesign({ ...dailyParams(12), emblem: "star" }, 12)).toBe(false);
    expect(sameMaze(dailyParams(12), { ...dailyParams(12), emblem: "star" })).toBe(false);
  });
});

describe("the daily title (K115 stage 3a)", () => {
  it("derives Daily #N from the day number, and is no link param", () => {
    expect(dailyTitle(1)).toBe("Daily #1");
    expect(dailyTitle(12)).toBe("Daily #12");
    expect(dailyTitle(999)).toBe("Daily #999");
    // Not a UrlParams field: no codec entry, the lists stay untouched.
    expect(dailyParams(12)).not.toHaveProperty("title");
    expect(DAILY_DEF).toBe(2);
  });
});

describe("maze identity", () => {
  it("ignores look, sound, physics and display; not the maze knobs", () => {
    const a = dailyParams(3);
    const look: Partial<UrlParams> = {
      hueShift: 10,
      palette: "ink",
      threadWidth: 0.3,
      soundMode: "none",
      physics: false,
      pathViz: "trail",
      exploration: "fog",
      appearMode: "instant",
    };
    expect(sameMaze(a, { ...a, ...look })).toBe(true);
    // At density 0 (the braided maze) the tail length is inert.
    const off = { ...a, deadEndDensity: 0 };
    expect(sameMaze(off, { ...off, deadEndLength: 33 })).toBe(true);
    const maze: Array<Partial<UrlParams>> = [
      { seed: a.seed + 1 },
      { gridSize: 12 },
      { shape: "heart" },
      { startAnchor: "n" },
      { weaveDensity: 0.5 },
      { branchDensity: 0.5 },
      { deadEndDensity: 0 },
      { deadEndLength: 30 },
      { junctionSpacing: 3 },
      { exitClearance: 2 },
      { mazeFabric: false },
    ];
    for (const m of maze) expect([m, sameMaze(a, { ...a, ...m })]).toEqual([m, false]);
    expect(MAZE_PARAM_KEYS).toContain("seed");
    expect(mazeKey(a)).toBe(mazeKey({ ...a, gridSize: 18.0000000001 }));
  });

  // A new maze-plan knob must join the maze identity too, or changing it
  // would keep calling a different maze "the daily".
  it("covers every maze-plan knob", () => {
    for (const k of Object.keys(DEFAULT_MAZE_PARAMS)) {
      expect(MAZE_PARAM_KEYS as readonly string[]).toContain(k);
    }
  });
});


// A different valid value for any param (the design's own value changed).
function otherValue(key: string, v: unknown): unknown {
  const options = (ENUM_OPTIONS as Record<string, readonly string[] | undefined>)[key];
  if (options) return options.find((o) => o !== v);
  if (typeof v === "boolean") return !v;
  if (typeof v === "number") return v + 0.25;
  // pathColor and the custom background colors (K79).
  if (key === "text") return "Welcome";
  if (key === "cartouche") return "knot";
  if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) {
    return v === "#123456" ? "#654321" : "#123456";
  }
  throw new Error(`no other value for ${key}`);
}

describe("the front door (K56)", () => {
  const today = 10;

  it("opens today's daily at a bare address", () => {
    for (const q of ["", "?"]) {
      expect([q, parseLaunch(q, today)]).toEqual([
        q,
        { params: dailyParams(10), daily: 10, floating: true },
      ]);
    }
  });

  it("reads ?daily as today's, ?daily=<n> as daily n", () => {
    // `?daily` asks for TODAY's daily (floating); a number names a day.
    for (const q of ["?daily", "?daily=", "daily"]) {
      expect([q, parseLaunch(q, today)]).toEqual([
        q,
        { params: dailyParams(10), daily: 10, floating: true },
      ]);
    }
    for (const q of ["?daily=10", "?daily=10."]) {
      expect([q, parseLaunch(q, today)]).toEqual([
        q,
        { params: dailyParams(10), daily: 10, floating: false },
      ]);
    }
    expect(parseLaunch("?daily=3", today)).toEqual({
      params: dailyParams(3),
      daily: 3,
      floating: false,
    });
    // A friend's link from a time zone ahead.
    expect(parseLaunch(`?daily=${today + DAILY_MAX_AHEAD}`, today).daily).toBe(12);
  });

  it("loads today's for a daily number out of range", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const q of ["?daily=0", "?daily=13", "?daily=-2", "?daily=abc", "?daily=1e3", "?daily=%zz"]) {
      const l = parseLaunch(q, today);
      expect([q, l.daily, l.floating]).toEqual([q, today, true]);
    }
  });

  it("treats any other query as an ordinary design", () => {
    for (const q of ["?1471kin", "?1471kin.J", "?s=7&gs=9", "?dailyx", "?am=instant", "?am=instant&daily=3", "?&daily", "?mf=1"]) {
      const l = parseLaunch(q, today, { volume: 0 });
      expect([q, l.daily]).toEqual([q, null]);
      expect([q, l.params.volume]).toEqual([q, parseParams(q).volume]);
    }
    expect(parseLaunch("?1471kin", today).params).toEqual(parseParams("?1471kin"));
  });

  it("writes the bare address for today's, `daily=<n>` otherwise", () => {
    expect(dailyQuery(today, today)).toBe("");
    expect(dailyQuery(9, today)).toBe("daily=9");
    // A numbered daily (not floating) keeps its number even on its day.
    expect(dailyQuery(today)).toBe(`daily=${today}`);
    expect(parseLaunch(`?${dailyQuery(9, today)}`, today)).toEqual({
      params: dailyParams(9),
      daily: 9,
      floating: false,
    });
  });

  // K20's `?daily=<n>.<delta>` look deltas are retired (K132): the day
  // stays, the rest is ignored with one warning.
  it("ignores text after the daily's number, keeping the day", () => {
    const pinned = { params: dailyParams(4), daily: 4, floating: false };
    for (const q of ["?daily=4.@@@", "?daily=4.Y", "?daily=4.IUfTJ4ZJbGRMK"]) {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      expect([q, parseLaunch(q, today)]).toEqual([q, pinned]);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]![0])).toMatch(/after the daily's number/);
      warn.mockRestore();
    }
  });

  it("keeps the daily for preference overrides, leaves it for any other", () => {
    const quiet = parseLaunch("?daily=5&vol=0&cam=follow&fbclid=x", today);
    expect(quiet.daily).toBe(5);
    expect([quiet.params.volume, quiet.params.cameraMode]).toEqual([0, "follow"]);
    // A look or a maze override is an ordinary design: the day's design with
    // that change (probe URLs `?daily&am=instant` included).
    // K76 stage 2c: the thread reveal leaves the daily as the fog does
    // (`xp=threads`, and the legacy `trv=1`).
    for (const q of [
      "?daily=5&am=instant", "?daily=5&hs=40", "?daily=5&gs=8", "?daily&fow=1",
      "?daily=5&xp=threads", "?daily&trv=1", "?daily=5&xp=fog",
    ]) {
      expect([q, parseLaunch(q, today).daily]).toEqual([q, null]);
    }
    const off = parseLaunch("?daily=5&gs=8", today);
    expect(off.params.gridSize).toBe(8);
    expect(off.params.seed).toBe(dailySeed(5));
    expect(sameMaze(parseLaunch("?daily=5&am=instant", today).params, dailyParams(5))).toBe(true);
  });

  it("opens a daily with the stored prefs, which link overrides beat", () => {
    const prefs = { volume: 0.05, soundMode: "none", cameraMode: "follow" };
    for (const q of ["", "?daily", "?daily=6"]) {
      const l = parseLaunch(q, today, prefs);
      expect([q, l.daily !== null, l.params.volume, l.params.soundMode, l.params.cameraMode]).toEqual(
        [q, true, 0.05, "none", "follow"]
      );
    }
    const l = parseLaunch("?daily=6&vol=0.9", today, prefs);
    expect([l.daily, l.params.volume, l.params.soundMode]).toEqual([6, 0.9, "none"]);
  });

  it("re-reads a URLSearchParams-serialized link", () => {
    const url = new URL("https://levi.dev/knotmaze/?daily=6");
    url.searchParams.append("ref", "x");
    expect(parseLaunch(url.search, today).daily).toBe(6);
  });
});

describe("the midnight rollover (K202)", () => {
  const D = 20;

  it("rolls an unstarted floating daily to the new day", () => {
    const launch = parseLaunch("", D);
    expect([launch.daily, launch.floating]).toEqual([D, true]);
    expect(rolloverDaily(launch.daily, launch.floating, D + 1, false)).toBe(D + 1);
    // The new day itself: nothing to roll (and a clock set back stays too).
    expect(rolloverDaily(D + 1, true, D + 1, false)).toBeNull();
    expect(rolloverDaily(D + 1, true, D, false)).toBeNull();
  });

  it("leaves a numbered daily on its named day", () => {
    const launch = parseLaunch(`?daily=${D}`, D);
    expect([launch.daily, launch.floating]).toEqual([D, false]);
    expect(rolloverDaily(launch.daily, launch.floating, D + 1, false)).toBeNull();
  });

  it("leaves a begun floating daily on its day (begun on D, finished D+1)", () => {
    // Begun = the solve clock started / taps non-empty (main.ts reads both).
    expect(rolloverDaily(D, true, D + 1, true)).toBeNull();
  });

  it("leaves a restored floating daily on its day", () => {
    // Restored = attemptDaily is that daily (and its clock/taps read begun).
    expect(rolloverDaily(D, true, D + 1, true)).toBeNull();
  });

  it("leaves a solved floating daily on its day", () => {
    // Solved = clock started (stopped, still started) and taps non-empty.
    expect(rolloverDaily(D, true, D + 1, true)).toBeNull();
  });

  it("leaves an ordinary design alone", () => {
    const launch = parseLaunch("?1471kin", D);
    expect(launch.daily).toBeNull();
    expect(rolloverDaily(launch.daily, launch.floating, D + 1, false)).toBeNull();
    expect(rolloverDaily(null, true, D + 1, false)).toBeNull();
  });
});

describe("the daily design and its exempt preferences (K56)", () => {
  it("pins the exempt set (Levi confirms changes to it)", () => {
    expect([...DAILY_EXEMPT_KEYS]).toEqual([
      "soundMode",
      "pitchSpace",
      "octaves",
      "rootNote",
      "tonicEmphasis",
      "soundSpeed",
      "volume",
      "reverb",
      "brightness",
      "sustain",
      "shimmer",
      "pickPosition",
      "cameraMode",
      "pluckSize",
      "pluckGhost",
      "pluckReach",
      "pluckStyle",
      // K180, with the Touch & feel prefs.
      "pluckWhole",
      "pluckCrossings",
      "pluckGlow",
      // K279, with the Touch & feel prefs.
      "pluckRipple",
      "rippleStrength",
      "rippleAuto",
      "pluckSheen",
      "pluckTug",
      "tugAuto",
      "autoPluckGain",
      "tugLimit",
      "snapBack",
      // K145, proposed with it.
      "hoverGlow",
      // K111 stage 4 (Levi K264: "personal setting").
      "hoverGlowWidth",
      // K298 (Levi: its own length and end fade sliders).
      "hoverGlowLength",
      "hoverGlowFade",
      "hoverColor", // K813
      "pulseColor", // K813
      "pulseWidth", // K813
      "telegraphColor", // K813
      "telegraphWidth", // K813
      "frayColor", // K813
      "frayWidth", // K813
      // K298 (Levi: a slider for the mouse's pick margin, and the choices'
      // ratio to it).
      "pickMargin",
      "touchPickMargin", // K331
      "pickChoiceRatio",
      "physics",
      // K147, proposed with it.
      "settleBudget",
      "loadSettle",
      // K7 stage 3: which thread runs the physics.
      "physicsWorker",
      // K140, proposed with it.
      "confettiAmount",
      "lossAmount",
      // K337: the confetti's shine and foil share, with the amount.
      "confettiShine",
      "foilShare",
      // K336: the side cannons, their amount and streamers, with the rest.
      "confettiCannons",
      "cannonAmount",
      "cannonSpread",
      "streamerShare",
      // K98, proposed with it.
      "markerSize",
      // K558, proposed with it (Call C2): which stroke goes over.
      "penReverse",
      // K552 (Levi: the title thread "a flag ... default to off").
      "dailyTitleThread",
      // K800: the link's look (LOOK_KEYS).
      "background",
      "backgroundIntensity",
      "backgroundSpeed",
      "backgroundScale",
      "backgroundDetail",
      "backgroundFibers",
      "backgroundGrain",
      "backgroundAngle",
      "backgroundColorMode",
      "backgroundBase",
      "backgroundAccent1",
      "backgroundAccent2",
      "backgroundAccent3",
      "threadLook",
      "gap",
      "goldWidth",
      "goldTexture",
      "pathColor",
      "borderWidth",
      "borderColor",
      "goldTextureStrength",
      "loaderSpeed",
      "loaderMove",
      "cornerRoundShare", // K830
      "gapLook", // K1688 s1
      "tightCorners", // K1762 s3
    ]);
    for (const k of DAILY_EXEMPT_KEYS) {
      expect(Object.keys(PARAM_DEFAULTS)).toContain(k);
      // A preference can never change the maze.
      expect(MAZE_PARAM_KEYS as readonly string[]).not.toContain(k);
    }
  });

  it("stays the daily across every preference, and only those", () => {
    const n = 4;
    const base = dailyParams(n);
    expect(isDailyDesign(base, n)).toBe(true);
    const b = base as unknown as Record<string, unknown>;
    const exempt = new Set<string>(DAILY_EXEMPT_KEYS);
    for (const key of ["seed", ...Object.keys(PARAM_DEFAULTS)]) {
      const changed = { ...b, [key]: key === "seed" ? base.seed + 1 : otherValue(key, b[key]) };
      expect([key, isDailyDesign(changed as unknown as UrlParams, n)]).toEqual([key, exempt.has(key)]);
    }
    // Every preference at once still is.
    const all = { ...b };
    for (const k of DAILY_EXEMPT_KEYS) all[k] = otherValue(k, b[k]);
    expect(isDailyDesign(all as unknown as UrlParams, n)).toBe(true);
    // Slider float noise is no change.
    expect(isDailyDesign({ ...base, hueShift: base.hueShift + 1e-9 }, n)).toBe(true);
    // Another day's design is not this day's.
    expect(isDailyDesign(dailyParams(n + 1), n)).toBe(false);
  });

  it("compares an appearance mode, not the values it implies", () => {
    // A future daily on `random`: each load rolls its own three values.
    const roll = (): UrlParams => paramsFromValues(77, { appearMode: "random" });
    const a = roll();
    for (let i = 0; i < 20; i++) expect(matchesDesign(roll(), a)).toBe(true);
    expect(matchesDesign({ ...a, appearMode: "custom" }, a)).toBe(false);
    // A preset: its values are implied.
    const preset = paramsFromValues(77, { appearMode: "trace-rainbow" });
    expect(matchesDesign({ ...preset, appearSpeed: 9 }, preset)).toBe(true);
    // The daily is custom (today's defaults): all three values count.
    expect(isDailyDesign({ ...dailyParams(2), appearSpeed: 3 }, 2)).toBe(false);
  });

  it("applies stored prefs: preferences only, valid values only", () => {
    const base = dailyParams(3);
    const p = applyDailyPrefs(base, {
      volume: 0.2,
      soundMode: "random",
      cameraMode: "sideways", // not an option
      reverb: "loud", // wrong type
      octaves: Number.NaN,
      physics: false,
      hueShift: 12, // not a preference
      seed: 7,
    });
    expect(p).toEqual({ ...base, volume: 0.2, soundMode: "random", physics: false });
    expect(base.volume).toBe(dailyParams(3).volume); // a copy
  });

  it("stores only the preferences the player changes on the daily", () => {
    const n = 3;
    const base = dailyParams(n);
    // Opened with a link's one-off `&vol=0` and stored prefs {snd: none}.
    const opened = { ...base, volume: 0, soundMode: "none" as const };
    const stored = { soundMode: "none", shimmer: 0.9 };
    // The player changes the camera: only that is stored on top.
    const after = { ...opened, cameraMode: "follow" as const };
    expect(mergeDailyPrefs(stored, opened, after, n)).toEqual({
      soundMode: "none",
      shimmer: 0.9,
      cameraMode: "follow",
    });
    // Sound back to the daily's own: dropped (it follows the daily again).
    const back = { ...after, soundMode: base.soundMode };
    expect(mergeDailyPrefs(stored, after, back, n)).toEqual({ shimmer: 0.9 });
    // Non-preferences never land in the prefs.
    expect(mergeDailyPrefs({}, base, { ...base, hueShift: 5 }, n)).toEqual({});
    // Slider float noise is stored at link precision.
    expect(mergeDailyPrefs({}, base, { ...base, volume: 0.1 + 2e-17 + 0.00000000001 }, n)).toEqual({ volume: 0.1 });
  });
});
describe("link looks (K800)", () => {
  it("a daily carrying only looks is still the daily", () => {
    const p = dailyParams(3);
    p.background = "paper";
    p.threadLook = "border";
    p.goldTexture = "pencil";
    expect(isDailyDesign(p, 3)).toBe(true);
    expect(linkLookActive(p)).toBe(true);
    expect(linkLookActive(dailyParams(3))).toBe(false);
  });

  it("names only look params, never maze params", () => {
    for (const k of LOOK_KEYS) {
      expect(MAZE_PARAM_KEYS as readonly string[]).not.toContain(k);
      expect(DAILY_EXEMPT_KEYS as readonly string[]).toContain(k);
    }
  });
});

describe("the design rows (K292)", () => {
  it("marks a design key, not an exempt key, not a non-param key", () => {
    // A design param (rides in the link and the daily's design).
    expect(isDesignParam("gridSize")).toBe(true);
    expect(isDesignParam("clock")).toBe(true);
    // Playback preferences: the player's alone, unmarked.
    expect(isDesignParam("volume")).toBe(false);
    expect(isDesignParam("background")).toBe(false); // a look (LOOK_KEYS)
    // Not params at all: Seed is hand-built in the panel, never a param.
    expect(isDesignParam("seed")).toBe(false);
    expect(isDesignParam("notAParam")).toBe(false);
  });

  it("marks exactly the params minus the exempt set (K292's table)", () => {
    const exempt = new Set<string>(DAILY_EXEMPT_KEYS);
    const expected = Object.keys(PARAM_DEFAULTS)
      .filter((k) => !exempt.has(k))
      .sort();
    const got = Object.keys(PARAM_DEFAULTS)
      .filter((k) => isDesignParam(k))
      .sort();
    expect(got).toEqual(expected);
    // The counted table: 272 params, 84 exempt, 188 to mark (K1040 S4b's
    // fieldBand is a design param, as labelInk is; K1688 s1's gapLook and
    // K1762 s3's tightCorners are looks, so exempt).
    expect([Object.keys(PARAM_DEFAULTS).length, exempt.size, got.length]).toEqual([
      272, 84, 188,
    ]);
    for (const k of DAILY_EXEMPT_KEYS) expect(isDesignParam(k)).toBe(false);
  });
});
