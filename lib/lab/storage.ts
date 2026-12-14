import { createDNA, population, readDNA, type CaseDNA } from "./dna";
import type { LifeEvent } from "./layers";
import type { Result } from "./physics";

export type Version = { dna: CaseDNA; created: string };
export type LabState = {
  version: 1; current: CaseDNA; populations: CaseDNA[][]; favorites: CaseDNA[];
  timeline: Version[]; events: LifeEvent[]; group: CaseDNA[]; results: Result[]; salt: string;
};
export const STORAGE_KEY = "mecase:generative-lab:v1";
export const initial = createDNA();
export const emptyLab: LabState = {
  version: 1, current: initial, populations: [population(initial, 32)], favorites: [], timeline: [],
  events: [], group: [], results: [], salt: "",
};
export function readLab(raw: string | null): LabState {
  if (!raw) return { ...emptyLab, salt: crypto.randomUUID() };
  const parsed = JSON.parse(raw);
  if (parsed.version !== 1 || typeof parsed.salt !== "string") throw new Error("Invalid lab storage.");
  return {
    ...parsed, current: readDNA(parsed.current),
    populations: parsed.populations.map((group: unknown[]) => group.map(readDNA)),
    favorites: parsed.favorites.map(readDNA),
    timeline: parsed.timeline.map((row: Version) => ({ created: row.created, dna: readDNA(row.dna) })),
    group: parsed.group.map(readDNA),
    results: parsed.results.map((result: Result) => ({ ...result, before: readDNA(result.before), after: readDNA(result.after) })),
  };
}
