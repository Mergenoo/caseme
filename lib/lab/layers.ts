import { PHONES, CASE_TYPES } from "../catalog";
import { caseProfile } from "../caseProfile";
import { clamp, hash, revise, rng, type CaseDNA, type Source, type GroupLayer, type AudioLayer } from "./dna";
import type { PhoneModelId } from "../types";

export const eventKinds = ["Walking", "Place", "Date", "Milestone", "Mood", "Memory", "Activity", "Travel"] as const;
export type LifeEvent = { key: string; kind: typeof eventKinds[number]; label: string; date: string; amount: number; enabled: boolean };
export function parseEvents(input: unknown): LifeEvent[] {
  if (!Array.isArray(input) || input.length > 32) throw new Error("Import a JSON array of up to 32 events.");
  return input.map((v, i) => {
    if (!v || !eventKinds.includes(v.kind) || typeof v.label !== "string" || !v.label.trim() || v.label.length > 120 ||
      typeof v.date !== "string" || (v.date && !/^\d{4}-\d{2}-\d{2}$/.test(v.date)) ||
      typeof v.amount !== "number" || !Number.isFinite(v.amount) || v.amount < 0 || v.amount > 1000) {
      throw new Error(`Check the kind, label, date and amount for event ${i + 1}.`);
    }
    return { key: crypto.randomUUID(), kind: v.kind, label: v.label, date: v.date, amount: v.amount, enabled: v.enabled !== false };
  });
}
export function lifeLayer(events: LifeEvent[], scale: number, salt: string): Source[] {
  const kinds = { Walking: "path", Travel: "path", Place: "node", Date: "ring", Milestone: "ridge", Mood: "ring", Memory: "ridge", Activity: "path" } as const;
  return events.filter((event) => event.enabled).map((event) => {
    const seed = hash(JSON.stringify([salt, event.kind, event.label, event.date, event.amount]));
    const random = rng(seed);
    const amount = event.kind === "Walking" ? clamp(event.amount / 45, 0.1) : event.kind === "Mood" ? clamp(event.amount / 10, 0.1) : 0.72;
    return { id: seed.toString(16), x: 0.12 + random() * 0.76, y: 0.13 + random() * 0.69,
      kind: kinds[event.kind], weight: clamp(amount * scale) };
  }).slice(0, 32);
}

export type Member = { phone: PhoneModelId; rotation: 0 | 180 };
export function connected(base: CaseDNA, mode: GroupLayer["mode"], members: Member[], layout: "row" | "grid", seed: number) {
  const cols = layout === "row" ? members.length : Math.ceil(Math.sqrt(members.length));
  const rows = Math.ceil(members.length / cols);
  const profiles = members.map(({ phone }) => caseProfile(PHONES.find((p) => p.id === phone)!, CASE_TYPES[0]));
  // Sampling uses nominal outer bounds. The physical preview leaves a small display gap.
  const widths = Array.from({ length: cols }, (_, i) => Math.max(...profiles.filter((_, j) => j % cols === i).map((p) => p.width)));
  const heights = Array.from({ length: rows }, (_, i) => Math.max(...profiles.slice(i * cols, (i + 1) * cols).map((p) => p.height)));
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  return members.map(({ phone, rotation }, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = sum(widths.slice(0, col)) + widths[col] / 2 - sum(widths) / 2;
    const y = sum(heights) / 2 - sum(heights.slice(0, row)) - heights[row] / 2;
    return revise(base, {
      phoneModel: phone, group: { mode, seed, x, y, width: widths[col], height: heights[row], angle: rotation * Math.PI / 180 },
    });
  });
}

const tau = Math.PI * 2;
const sq = (n: number) => n * n;
const ridge = (n: number, width: number) => Math.exp(-sq(n / width));
const sample = (list: number[], index: number) => {
  const at = clamp(index) * (list.length - 1);
  return list[Math.floor(at)] + (list[Math.ceil(at)] - list[Math.floor(at)]) * (at % 1);
};
function audioHeight(a: AudioLayer, x: number, y: number) {
  const angle = (a.direction - 0.5) * Math.PI;
  const folded = a.symmetry * Math.abs(x) + (1 - a.symmetry) * x;
  const u = clamp(0.5 + folded * Math.cos(angle) + y * Math.sin(angle));
  const v = -folded * Math.sin(angle) + y * Math.cos(angle);
  const wave = (1 - a.smoothing) * sample(a.wave, v + 0.5) +
    a.smoothing * (sample(a.wave, v + 0.48) + sample(a.wave, v + 0.52)) * 0.5;
  const band = sample(a.bands, u), width = 0.034 + 0.037 * a.smoothing;
  let signal;
  switch (a.mode) {
    case "Waveform": signal = ridge(u - 0.5 - wave * (0.22 + a.range * 0.15), width) * (0.45 + 0.55 * Math.abs(wave)); break;
    case "Frequency": {
      const steps = Math.round(4 + a.density * 13);
      signal = ridge(Math.sin(u * Math.PI * steps), 0.34 + a.smoothing * 0.26) *
        clamp((band * 0.85 - (v + 0.5)) * 11) * (0.3 + 0.7 * band);
      break;
    }
    case "Rhythm": {
      const tempo = a.tempo || 75, spacing = (0.7 + a.density * 0.6) * tempo / 105;
      signal = a.beats.reduce((peak, beat) => Math.max(peak, ridge((v + 0.5 - beat) * spacing, width) *
        (0.56 + 0.44 * Math.cos(u * tau + beat * tau))), 0);
      break;
    }
    case "Organic": signal = 0.5 + 0.5 * Math.cos(tau * (v * (3 + a.density * 5) + 0.65 * wave + band + (a.centroid / 8000) * u)); break;
  }
  return signal * a.intensity * a.depth * (0.012 + a.bass * 0.018);
}
export function reliefField(dna: CaseDNA) {
  const { genes: g, life, audio, group } = dna;
  const random = rng(dna.seed);
  const phase = random() * tau;
  const sites = Array.from({ length: Math.round(8 + 25 * g.density) }, () => [random() * 1.5 - 0.75, random() * 1.5 - 0.75]);
  const angle = (g.rotation - 0.5) * Math.PI;
  const groupRandom = rng(group?.seed ?? 0), phaseA = groupRandom() * tau, phaseB = groupRandom() * tau;
  return (x: number, y: number, localX: number, localY: number) => {
    let u = x * Math.cos(angle) - y * Math.sin(angle);
    const v = x * Math.sin(angle) + y * Math.cos(angle);
    u = u * (1 - g.symmetry) + Math.abs(u) * g.symmetry;
    u += 0.13 * g.curvature * Math.sin(v * tau + phase);
    const f = 3 + g.density * 7;
    let wave = 0;
    switch (g.family) {
      case "Contours": wave = ridge(Math.sin(v * f * Math.PI + Math.sin(u * 6 + phase) * (0.6 + 2 * g.curvature)), 0.47); break;
      case "Voronoi": {
        let first = Infinity, second = Infinity;
        for (const [sx, sy] of sites) {
          const d = sq(u - sx) + sq(v - sy);
          if (d < first) { second = first; first = d; }
          else if (d < second) second = d;
        }
        wave = ridge(Math.sqrt(second) - Math.sqrt(first), 0.027 + 0.032 * g.complexity); break;
      }
      case "Branches": {
        const branch = Math.abs(u) - 0.14 * Math.sin(v * 6 + phase);
        wave = Math.max(ridge(branch, 0.035), ridge(Math.sin((v + Math.abs(branch) * (1.3 + g.branching)) * f * Math.PI), 0.45) * Math.exp(-Math.abs(branch) * 3)); break;
      }
      case "Weave": wave = 0.5 + 0.5 * Math.sin(u * tau * f * 0.65 + phase) * Math.cos(v * tau * f * 0.65); break;
      case "Gyroid": wave = ridge(Math.sin(u * tau * f * 0.43) + Math.cos(v * tau * f * 0.47 + phase) + 0.38 * Math.sin((u - v) * tau * f * 0.5), 0.49); break;
      case "Ripples": wave = ridge(Math.sin(Math.hypot(u - 0.19, v + 0.16) * f * tau + phase), 0.46); break;
    }
    if (group) {
      const c = Math.cos(group.angle), s = Math.sin(group.angle);
      const gx = group.x + x * group.width * c - y * group.height * s;
      const gy = group.y + x * group.width * s + y * group.height * c;
      const horizon = gy - (0.23 * Math.sin(gx * 2.1 + phaseA) + 0.11 * Math.sin(gx * 4.7 + phaseB));
      wave = group.mode === "Puzzle"
        ? ridge(Math.sin(gx * 5 + 1.35 * Math.sin(gy * 5 + phaseA)) * Math.cos(gy * 7 + 1.3 * Math.sin(gx * 4 + phaseB)), 0.28)
        : group.mode === "Landscape" ? ridge(Math.sin(horizon * 23 + 0.42 * Math.sin(gx * 2)), 0.48)
        : ridge(Math.sin(horizon * 15 + 0.33 * Math.sin(gy * 8 + gx * 3 + phaseA)), 0.5);
    }
    let eventRelief = 0;
    let previous: Source | undefined;
    for (const event of life) {
      const dx = x + 0.5 - event.x, dy = y + 0.5 - event.y, d = Math.hypot(dx, dy);
      const weight = event.weight;
      if (event.kind === "node") eventRelief += weight * ridge(d, 0.067);
      if (event.kind === "ridge") eventRelief += weight * ridge(Math.abs(dx) + Math.abs(dy), 0.15);
      if (event.kind === "ring") eventRelief += weight * ridge(d - 0.12, 0.021);
      if (event.kind === "path") eventRelief += weight * ridge(dx - 0.13 * Math.sin(dy * 10), 0.023) * ridge(dy, 0.1 + 0.34 * weight);
      if (previous && (event.kind === "node" || event.kind === "path")) {
        const sx = previous.x - event.x, sy = previous.y - event.y;
        const t = clamp((dx * sx + dy * sy) / (sx * sx + sy * sy + 1e-9));
        eventRelief += weight * 0.55 * ridge(Math.hypot(dx - t * sx, dy - t * sy), 0.019);
      }
      previous = event;
    }
    const detail = 0.78 + 0.22 * g.complexity * Math.sin((u + v) * 45 + phase);
    const audioLift = audio ? audioHeight(audio, x, y) : 0;
    const rib = dna.structure.ribs * 0.012 * Math.max(ridge(localX, 0.026), ridge(Math.abs(localY) - 0.38, 0.025));
    const grip = dna.structure.grip * 0.006 * clamp((Math.abs(x) - 0.29) * 5) * (0.48 + 0.52 * Math.cos(v * 72));
    return clamp(wave * detail * (0.011 + 0.026 * (group ? 0.62 : g.depth)) + Math.min(1.2, eventRelief) * 0.018 + audioLift + rib + grip, 0, 0.075);
  };
}
