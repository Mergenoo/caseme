import { createDNA, revise, type CaseDNA } from "./dna";
import { designLabPath } from "./navigation";

type PatternPreset = {
  slug: string;
  name: string;
  description: string;
  surface: "Mineral" | "Chalk" | "Slate";
  seed: number;
  genes: CaseDNA["genes"];
};

export const patternPresets = [
  {
    slug: "tidal-flow",
    name: "Tidal Flow",
    description: "Broad, curved ridges with a soft sage finish.",
    surface: "Mineral",
    seed: 184275,
    genes: { family: "Contours", density: 0.46, symmetry: 0.14, curvature: 0.8, depth: 0.71, complexity: 0.15, branching: 0.4, rotation: 0.26 },
  },
  {
    slug: "cellular-stone",
    name: "Cellular Stone",
    description: "An irregular network of raised cells in warm ivory.",
    surface: "Chalk",
    seed: 38062,
    genes: { family: "Voronoi", density: 0.38, symmetry: 0.03, curvature: 0.3, depth: 0.74, complexity: 0.72, branching: 0.3, rotation: 0.48 },
  },
  {
    slug: "echo-rings",
    name: "Echo Rings",
    description: "Concentric relief rings with a slate finish.",
    surface: "Slate",
    seed: 720131,
    genes: { family: "Ripples", density: 0.42, symmetry: 0.12, curvature: 0.16, depth: 0.65, complexity: 0.31, branching: 0.3, rotation: 0.42 },
  },
] as const satisfies readonly PatternPreset[];

export type LabPreset = typeof patternPresets[number];

export function getLabPreset(slug: unknown) {
  return patternPresets.find((preset) => preset.slug === slug);
}

export function presetHref(preset: LabPreset) {
  return `${designLabPath}?starter=${preset.slug}`;
}

export function presetDNA(preset: LabPreset) {
  return revise(createDNA("iphone16pro", preset.seed), { genes: preset.genes });
}
