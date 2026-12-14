"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Component, useEffect, useMemo, useRef, useState, type ElementRef, type ReactNode } from "react";
import { BufferAttribute, BufferGeometry, Color } from "three";
import type { CaseDNA } from "@/lib/lab/dna";
import type { CaseMesh } from "@/lib/lab/mesh";
import { stressAt, type Scenario } from "@/lib/lab/physics";

export type Part = { dna: CaseDNA; mesh: CaseMesh; x: number; y: number; angle: number; caption: string };
export type View = "Orbit" | "Back" | "Front" | "Side" | "Top";
export const heatPalette = ["#3455bb", "#42a778", "#efcf55", "#ce4543"];

function Solid({ part, color, wireframe, stress }: { part: Part; color: string; wireframe: boolean; stress?: Scenario }) {
  const { mesh, dna, x, y, angle } = part;
  const geometry = useMemo(() => {
    const solid = new BufferGeometry();
    solid.setAttribute("position", new BufferAttribute(mesh.vertices, 3));
    solid.setIndex(new BufferAttribute(mesh.triangles, 1));
    solid.computeVertexNormals();
    if (stress) {
      const colors = new Float32Array(mesh.vertices.length), palette = heatPalette.map((c) => new Color(c));
      for (let i = 0; i < colors.length; i += 3) {
        const amount = stressAt(dna, stress, mesh.vertices[i], mesh.vertices[i+1], mesh.vertices[i+2]) * 3;
        const base = Math.min(2, Math.floor(amount));
        palette[base].clone().lerp(palette[base + 1], amount - base).toArray(colors, i);
      }
      solid.setAttribute("color", new BufferAttribute(colors, 3));
    }
    return solid;
  }, [mesh, dna, stress]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} position={[x, y, 0]} rotation={[0, 0, angle]}>
      <meshStandardMaterial color={stress ? "#ffffff" : color} vertexColors={!!stress}
        wireframe={wireframe} roughness={0.64} metalness={0.08} />
    </mesh>
  );
}

function Camera({ view, horizontal, vertical, reset }: { view: View; horizontal: number; vertical: number; reset: number }) {
  const { camera, invalidate, size } = useThree();
  const aspect = Math.max(0.25, size.width / Math.max(1, size.height));
  const distance = Math.max(horizontal / aspect, vertical) * 3.88;
  const controls = useRef<ElementRef<typeof OrbitControls>>(null);
  useEffect(() => {
    const poses = { Orbit: [-0.47, 0.19, 1], Back: [0, 0, 1.06], Front: [0, 0, -1.06], Side: [1.06, 0, 0], Top: [0, 1.06, 0.0001] };
    const [x,y,z] = poses[view];
    camera.position.set(x * distance, y * distance, 0.06 + z * distance);
    controls.current?.target.set(0, 0, 0.06);
    controls.current?.update();
    invalidate();
  }, [camera, distance, invalidate, reset, view]);
  return <OrbitControls ref={controls} enableDamping minDistance={0.45} maxDistance={distance * 3} />;
}

function Flat({ parts, color }: { parts: Part[]; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    function paint() {
      if (!canvas || !g) return;
      const { clientWidth, clientHeight } = canvas;
      canvas.width = clientWidth * 2; canvas.height = clientHeight * 2;
      const horiz = Math.max(0.5, ...parts.map((p) => Math.abs(p.x) + p.mesh.width / 200));
      const vert = Math.max(0.8, ...parts.map((p) => Math.abs(p.y) + p.mesh.height / 200));
      const scale = Math.min(canvas.width * 0.8 / (2*horiz), canvas.height * 0.86 / (2*vert));
      const shade = new Color(color);
      g.setTransform(scale, 0, 0, -scale, canvas.width / 2, canvas.height / 2);
      for (const { mesh, x, y, angle } of parts) {
        const { vertices, triangles } = mesh;
        g.save(); g.translate(x,y); g.rotate(angle);
        for (let i = 0; i < triangles.length; i += 3) {
          const a = triangles[i]*3, b = triangles[i+1]*3, c = triangles[i+2]*3;
          const ux = vertices[b]-vertices[a], uy = vertices[b+1]-vertices[a+1], uz = vertices[b+2]-vertices[a+2];
          const vx = vertices[c]-vertices[a], vy = vertices[c+1]-vertices[a+1], vz = vertices[c+2]-vertices[a+2];
          const nz = ux*vy-uy*vx;
          if (nz <= 0 || vertices[a+2] < 0.09) continue;
          const nx = uy*vz-uz*vy, ny = uz*vx-ux*vz;
          const light = 0.52 + 0.46 * Math.max(0, (0.4*nx+0.4*ny+0.82*nz)/Math.hypot(nx,ny,nz));
          g.fillStyle = shade.clone().multiplyScalar(light).getStyle();
          g.beginPath(); g.moveTo(vertices[a],vertices[a+1]); g.lineTo(vertices[b],vertices[b+1]);
          g.lineTo(vertices[c],vertices[c+1]); g.closePath(); g.fill();
        }
        g.restore();
      }
    }
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [parts, color]);
  return <canvas ref={ref} className="lab-flat" aria-label="Plan view of the generated mesh" role="img" />;
}

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function Viewport({ parts, view, color, wireframe, scenario, reset }: {
  parts: Part[]; view: View; color: string; wireframe: boolean; scenario?: Scenario; reset: number;
}) {
  const [webgl, setWebgl] = useState(false);
  useEffect(() => {
    try {
      const context = document.createElement("canvas").getContext("webgl2");
      setWebgl(!!context); context?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { setWebgl(false); }
  }, []);
  const horizontal = Math.max(0.43, ...parts.map((p) => Math.abs(p.x) + p.mesh.width / 200));
  const vertical = Math.max(0.82, ...parts.map((p) => Math.abs(p.y) + p.mesh.height / 200));
  const flat = <><Flat parts={parts} color={color} /><span className="lab-plan-label">Plan view · WebGL unavailable</span></>;
  if (!parts.length) return null;
  return webgl ? (
    <Boundary fallback={flat}>
      <Canvas className="lab-webgl" frameloop="demand" dpr={[1, 1.8]} camera={{ fov: 34, near: 0.03, far: 80 }}
        aria-label="Interactive 3D case workspace" fallback={flat}>
        <hemisphereLight args={["#faf5e8", "#53584a", 1.65]} />
        <directionalLight position={[-3.3, 4, 2.6]} intensity={2.25} />
        <directionalLight position={[3, -2, -3]} intensity={1.15} />
        {!wireframe && !scenario && view === "Orbit" && <ContactShadows key={parts.map((part) => part.dna.id).join("-")}
          position={[0, -vertical, 0.075]} opacity={0.52} width={horizontal * 3.1} height={2.3}
          blur={2.8} far={1.8} resolution={256} frames={1} />}
        <Camera view={view} horizontal={horizontal} vertical={vertical} reset={reset} />
        {parts.map((part, i) => <Solid key={part.dna.id + i} part={view === "Orbit" && parts.length === 1 ? { ...part, angle: part.angle - 0.105 } : part} color={color} wireframe={wireframe} stress={scenario} />)}
      </Canvas>
    </Boundary>
  ) : flat;
}
