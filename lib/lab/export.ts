import { strToU8, zipSync } from "three/examples/jsm/libs/fflate.module.js";
import { MM, type CaseMesh } from "./mesh";

function validateExport(mesh: CaseMesh) {
  if (mesh.issues.length) throw new Error(mesh.issues.join(" "));
}
export function stl(mesh: CaseMesh) {
  validateExport(mesh);
  const { vertices, triangles } = mesh;
  const count = triangles.length / 3, data = new DataView(new ArrayBuffer(84 + count * 50));
  new Uint8Array(data.buffer, 0, 80).set(new TextEncoder().encode("Mecase prototype solid | mm"));
  data.setUint32(80, count, true);
  for (let i = 0; i < count; i++) {
    const offset = 84 + i * 50;
    const a = triangles[i*3]*3, b = triangles[i*3+1]*3, c = triangles[i*3+2]*3;
    const ax = vertices[a], ay = vertices[a+1], az = vertices[a+2];
    const ux = vertices[b]-ax, uy = vertices[b+1]-ay, uz = vertices[b+2]-az;
    const vx = vertices[c]-ax, vy = vertices[c+1]-ay, vz = vertices[c+2]-az;
    const normal = [uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx];
    const length = Math.hypot(...normal);
    normal.forEach((component, j) => data.setFloat32(offset + j * 4, component / length, true));
    [a,b,c].forEach((vertex, j) => {
      for (let d = 0; d < 3; d++) data.setFloat32(offset + 12 + (j*3+d)*4, vertices[vertex+d]*MM, true);
    });
  }
  return data.buffer;
}

export function threeMF(parts: { mesh: CaseMesh; x: number; y: number; angle: number }[]) {
  const objects: string[] = [], build: string[] = [];
  parts.forEach(({ mesh, x, y, angle }, index) => {
    validateExport(mesh);
    const id = index + 1, { vertices, triangles } = mesh;
    const points: string[] = [], faces: string[] = [];
    for (let i = 0; i < vertices.length; i += 3) {
      points.push(`<vertex x="${vertices[i]*MM}" y="${vertices[i+1]*MM}" z="${vertices[i+2]*MM}"/>`);
    }
    for (let i = 0; i < triangles.length; i += 3) {
      faces.push(`<triangle v1="${triangles[i]}" v2="${triangles[i+1]}" v3="${triangles[i+2]}"/>`);
    }
    objects.push(`<object id="${id}" type="model" name="Case ${id}"><mesh><vertices>${points.join("")}</vertices><triangles>${faces.join("")}</triangles></mesh></object>`);
    const c = Math.cos(angle), s = Math.sin(angle);
    build.push(`<item objectid="${id}" transform="${c} ${s} 0 ${-s} ${c} 0 0 0 1 ${x*MM} ${y*MM} 0"/>`);
  });
  const data = zipSync({
    "[Content_Types].xml": strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'),
    "_rels/.rels": strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    "3D/3dmodel.model": strToU8(`<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>${objects.join("")}</resources><build>${build.join("")}</build></model>`),
  });
  return data.slice().buffer as ArrayBuffer;
}
