import { CASE_TYPES, FINISHES, PHONES } from "./catalog";
import { defaultConfig, type CaseConfig } from "./store";

export const DRAFT_KEY = "caseme:design";
export const CART_KEY = "caseme:cart";

export interface Draft {
  version: 1;
  config: CaseConfig;
  artwork: Record<string, unknown>;
}

export interface CartItem {
  id: string;
  config: CaseConfig;
  thumbnail: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isColour(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function readConfig(value: unknown): CaseConfig | null {
  if (!isRecord(value)) return null;
  const phone = PHONES.find(({ id }) => id === value.phoneId);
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

export function readDraft(raw: string): { draft: Draft; missingImages: boolean } {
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
  };
}

export function readCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  const saved: unknown = JSON.parse(raw);
  if (!Array.isArray(saved)) return [];
  return saved.flatMap((item: unknown) => {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.thumbnail !== "string" ||
      !/^data:image\/(webp|png);base64,/.test(item.thumbnail)) return [];
    const config = readConfig(item.config);
    return config ? [{ id: item.id, config, thumbnail: item.thumbnail }] : [];
  });
}
