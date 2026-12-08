import type { CaseConfig } from "./store";

type GraphicLayer = { path: string; color: string; strokeWidth?: number };
type TextLayer = { text: string; left: number; top: number; size: number; color: string };

export type Starter = {
  id: string;
  name: string;
  description: string;
  stage: string;
  config: Pick<CaseConfig, "phoneId" | "caseId" | "finishId" | "caseColor">;
  graphics: GraphicLayer[];
  lettering: TextLayer[];
};

export const STARTERS: Starter[] = [
  {
    id: "sunroom",
    name: "Sunroom",
    description: "A cut-paper sun on brick red.",
    stage: "#bfae99",
    config: { phoneId: "iphone16pro", caseId: "silicone", finishId: "matte", caseColor: "#ad3a25" },
    graphics: [
      {
        path: "M 44 380 A 136 136 0 0 1 316 380 L 316 407 L 44 407 Z M 44 426 H 316 V 449 H 44 Z M 44 468 H 316 V 482 H 44 Z",
        color: "#f8bc6d",
      },
      { path: "M 43 642 H 317 M 43 653 H 317", color: "#f8bc6d", strokeWidth: 2 },
    ],
    lettering: [
      { text: "SUNROOM", left: 43, top: 536, size: 47, color: "#fff1d9" },
      { text: "LATE AFTERNOON", left: 44, top: 605, size: 16, color: "#fff1d9" },
    ],
  },
  {
    id: "blue-hour",
    name: "Blue Hour",
    description: "Wave lines and type in ultramarine.",
    stage: "#a5b5bc",
    config: { phoneId: "iphone15", caseId: "hard", finishId: "glossy", caseColor: "#24439d" },
    graphics: [
      {
        path: "M 48 405 C 154 270 224 542 311 388 M 48 429 C 154 294 224 566 311 412 M 48 453 C 154 318 224 590 311 436 M 48 477 C 154 342 224 614 311 460 M 48 501 C 154 366 224 638 311 484 M 48 525 C 154 390 224 662 311 508",
        color: "#9fcff2",
        strokeWidth: 8,
      },
      { path: "M 265 198 L 275 223 L 300 233 L 275 243 L 265 268 L 255 243 L 230 233 L 255 223 Z", color: "#c1e2ff" },
    ],
    lettering: [
      { text: "BLUE HOUR", left: 40, top: 563, size: 45, color: "#d9efff" },
    ],
  },
  {
    id: "night-signal",
    name: "Night Signal",
    description: "Acid green rings on an ink case.",
    stage: "#a9af96",
    config: { phoneId: "iphone16pro", caseId: "armor", finishId: "matte", caseColor: "#202a25" },
    graphics: [
      {
        path: "M 180 220 A 139 139 0 1 1 179.9 220 M 180 241 A 118 118 0 1 1 179.9 241 M 180 264 A 95 95 0 1 1 179.9 264 M 180 289 A 70 70 0 1 1 179.9 289 M 180 315 A 44 44 0 1 1 179.9 315",
        color: "#c7e879",
        strokeWidth: 3,
      },
      { path: "M 180 341 L 198 359 L 180 377 L 162 359 Z M 44 610 H 315 V 614 H 44 Z", color: "#c7e879" },
    ],
    lettering: [
      { text: "NIGHT SIGNAL", left: 42, top: 547, size: 38, color: "#daeead" },
    ],
  },
];

export const getStarter = (id: string | undefined) => STARTERS.find((starter) => starter.id === id);

export const STUDIO_PATH = "/case-simulator";

export function starterHref(starter: Starter) {
  return `${STUDIO_PATH}?starter=${starter.id}`;
}

export function starterImage(starter: Starter) {
  return `/starters/${starter.id}.webp`;
}
