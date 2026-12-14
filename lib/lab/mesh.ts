import { CASE_TYPES, PHONES } from "../catalog";
import { caseControls, caseProfile } from "../caseProfile";
import { reliefField } from "./layers";
import { clamp, type CaseDNA } from "./dna";

export const MM = 100;
export type MeshQuality = "draft" | "final";
export type CaseMesh = {
  vertices: Float32Array; triangles: Uint32Array;
  width: number; height: number; depth: number;
  volume: number; minWall: number; edgeErrors: number; components: number; issues: string[];
};
const roundedDistance = (x: number, y: number, w: number, h: number, r: number) => {
  const a = Math.abs(x) - w / 2 + r, b = Math.abs(y) - h / 2 + r;
  return Math.hypot(Math.max(0, a), Math.max(0, b)) + Math.min(0, Math.max(a, b)) - r;
};
const quadFaces = [
  [[0,0,0],[0,0,1],[0,1,1],[0,1,0]],
  [[1,0,0],[1,1,0],[1,1,1],[1,0,1]],
  [[0,0,0],[1,0,0],[1,0,1],[0,0,1]],
  [[0,1,0],[0,1,1],[1,1,1],[1,1,0]],
  [[0,0,0],[0,1,0],[1,1,0],[1,0,0]],
  [[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
] as const;
const neighbors = [[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]] as const;

export function validateTriangles(vertices: Float32Array, triangles: Uint32Array) {
  const parents = new Uint32Array(vertices.length / 3);
  for (let i = 0; i < parents.length; i++) parents[i] = i;
  function root(a: number) {
    while (parents[a] !== a) { parents[a] = parents[parents[a]]; a = parents[a]; }
    return a;
  }
  const edges = new Map<number, number>();
  const points = new Map<string, number>();
  let degenerate = 0, volume = 0, duplicateVertices = 0;
  for (let i = 0; i < vertices.length; i += 3) {
    const point = [vertices[i], vertices[i + 1], vertices[i + 2]].join(",");
    if (points.has(point)) duplicateVertices++;
    points.set(point, i / 3);
  }
  for (let t = 0; t < triangles.length; t += 3) {
    const a = triangles[t], b = triangles[t + 1], c = triangles[t + 2];
    for (const [start, end] of [[a,b],[b,c],[c,a]]) {
      const lo = Math.min(start, end), hi = Math.max(start, end), key = lo * parents.length + hi;
      edges.set(key, (edges.get(key) ?? 0) + (start === lo ? 1 : 1024));
      parents[root(hi)] = root(lo);
    }
    const ia = a * 3, ib = b * 3, ic = c * 3;
    const ax = vertices[ia], ay = vertices[ia + 1], az = vertices[ia + 2];
    const ux = vertices[ib] - ax, uy = vertices[ib + 1] - ay, uz = vertices[ib + 2] - az;
    const vx = vertices[ic] - ax, vy = vertices[ic + 1] - ay, vz = vertices[ic + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (!Number.isFinite(nx + ny + nz) || nx * nx + ny * ny + nz * nz < 1e-18) degenerate++;
    volume += (ax * nx + ay * ny + az * nz) / 6;
  }
  const components = new Set(parents.map((_, i) => root(i))).size;
  let edgeErrors = 0;
  for (const count of edges.values()) if (count !== 1025) edgeErrors++;
  return { edgeErrors, components, degenerate, duplicateVertices, volume };
}

export function dimensions(dna: CaseDNA) {
  const phone = PHONES.find(({ id }) => id === dna.phoneModel)!;
  const profile = caseProfile(phone, CASE_TYPES[0]);
  const wall = 0.017 + dna.structure.wall * 0.015, clearance = 0.004;
  const back = 0.012 + dna.structure.back * 0.018;
  const corner = dna.structure.corner * 0.018, edge = dna.structure.edge * 0.010;
  const width = phone.width + 2 * (clearance + wall + Math.max(corner, edge));
  const height = phone.height + 2 * (clearance + wall + Math.max(corner, edge));
  return { phone, profile, clearance, wall, back, corner, edge, width, height };
}

export function makeMesh(dna: CaseDNA, quality: MeshQuality = "final"): CaseMesh {
  const { phone, profile, clearance, wall, back, corner, edge, width, height } = dimensions(dna);
  const pitch = quality === "draft" ? 0.013 : 0.007;
  const nx = Math.ceil(width / pitch / 2) * 2 + 4, ny = Math.ceil(height / pitch / 2) * 2 + 4;
  const sx = nx + 1, sy = ny + 1;
  const bottom = profile.phoneBack + clearance;
  const zLevels = [0, 0.024, 0.064, bottom, bottom + back];
  const nz = zLevels.length - 1;
  const mask = new Uint8Array(nx * ny * nz);
  const dx = (x: number) => (x - nx / 2) * pitch;
  const dy = (y: number) => (y - ny / 2) * pitch;
  const halfCell = pitch / Math.SQRT2;
  const cuts = caseControls(phone);
  const { camera, cameraX, cameraY } = profile;
  const [cw, ch] = camera.island!;
  const cameraDistance = (x: number, y: number) => roundedDistance(x - cameraX, y - cameraY, cw, ch, 0.074);
  const contour = (x: number, y: number) => roundedDistance(x, y, phone.width, phone.height, phone.radius);
  const index = (x: number, y: number, k: number) => (k * ny + y) * nx + x;
  const filled = (x: number, y: number, k: number) =>
    x >= 0 && y >= 0 && k >= 0 && x < nx && y < ny && k < nz && mask[index(x, y, k)] === 1;
  const wallDistances: number[] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = dx(i + 0.5), y = dy(j + 0.5), distance = contour(x, y);
    const cornerFactor = clamp((Math.abs(x) / (phone.width / 2) - 0.68) * 3.5) *
      clamp((Math.abs(y) / (phone.height / 2) - 0.76) * 5);
    if (distance > clearance + wall + corner * cornerFactor + edge * (1 - cornerFactor) + halfCell) continue;
    const cavity = distance <= clearance + halfCell;
    const port = y < -phone.height / 2 && Math.abs(x) < 0.060 + halfCell;
    const button = cuts.some(({side, y: at, length}) =>
      side * x > phone.width * 0.42 && Math.abs(y - at) < length / 2 + 0.006 + halfCell);
    if (!cavity) {
      mask[index(i, j, 0)] = 1;
      mask[index(i, j, 1)] = Number(!port && !button);
      mask[index(i, j, 2)] = 1;
      if (!port && !button) wallDistances.push(distance - clearance);
    }
    mask[index(i, j, 3)] = Number(cameraDistance(x, y) > 0.004 + halfCell);
  }
  const field = reliefField(dna);
  const vertices: number[] = [], triangles: number[] = [];
  const pointIndex = new Int32Array(sx * sy * (nz + 1)).fill(-1);
  const grouped = !!dna.group;
  const designWidth = grouped ? dna.group!.width : phone.width + 0.045;
  const designHeight = grouped ? dna.group!.height : phone.height + 0.045;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, maxZ = 0;
  function point(i: number, j: number, k: number) {
    const key = (k * sy + j) * sx + i;
    if (pointIndex[key] >= 0) return pointIndex[key];
    const x = dx(i), y = dy(j);
    let z = zLevels[k];
    if (k === nz) {
      const distance = contour(x, y), cam = cameraDistance(x, y);
      const fade = grouped ? 1 : clamp((clearance + wall + edge - distance) / 0.041);
      const maskCamera = clamp((cam - 0.006) / 0.021);
      const lip = dna.structure.camera * 0.014 * Math.exp(-Math.pow((cam - 0.017) / 0.012, 2));
      z += field(x / designWidth, y / designHeight, x, y) * fade * maskCamera + lip;
    }
    minX = Math.min(minX, x); minY = Math.min(minY, y);
    maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); maxZ = Math.max(maxZ, z);
    pointIndex[key] = vertices.length / 3;
    vertices.push(x, y, z);
    return pointIndex[key];
  }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!filled(i,j,k)) continue;
    neighbors.forEach(([x,y,z], face) => {
      if (filled(i+x,j+y,k+z)) return;
      const [a,b,c,d] = quadFaces[face].map(([x,y,z]) => point(i+x,j+y,k+z));
      triangles.push(a,b,c,a,c,d);
    });
  }
  const verts = Float32Array.from(vertices), tris = Uint32Array.from(triangles);
  const { edgeErrors, components, degenerate, duplicateVertices, volume } = validateTriangles(verts, tris);
  const issues: string[] = [];
  if (edgeErrors || duplicateVertices) issues.push("Open, overlapping or non-manifold edges. Rebuild the mesh or choose the other device profile.");
  if (components !== 1) issues.push("Mesh contains disconnected material.");
  if (degenerate || volume <= 0) issues.push("Mesh contains degenerate or misoriented faces.");
  // Axis sampling and conservative radial allowance account for half-cell rounding on both boundaries.
  const minWall = Math.min(back, wall - halfCell, ...[0.024, bottom - 0.064]) * MM;
  if (minWall < 0.7 || !wallDistances.length) issues.push("The estimated shell web is below the 0.7 mm prototype limit. Increase wall thickness.");
  return { vertices: verts, triangles: tris, width: (maxX-minX)*MM, height: (maxY-minY)*MM, depth: maxZ*MM,
    volume: volume * 1000, minWall, edgeErrors, components, issues };
}
