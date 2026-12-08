export type PhoneModelId = "iphone16pro" | "iphone15";
export type CaseTypeId = "silicone" | "hard" | "armor" | "wallet" | "magsafe";
export type FinishId = "matte" | "glossy" | "leather" | "transparent";

export interface PhoneModel {
  id: PhoneModelId;
  name: string;
  /** body size in scene units (1 unit = 10cm-ish) */
  width: number;
  height: number;
  depth: number;
  radius: number;
  camera: "triple" | "dual";
}

export interface CaseType {
  id: CaseTypeId;
  name: string;
  description: string;
  /** extra thickness around the phone */
  thickness: number;
  /** corner bumper bulge */
  bumper: number;
  defaultFinish: FinishId;
}

export interface Finish {
  id: FinishId;
  name: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  transmission: number;
  opacity: number;
}
