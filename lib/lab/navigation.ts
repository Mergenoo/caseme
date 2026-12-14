export const designLabPath = "/design-lab";

export const labSections = {
  studio: "Design Studio",
  life: "Life Timeline",
  sound: "Sound Lab",
  physics: "Physics Lab",
  connected: "Connected Cases",
  evolution: "Evolution Lab",
  saved: "Saved Designs",
} as const;

export type LabSection = keyof typeof labSections;

export function isLabSection(value: unknown): value is LabSection {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(labSections, value);
}

export function labHref(section: LabSection = "studio") {
  return section === "studio" ? designLabPath : `${designLabPath}?lab=${section}`;
}
