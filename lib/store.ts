import { create } from "zustand";
import type { CaseTypeId, FinishId, PhoneModelId } from "./types";
import { CASE_TYPES } from "./catalog";

export interface CaseConfig {
  phoneId: PhoneModelId;
  caseId: CaseTypeId;
  finishId: FinishId;
  caseColor: string;
  canvasBg: string | null;
}

export const defaultConfig: CaseConfig = {
  phoneId: "iphone16pro",
  caseId: "silicone",
  finishId: "matte",
  caseColor: "#c9eb56",
  canvasBg: null,
};

interface SimState extends CaseConfig {
  textureVersion: number;
  actions: {
    serialize: () => Record<string, unknown>;
    renderArtwork: () => string;
  } | null;
  message: string;
  updateConfig: (config: Partial<CaseConfig>) => void;
  setCase: (id: CaseTypeId) => void;
  bumpTexture: () => void;
  registerActions: (actions: SimState["actions"]) => void;
  setMessage: (message: string) => void;
}

export const useSim = create<SimState>((set) => ({
  ...defaultConfig,
  textureVersion: 0,
  actions: null,
  message: "",
  updateConfig: (config) => set(config),
  setCase: (caseId) =>
    set({ caseId, finishId: CASE_TYPES.find((c) => c.id === caseId)!.defaultFinish }),
  bumpTexture: () => set((s) => ({ textureVersion: s.textureVersion + 1 })),
  registerActions: (actions) => set({ actions }),
  setMessage: (message) => set({ message }),
}));
