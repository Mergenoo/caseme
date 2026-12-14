import type { CaseType, PhoneModel } from "./types";

type CameraDetail = [x: number, y: number, radius: number];

export interface CameraLayout {
  inset: [left: number, top: number];
  island?: [width: number, height: number];
  lenses: CameraDetail[];
  flash: CameraDetail;
  sensors: CameraDetail[];
}

export const CAMERA_LAYOUTS: Record<PhoneModel["camera"], CameraLayout> = {
  triple: {
    inset: [0.25, 0.25],
    island: [0.41, 0.41],
    lenses: [[-0.10, 0.098, 0.087], [0.10, 0, 0.087], [-0.10, -0.102, 0.087]],
    flash: [0.102, 0.131, 0.029],
    sensors: [[0.105, -0.125, 0.036], [0.169, -0.097, 0.008]],
  },
  dual: {
    inset: [0.215, 0.215],
    island: [0.35, 0.35],
    lenses: [[-0.078, 0.078, 0.079], [0.078, -0.078, 0.079]],
    flash: [0.095, 0.095, 0.029],
    sensors: [[-0.104, -0.110, 0.009]],
  },
};

export function caseProfile(phone: PhoneModel, style: CaseType) {
  const wall = 0.008 + style.thickness * 0.27;
  const width = phone.width + wall * 2;
  const height = phone.height + wall * 2;
  const radius = phone.radius + wall * 0.6;
  const phoneFront = 0.006 + style.bumper * 0.11;
  const phoneBack = phoneFront + phone.depth;
  const backThickness = 0.010 + style.thickness * 0.15;
  const depth = phoneBack + backThickness;
  const camera = CAMERA_LAYOUTS[phone.camera];

  return {
    width, height, radius, depth, phoneFront, phoneBack, backThickness, camera,
    cameraX: -phone.width / 2 + camera.inset[0],
    cameraY: phone.height / 2 - camera.inset[1],
  };
}

export function caseControls(phone: PhoneModel) {
  return [
    { side: -1, y: 0.46, length: 0.040 },
    { side: -1, y: 0.37, length: 0.073 },
    { side: -1, y: 0.266, length: 0.073 },
    { side: 1, y: 0.317, length: 0.117 },
    ...(phone.camera === "triple" ? [{ side: 1, y: -0.27, length: 0.075 }] : []),
  ];
}
