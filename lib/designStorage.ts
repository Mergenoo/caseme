import { CASE_TYPES, FINISHES, PHONES } from "./catalog";
import { defaultConfig, type CaseConfig } from "./store";

export const DRAFT_KEY = "mecase:design";
const LEGACY_DRAFT_KEY = "caseme:design";
const RETIRED_PHONE_ID = "s24ultra";

export function getSavedDraft(storage: Storage) {
  return storage.getItem(DRAFT_KEY) ?? storage.getItem(LEGACY_DRAFT_KEY);
}

export interface Draft {
  version: 1;
  config: CaseConfig;
  artwork: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isColour(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function readConfig(value: unknown): CaseConfig | null {
  if (!isRecord(value)) return null;
  const phoneId = value.phoneId === RETIRED_PHONE_ID ? defaultConfig.phoneId : value.phoneId;
  const phone = PHONES.find(({ id }) => id === phoneId);
  const style = CASE_TYPES.find(({ id }) => id === value.caseId);
  const finish = FINISHES.find(({ id }) => id === value.finishId);
  if (!phone || !style || !finish || !isColour(value.caseColor)) return null;

  return {
    phoneId: phone.id,
    caseId: style.id,
    finishId: finish.id,
    caseColor: value.caseColor,
    canvasBg: isColour(value.canvasBg) ? value.canvasBg : null,
  };
}

export function getConfig({ phoneId, caseId, finishId, caseColor, canvasBg }: CaseConfig): CaseConfig {
  return { phoneId, caseId, finishId, caseColor, canvasBg };
}

export function readDraft(raw: string): { draft: Draft; missingImages: boolean; changedPhone: boolean } {
  const saved: unknown = JSON.parse(raw);
  if (!isRecord(saved)) throw new Error("Invalid design");
  const legacy = Array.isArray(saved.objects);
  const config = legacy
    ? { ...defaultConfig, canvasBg: isColour(saved.background) ? saved.background : null }
    : readConfig(saved.config);
  const artwork = legacy ? saved : saved.artwork;
  if ((!legacy && saved.version !== 1) || !config || !isRecord(artwork) || !Array.isArray(artwork.objects)) {
    throw new Error("Invalid design");
  }

  // Earlier versions stored temporary blob URLs, which cannot be reopened after a reload.
  const objects = artwork.objects.filter((object: unknown) =>
    !(isRecord(object) && typeof object.src === "string" && object.src.startsWith("blob:")),
  );
  return {
    draft: { version: 1, config, artwork: { ...artwork, objects } },
    missingImages: objects.length !== artwork.objects.length,
    changedPhone: !legacy && isRecord(saved.config) && saved.config.phoneId === RETIRED_PHONE_ID,
  };
}
