import * as THREE from "three";

export function roundedRect(width: number, height: number, radius: number) {
  const x = width / 2;
  const y = height / 2;
  const points = [new THREE.Vector2(0, -y)];
  const corners = [
    [x - radius, -y + radius, -Math.PI / 2],
    [x - radius, y - radius, 0],
    [-x + radius, y - radius, Math.PI / 2],
    [-x + radius, -y + radius, Math.PI],
  ];
  for (const [centerX, centerY, start] of corners) {
    for (let step = 0; step <= 24; step++) {
      const angle = start + step * Math.PI / 48;
      points.push(new THREE.Vector2(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius));
    }
  }
  return new THREE.Shape(points);
}

export function extrudeSmooth(shape: THREE.Shape, options: THREE.ExtrudeGeometryOptions) {
  const geometry = new THREE.ExtrudeGeometry(shape, options);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const { position, normal } = geometry.attributes;
  const normals = new Map<string, THREE.Vector3>();
  const keys: string[] = [];
  const direction = new THREE.Vector3();
  const tolerance = 1e-6;

  // ExtrudeGeometry duplicates every triangle vertex. Average the normals at
  // coincident bevel and wall vertices, while keeping the two flat caps planar.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const key = [x, y, z].map((value) => Math.round(value / tolerance)).join(",");
    keys.push(key);
    if (Math.abs(z - min.z) < tolerance || Math.abs(z - max.z) < tolerance) {
      if (!normals.has(key)) normals.set(key, new THREE.Vector3(0, 0, z - min.z < tolerance ? -1 : 1));
    } else {
      const sum = normals.get(key) ?? new THREE.Vector3();
      sum.add(direction.fromBufferAttribute(normal, i));
      normals.set(key, sum);
    }
  }

  for (const vector of normals.values()) vector.normalize();
  keys.forEach((key, i) => {
    const { x, y, z } = normals.get(key)!;
    normal.setXYZ(i, x, y, z);
  });

  return geometry;
}

export function artworkGeometry(source: THREE.BufferGeometry, width: number, height: number) {
  const geometry = new THREE.BufferGeometry();
  const { position, normal } = source.attributes;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.getX(i) / width + 0.5;
    uv[i * 2 + 1] = position.getY(i) / height + 0.5;
  }
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", normal);
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
}
