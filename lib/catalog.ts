import type { CaseType, Finish, PhoneModel } from "./types";

export const PHONES: PhoneModel[] = [
  { id: "iphone16pro", name: "iPhone 16 Pro", width: 0.72, height: 1.49, depth: 0.083, radius: 0.12, camera: "triple" },
  { id: "iphone15", name: "iPhone 15", width: 0.71, height: 1.47, depth: 0.078, radius: 0.12, camera: "dual" },
];

export const CASE_TYPES: CaseType[] = [
  { id: "silicone", name: "Silicone", description: "Soft-touch & grippy", thickness: 0.035, bumper: 0.01, defaultFinish: "matte" },
  { id: "hard", name: "Hard Plastic", description: "Slim & snappy", thickness: 0.025, bumper: 0.005, defaultFinish: "glossy" },
  { id: "armor", name: "Tough Armor", description: "Dual-layer protection", thickness: 0.06, bumper: 0.03, defaultFinish: "matte" },
  { id: "wallet", name: "Leather Wallet", description: "Folio with card slots", thickness: 0.05, bumper: 0.015, defaultFinish: "leather" },
  { id: "magsafe", name: "MagSafe", description: "Magnetic ring built in", thickness: 0.035, bumper: 0.01, defaultFinish: "glossy" },
];

export const FINISHES: Finish[] = [
  { id: "matte", name: "Matte", roughness: 0.85, metalness: 0, clearcoat: 0, transmission: 0, opacity: 1 },
  { id: "glossy", name: "Glossy", roughness: 0.12, metalness: 0.05, clearcoat: 1, transmission: 0, opacity: 1 },
  { id: "leather", name: "Leather", roughness: 0.6, metalness: 0, clearcoat: 0.15, transmission: 0, opacity: 1 },
  { id: "transparent", name: "Transparent", roughness: 0.08, metalness: 0, clearcoat: 1, transmission: 0.0, opacity: 0.55 },
];

export const FONTS = ["Arial", "Georgia", "Courier New", "Impact", "Trebuchet MS"];
export const SWATCHES = [
  { name: "White", color: "#ffffff" },
  { name: "Ink", color: "#211c27" },
  { name: "Lime", color: "#c9eb56" },
  { name: "Plum", color: "#68446e" },
  { name: "Orange", color: "#f28750" },
  { name: "Pink", color: "#ec8ea4" },
  { name: "Blue", color: "#729bde" },
  { name: "Mint", color: "#65b99a" },
];

/** Design canvas resolution. Aspect matches the case back; texture is mapped 1:1. */
export const CANVAS_W = 360;
export const CANVAS_H = 740;
