import { PHONES } from "../catalog";
import type { PhoneModelId } from "../types";

export const families = ["Contours", "Voronoi", "Branches", "Weave", "Gyroid", "Ripples"] as const;
export const soundModes = ["Waveform", "Frequency", "Rhythm", "Organic"] as const;
export const compositions = ["Duo", "Trio", "Group", "Puzzle", "Landscape"] as const;
export const scalarGenes = ["density", "symmetry", "curvature", "depth", "complexity", "branching", "rotation"] as const;
export const geneNames = ["family", ...scalarGenes] as const;
export type Gene = typeof geneNames[number];
export const materials = { TPU: 1.21, PLA: 1.24, PETG: 1.27 } as const;
export type Material = keyof typeof materials;
export type Source = { id: string; x: number; y: number; kind: "path" | "node" | "ring" | "ridge"; weight: number };
export type AudioLayer = {
  mode: typeof soundModes[number]; wave: number[]; bands: number[]; beats: number[];
  bass: number; tempo: number; range: number; centroid: number; dominant: number;
  intensity: number; density: number; depth: number; smoothing: number; symmetry: number; direction: number;
};
export type GroupLayer = {
  mode: typeof compositions[number]; seed: number; x: number; y: number; width: number; height: number; angle: number;
};
export type Structure = { wall: number; back: number; corner: number; edge: number; ribs: number; camera: number; grip: number };
export type CaseDNA = {
  dnaVersion: 1; generatorVersion: "mecase-solid-1"; id: string; seed: number; phoneModel: PhoneModelId;
  generation: number; parents: string[]; mutations: Gene[]; inherited: Partial<Record<Gene, string>>;
  genes: { family: typeof families[number] } & Record<typeof scalarGenes[number], number>;
  life: Source[]; audio?: AudioLayer; group?: GroupLayer; structure: Structure; material: Material;
};

export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function designId(dna: Omit<CaseDNA, "id"> | CaseDNA) {
  const { id: _id, ...recipe } = dna as CaseDNA;
  return "MC-" + hash(JSON.stringify(recipe)).toString(16).toUpperCase().padStart(8, "0");
}
export const revise = (dna: CaseDNA, update: Partial<CaseDNA>): CaseDNA => {
  const recipe = { ...dna, ...update };
  return { ...recipe, id: designId(recipe) };
};
export function createDNA(phoneModel: PhoneModelId = "iphone16pro", seed = 184275, index = 0): CaseDNA {
  const random = rng(seed);
  const values = Object.fromEntries(scalarGenes.map((gene) => [gene, 0.18 + random() * 0.68])) as Record<typeof scalarGenes[number], number>;
  return revise({
    dnaVersion: 1, generatorVersion: "mecase-solid-1", id: "", seed, phoneModel,
    generation: 1, parents: [], mutations: [], inherited: {},
    genes: { ...values, family: families[index % families.length], rotation: 0.13 + random() * 0.26 },
    life: [], structure: { wall: 0.44, back: 0.45, corner: 0.35, edge: 0.22, ribs: 0, camera: 0, grip: 0 }, material: "TPU",
  }, {});
}
export function population(base: CaseDNA, seed: number) {
  return families.map((_, i) => {
    const fresh = createDNA(base.phoneModel, hash(seed + "/" + i), i);
    return revise(fresh, { life: base.life, audio: base.audio, group: base.group, structure: base.structure, material: base.material });
  });
}
export function breed(a: CaseDNA, b: CaseDNA, seed: number, strength: number, locks: Gene[]) {
  if (a.id === b.id) throw new Error("Choose two different parents.");
  if (a.phoneModel !== b.phoneModel) throw new Error("Use parents with the same phone model to preserve the fitted shell.");
  if (a.group || b.group) throw new Error("Connected sets use a fixed shared layout. Detach the composition before breeding.");
  if (a.audio && b.audio && JSON.stringify(a.audio) !== JSON.stringify(b.audio)) {
    throw new Error("The parents have different sound layers. Clear one track in Sound Lab before breeding.");
  }
  const life = [...new Map([...a.life, ...b.life].map((source) => [source.id, source])).values()];
  if (life.length > 32) throw new Error("These parents combine more than 32 life motifs. Select fewer events before breeding.");
  const random = rng(seed);
  return families.map(() => {
    const locked = (gene: Gene) => locks.includes(gene);
    const inherited: CaseDNA["inherited"] = {};
    const mutations: Gene[] = [];
    const childGenes = { ...a.genes };
    const familyParent = locked("family") || random() < 0.5 ? a : b;
    childGenes.family = familyParent.genes.family;
    inherited.family = familyParent.id;
    if (!locked("family") && random() < strength * 0.28) {
      childGenes.family = families[(families.indexOf(childGenes.family) + 1 + Math.floor(random() * (families.length - 1))) % families.length];
      mutations.push("family");
    }
    for (const gene of scalarGenes) {
      const mix = locked(gene) ? 0 : random();
      const delta = locked(gene) || random() > 0.65 ? 0 : (random() - 0.5) * strength * 0.8;
      const inheritedValue = a.genes[gene] * (1 - mix) + b.genes[gene] * mix;
      childGenes[gene] = clamp(inheritedValue + delta);
      if (childGenes[gene] !== inheritedValue) mutations.push(gene);
      inherited[gene] = mix === 0 ? a.id : `${a.id} + ${b.id} (${Math.round(mix * 100)}% second)`;
    }
    return revise(a, {
      seed: Math.floor(random() * 4294967296), generation: Math.max(a.generation, b.generation) + 1,
      parents: [a.id, b.id], genes: childGenes, inherited, mutations, audio: a.audio ?? b.audio,
      life,
    });
  });
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const only = (value: Record<string, unknown>, fields: readonly string[]) =>
  Object.keys(value).every((key) => fields.includes(key));
const num = (v: unknown, min = 0, max = 1): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => num(v, min, max) && Number.isInteger(v);
const enumeration = (items: readonly string[], v: unknown) => typeof v === "string" && items.includes(v);
const id = (v: unknown) => typeof v === "string" && /^MC-[0-9A-F]{8}$/.test(v);
const array = (v: unknown, max: number, check: (item: unknown) => boolean) =>
  Array.isArray(v) && v.length <= max && v.every(check);
const vector = (v: unknown, length: number, min = 0) =>
  Array.isArray(v) && v.length === length && v.every((item) => num(item, min));

export function readDNA(v: unknown): CaseDNA {
  if (!record(v) || v.dnaVersion !== 1 || v.generatorVersion !== "mecase-solid-1") {
    throw new Error("Unsupported Case DNA or generator version.");
  }
  const { genes, structure, life, audio, group, inherited } = v;
  if (!only(v, ["dnaVersion","generatorVersion","id","seed","phoneModel","generation","parents","mutations","inherited","genes","life","audio","group","structure","material"]) ||
      !id(v.id) || !integer(v.seed, 0, 4294967295) || !integer(v.generation, 1, 100000) ||
      !PHONES.some(({ id }) => id === v.phoneModel) || !enumeration(Object.keys(materials), v.material) ||
      !array(v.parents, 2, id) || !array(v.mutations, 8, (g) => enumeration(geneNames, g)) ||
      !record(inherited) || !Object.entries(inherited).every(([g, value]) => enumeration(geneNames, g) &&
        typeof value === "string" && /^MC-[0-9A-F]{8}( \+ MC-[0-9A-F]{8} \(\d{1,3}% second\))?$/.test(value)) ||
      !record(genes) || !only(genes, geneNames) || !enumeration(families, genes.family) || !scalarGenes.every((g) => num(genes[g])) ||
      !record(structure) || Object.keys(structure).length !== 7 || !["wall","back","corner","edge","ribs","camera","grip"].every((k) => num(structure[k])) ||
      !array(life, 32, (item) => record(item) && only(item, ["id","x","y","kind","weight"]) && typeof item.id === "string" && /^[0-9a-f]{1,8}$/.test(item.id) &&
        num(item.x) && num(item.y) && num(item.weight) && enumeration(["path","node","ring","ridge"], item.kind))) {
    throw new Error("Malformed Case DNA or out-of-range parameters.");
  }
  if (audio !== undefined && (!record(audio) || !only(audio, ["mode","wave","bands","beats","bass","tempo","range","centroid","dominant","intensity","density","depth","smoothing","symmetry","direction"]) || !enumeration(soundModes, audio.mode) ||
    !vector(audio.wave, 48, -1) || !vector(audio.bands, 12) || !array(audio.beats, 24, num01) ||
    !["bass","range","intensity","density","depth","smoothing","symmetry","direction"].every((k) => num(audio[k])) ||
    !num(audio.tempo, 0, 240) || !num(audio.centroid, 0, 100000) || !num(audio.dominant, 0, 100000))) {
    throw new Error("Malformed sound layer.");
  }
  if (group !== undefined && (!record(group) || !only(group, ["mode","seed","x","y","width","height","angle"]) || !enumeration(compositions, group.mode) ||
      !integer(group.seed, 0, 4294967295) || !num(group.x, -20, 20) || !num(group.y, -20, 20) ||
      !num(group.width, 0.6, 1) || !num(group.height, 1.4, 1.8) || !num(group.angle, 0, Math.PI * 2))) {
    throw new Error("Malformed connected composition.");
  }
  const recipe = v as unknown as CaseDNA;
  if (designId(recipe) !== recipe.id) throw new Error("Case DNA checksum failed. Export a fresh copy from the studio.");
  return recipe;
}
const num01 = (n: unknown) => num(n);
