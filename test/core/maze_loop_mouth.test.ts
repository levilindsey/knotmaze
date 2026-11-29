// K1636 stage 1: a same-strand splice whose two host edges reach ONE crossing
// through turn nodes only closes the mouth of the strand's loop through that
// crossing into a triangle nothing opens later (H1 never cuts a same-strand
// splice); at wide threads the settle squeezes it shut and the bridge, the
// host and the crossing read as one fat thread (Levi, 2026-11-29, maze A_3).
// The plan refuses those splices and moves each picked one to the nearest
// free substitute that keeps the spacing floor, or drops it when none does.
import { describe, it, expect } from "vitest";
import { generateLatticeKnotwork } from "../../src/core/lattice_grower";
import { buildMazePlan, DEFAULT_MAZE_PARAMS } from "../../src/core/maze_plan";
import type { MazeParams, MazePlan } from "../../src/core/maze_plan";
import { applyMazePlan, applyMazeCuts } from "../../src/core/maze_apply";
import { buildWalkGraph } from "../../src/core/walk_graph";
import { planAnchors } from "../../src/core/shapes";
import { parseParams } from "../../src/ui/url_state";
import { NODE_TYPE } from "../../src/core/types";
import type { TangleGraph } from "../../src/core/types";

// Maze A of K1604/K1636 (the wide-thread border look), seed 3 = A_3.
const A_LINK = (seed: string): string => `?${seed}.FGH1HtvQeDjm6e4BII`;

function build(link: string): { pre: TangleGraph; plan: MazePlan; graph: TangleGraph } {
  const p = parseParams(link);
  const gen = { gridSize: p.gridSize, weaveDensity: p.weaveDensity, turnBias: p.turnBias, randSeed: p.seed, shape: p.shape };
  const mp: MazeParams = {
    ...DEFAULT_MAZE_PARAMS,
    branchDensity: p.branchDensity,
    fourWayFraction: p.fourWayFraction,
    deadEndDensity: p.deadEndDensity,
    deadEndLength: p.deadEndLength,
    hCutShare: p.hCutShare,
    exitCorridor: p.exitCorridor,
    exitFlank: p.exitFlank,
    exitTaperRadius: p.exitTaperRadius,
    exitTaperStrength: p.exitTaperStrength,
    entranceClearance: p.entranceClearance,
    exitClearance: p.exitClearance,
    junctionSpacing: p.junctionSpacing,
    ...planAnchors(p.shape, p.gridSize, p.startAnchor, p.exitAnchor),
  };
  const pre = generateLatticeKnotwork(gen);
  const plan = buildMazePlan(pre, mp);
  const graph = generateLatticeKnotwork(gen);
  applyMazeCuts(graph, plan, applyMazePlan(graph, plan));
  return { pre, plan, graph };
}

// The first non-turn node from each end of a strand edge, along its strand.
function apexes(g: TangleGraph, edgeId: string): string[] {
  for (const s of g.strands) {
    const i = s.edgeIds.indexOf(edgeId);
    if (i < 0) continue;
    const n = s.isClosed ? s.nodes.length - 1 : s.nodes.length;
    const out: string[] = [];
    for (const [k0, dir] of [[i, -1], [i + 1, 1]]) {
      let k = k0;
      for (let guard = 0; guard < n; guard++) {
        if (!s.isClosed && (k < 0 || k >= n)) break;
        const id = s.nodes[((k % n) + n) % n];
        if (g.nodes.get(id)!.type !== NODE_TYPE.TURN) {
          out.push(id);
          break;
        }
        k += dir;
      }
    }
    return out;
  }
  throw new Error(`no strand holds ${edgeId}`);
}

function loopMouthApex(g: TangleGraph, s: { edgeA: string; edgeB: string; strandA: number; strandB: number }): string | null {
  if (s.strandA !== s.strandB) return null;
  const b = apexes(g, s.edgeB);
  for (const x of apexes(g, s.edgeA)) {
    if (b.includes(x) && g.nodes.get(x)!.type === NODE_TYPE.CROSSING) return x;
  }
  return null;
}

describe("K1636 loop-mouth splices", () => {
  it("A_3's fat-thread splice is a loop mouth and is no longer planned", () => {
    const { pre, plan } = build(A_LINK("3"));
    // The splice master planned at (4.5, 33.25) | (5.5, 32.5): both host
    // edges reach the self-crossing node_634 through turns only.
    const strand = pre.strands.findIndex((s) => s.edgeIds.includes("edge_853"));
    expect(pre.strands[strand].edgeIds).toContain("edge_867");
    expect(loopMouthApex(pre, { edgeA: "edge_853", edgeB: "edge_867", strandA: strand, strandB: strand })).toBe("node_634");
    const all = [...plan.spanningSplices, ...plan.choiceSplices];
    expect(all.some((s) => [s.edgeA, s.edgeB].sort().join("|") === "edge_853|edge_867")).toBe(false);
    // Master planned 63 choice splices here; its loop mouths moved to
    // substitutes but one, which no free candidate could replace.
    expect(plan.choiceSplices.length).toBe(62);
  });

  it("no planned splice closes a loop mouth, and every maze stays solvable", () => {
    const links = ["3", "4", "5", "6", "7", "8", "9", "a", "b", "c", "d"].map(A_LINK).concat(["?1", "?2", "?11", "?12"]);
    for (const link of links) {
      const { pre, plan, graph } = build(link);
      for (const s of [...plan.spanningSplices, ...plan.choiceSplices]) {
        expect(loopMouthApex(pre, s), `${link} ${s.edgeA}|${s.edgeB}`).toBeNull();
      }
      const walk = buildWalkGraph(graph);
      expect(walk, link).not.toBeNull();
      expect(Number.isFinite(walk!.optimalLength), link).toBe(true);
    }
  });
});
