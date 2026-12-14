import { clamp, materials, revise, type CaseDNA, type Structure } from "./dna";
import { dimensions, makeMesh, type CaseMesh } from "./mesh";

export const scenarios = ["Corner impact", "Side impact", "Back impact", "Face-down impact", "Compression"] as const;
export type Scenario = typeof scenarios[number];
export const objectives = ["Protection", "Weight", "Material", "Grip", "Rigidity"] as const;
export type Priorities = Record<typeof objectives[number], number>;
export const balanced: Priorities = { Protection: 0.7, Weight: 0.55, Material: 0.55, Grip: 0.4, Rigidity: 0.65 };

export function evaluate(dna: CaseDNA, mesh: CaseMesh, scenario: Scenario) {
  const { back, wall, corner, edge } = dimensions(dna);
  const s = dna.structure, mass = mesh.volume * materials[dna.material];
  const section = {
    "Corner impact": (wall + corner * 0.84 + edge * 0.16) / 0.049,
    "Side impact": (wall + edge) / 0.042,
    "Back impact": (back + 0.004 * s.ribs + 0.002 * dna.genes.depth) / 0.036,
    "Face-down impact": (wall + edge * 0.6) / 0.038,
    "Compression": (0.64 * (back + 0.007 * s.ribs) + 0.36 * (wall + edge)) / 0.037,
  };
  const protection = clamp(section[scenario] ** 0.75);
  const rigidity = clamp((0.55 * ((back + s.ribs * 0.005) / 0.035) ** 3 + 0.45 * ((wall + edge / 2) / 0.037) ** 3));
  const grip = clamp(0.17 + 0.62 * s.grip + 0.21 * dna.genes.depth);
  return { volume: mesh.volume, mass, thickness: mesh.minWall, protection, rigidity, grip,
    score: 100 * (0.67 * protection + 0.23 * rigidity + 0.10 * grip) };
}
export type Evaluation = ReturnType<typeof evaluate>;
export type Result = { before: CaseDNA; after: CaseDNA; initial: Evaluation; updated: Evaluation; scenario: Scenario; iterations: number; priorities: Priorities };

export function stressAt(dna: CaseDNA, scenario: Scenario, x: number, y: number, z: number) {
  const { wall, back, corner, edge } = dimensions(dna);
  const u = clamp(Math.abs(x) / 0.39), v = clamp(Math.abs(y) / 0.77);
  const backSide = clamp((z - 0.03) / 0.09), outer = Math.max(u, v);
  // A load kernel gives relative demand; larger local cross-sections reduce the index.
  switch (scenario) {
    case "Corner impact": return clamp((0.17 + 0.83 * (u * v) ** 3) * 0.026 / (wall + corner * (u * v) ** 2));
    case "Side impact": return clamp((0.12 + 0.88 * u ** 4 * (1 - 0.46 * v)) * 0.032 / (wall + edge));
    case "Back impact": return clamp((0.14 + 0.86 * Math.exp(-2.2 * (u*u + v*v)) * backSide) * 0.024 / (back + dna.structure.ribs * 0.005));
    case "Face-down impact": return clamp((0.07 + 0.93 * outer ** 6 * (1 - backSide)) * 0.030 / (wall + edge * 0.6));
    case "Compression": return clamp((0.12 + 0.85 * (1 - v ** 2) * (0.6 + 0.4 * u)) * 0.025 / (0.6 * back + 0.4 * wall + 0.004 * dna.structure.ribs));
  }
}
export function optimize(base: CaseDNA, scenario: Scenario, priorities: Priorities): Result {
  const initial = evaluate(base, makeMesh(base), scenario);
  const objective = (e: Evaluation) => e.protection * priorities.Protection + e.rigidity * priorities.Rigidity +
    e.grip * priorities.Grip - (e.mass / initial.mass) * priorities.Weight - (e.volume / initial.volume) * priorities.Material;
  let current = base, currentScore = objective(evaluate(base, makeMesh(base, "draft"), scenario)), iterations = 0;
  const variables: (keyof Structure)[] = ["wall", "back", "corner", "edge", "ribs", "grip", "camera"];
  // Coordinate search. Each candidate is a regenerated solid and scored against the same baseline.
  for (const step of [0.24, 0.12]) {
    for (const gene of variables) {
      const origin = current;
      for (const sign of [-1, 1]) {
        const value = clamp(origin.structure[gene] + step * sign);
        if (value === origin.structure[gene]) continue;
        const candidate = revise(origin, { structure: { ...origin.structure, [gene]: value } });
        const mesh = makeMesh(candidate, "draft");
        iterations++;
        if (mesh.issues.length) continue;
        const result = evaluate(candidate, mesh, scenario);
        const score = objective(result);
        if (score > currentScore + 0.00001) { current = candidate; currentScore = score; }
      }
    }
  }
  const finalMesh = makeMesh(current);
  let currentEval = evaluate(current, finalMesh, scenario);
  if (finalMesh.issues.length || objective(currentEval) < objective(initial)) { current = base; currentEval = initial; }
  return { before: base, after: current, initial, updated: currentEval, scenario, iterations, priorities: { ...priorities } };
}
