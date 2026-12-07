"use client";

import { useEffect, useMemo, useRef, type ElementRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { CASE_TYPES, FINISHES, PHONES } from "@/lib/catalog";
import { getCanvasSource } from "@/lib/canvasBridge";
import { useSim } from "@/lib/store";
import { caseProfile, type CameraLayout } from "@/lib/caseProfile";
import { artworkGeometry, extrudeSmooth, roundedRect } from "@/lib/renderGeometry";
import CaseEdgeDetails from "./CaseEdgeDetails";

function addCameraOpenings(shape: THREE.Shape, layout: CameraLayout, x: number, y: number) {
  if (layout.island) {
    const [width, height] = layout.island;
    shape.holes.push(new THREE.Path(roundedRect(width, height, 0.074).getPoints().map(
      (point) => point.add(new THREE.Vector2(x, y)),
    )));
    return;
  }

  for (const [left, top, radius] of [...layout.lenses, layout.flash, ...layout.sensors]) {
    const hole = new THREE.Path();
    hole.absarc(x + left, y + top, radius + 0.011, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
}

function CameraCover({
  layout, color, depth,
}: {
  layout: CameraLayout;
  color: string;
  depth: number;
}) {
  const trim = useMemo(() => new THREE.Color(color).multiplyScalar(0.82), [color]);
  const island = useMemo(() => {
    if (!layout.island) return null;
    const [width, height] = layout.island;
    const edge = roundedRect(width + 0.031, height + 0.031, 0.085);
    addCameraOpenings(edge, layout, 0, 0);
    return {
      edge: extrudeSmooth(edge, {
        depth: 0.010, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 5,
      }),
      plate: new THREE.ShapeGeometry(roundedRect(width - 0.01, height - 0.01, 0.070)),
    };
  }, [layout]);
  useEffect(() => () => {
    island?.edge.dispose();
    island?.plate.dispose();
  }, [island]);

  const [flashX, flashY, flashR] = layout.flash;
  return (
    <>
      {island && (
        <>
          <mesh geometry={island.edge} position={[0, 0, -0.003]}>
            <meshPhysicalMaterial color={trim} roughness={0.53} />
          </mesh>
          <mesh geometry={island.plate} position={[0, 0, -0.010]}>
            <meshPhysicalMaterial color="#403c41" roughness={0.37} metalness={0.61} />
          </mesh>
        </>
      )}
      {layout.lenses.map(([x, y, radius]) => (
        <group key={`${x},${y}`} position={[x, y, 0]}>
          {!island && (
            <mesh position={[0, 0, -0.003]}>
              <torusGeometry args={[radius + 0.008, 0.005, 14, 48]} />
              <meshPhysicalMaterial color={trim} roughness={0.56} />
            </mesh>
          )}
          <group rotation={[Math.PI / 2, 0, 0]}>
            <mesh position={[0, -depth / 2, 0]}>
              <cylinderGeometry args={[radius - 0.006, radius - 0.006, depth, 40]} />
              <meshStandardMaterial color="#26242b" roughness={0.42} />
            </mesh>
            <mesh position={[0, 0.003, 0]}>
              <cylinderGeometry args={[radius, radius * 1.02, 0.012, 56]} />
              <meshStandardMaterial color="#76777e" metalness={0.78} roughness={0.36} />
            </mesh>
            <mesh position={[0, 0.009, 0]}>
              <cylinderGeometry args={[radius * 0.83, radius * 0.89, 0.005, 48]} />
              <meshStandardMaterial color="#15131b" roughness={0.44} />
            </mesh>
            <mesh position={[0, 0.011, 0]} scale={[1, 0.075, 1]}>
              <sphereGeometry args={[radius * 0.69, 48, 20]} />
              <meshPhysicalMaterial color="#121923" roughness={0.22} clearcoat={0.85} clearcoatRoughness={0.16} />
            </mesh>
          </group>
        </group>
      ))}
      <mesh position={[flashX, flashY, -0.004]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[flashR, flashR, 0.014, 24]} />
        <meshStandardMaterial color="#e7dec5" roughness={0.42} />
      </mesh>
      {layout.sensors.map(([x, y, radius]) => (
        <mesh key={`${x},${y}`} position={[x, y, -0.003]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius, radius, 0.018, 24]} />
          <meshStandardMaterial color="#24212b" roughness={0.38} />
        </mesh>
      ))}
    </>
  );
}

/**
 * The phone + case. Back of the phone faces +Z.
 * The shell uses back-projected UVs (0..1 across the case back) so the
 * Fabric canvas maps 1:1 onto the back and wraps over the edges.
 */
function PhoneWithCase() {
  const phoneId = useSim((s) => s.phoneId);
  const caseId = useSim((s) => s.caseId);
  const finishId = useSim((s) => s.finishId);
  const caseColor = useSim((s) => s.caseColor);
  const source = useSim(() => getCanvasSource());
  const invalidate = useThree((state) => state.invalidate);
  const phone = PHONES.find((p) => p.id === phoneId)!;
  const cs = CASE_TYPES.find((c) => c.id === caseId)!;
  const fin = FINISHES.find((f) => f.id === finishId)!;

  const profile = useMemo(() => caseProfile(phone, cs), [phone, cs]);
  const { width, height, radius, depth, backThickness, phoneFront, phoneBack, camera, cameraX, cameraY } = profile;

  const shell = useMemo(() => {
    const bevel = { bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 8, curveSegments: 44 };
    const rim = roundedRect(width, height, radius);
    rim.holes.push(new THREE.Path(roundedRect(phone.width + 0.001, phone.height + 0.001, phone.radius).getPoints()));
    const rail = extrudeSmooth(rim, { ...bevel, depth: depth - backThickness });
    rail.translate(0, 0, bevel.bevelThickness);

    const inset = 0.006;
    const back = roundedRect(width - inset, height - inset, radius - inset / 2);
    addCameraOpenings(back, camera, cameraX, cameraY);
    const panel = extrudeSmooth(back, { ...bevel, depth: backThickness - 2 * bevel.bevelThickness });
    panel.translate(0, 0, depth - backThickness + bevel.bevelThickness);
    return { rail, panel, artwork: artworkGeometry(panel, width, height), wrappedArtwork: artworkGeometry(rail, width, height) };
  }, [phone, width, height, radius, depth, backThickness, camera, cameraX, cameraY]);
  useEffect(() => () => {
    for (const geometry of Object.values(shell)) geometry.dispose();
  }, [shell]);

  const chassis = useMemo(() => extrudeSmooth(roundedRect(phone.width - 0.005, phone.height - 0.005, phone.radius), {
    depth: phone.depth - 0.007, bevelEnabled: true, bevelThickness: 0.0035,
    bevelSize: 0.0035, bevelSegments: 7,
  }), [phone]);
  useEffect(() => () => chassis.dispose(), [chassis]);

  // Subtle molded grain keeps the matte polymer and leather from reading as smooth paint.
  const grain = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) {
      const shade = 112 + Math.random() * 32;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = shade;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(9, 9);
    return t;
  }, []);

  useEffect(() => () => grain.dispose(), [grain]);

  const texture = useMemo(() => {
    if (!source) return null;
    const map = new THREE.CanvasTexture(source);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  }, [source]);

  useEffect(() => {
    if (!texture) return;
    const unsubscribe = useSim.subscribe((state, previous) => {
      if (state.textureVersion !== previous.textureVersion) {
        texture.needsUpdate = true;
        invalidate();
      }
    });
    return () => {
      unsubscribe();
      texture.dispose();
    };
  }, [invalidate, texture]);

  // Front display (visible when you orbit round to the front): bezel + lock screen.
  const screenW = phone.width - 0.033, screenH = phone.height - 0.033;
  const bezelGeo = useMemo(() => {
    const g = new THREE.ShapeGeometry(roundedRect(phone.width - 0.02, phone.height - 0.02, phone.radius - 0.01), 24);
    return g;
  }, [phone]);
  const screenGeo = useMemo(() => {
    const g = new THREE.ShapeGeometry(roundedRect(screenW, screenH, phone.radius - 0.03), 24);
    const pos = g.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / screenW + 0.5;
      uv[i * 2 + 1] = pos.getY(i) / screenH + 0.5;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return g;
  }, [phone, screenW, screenH]);
  const screenTex = useMemo(() => {
    const W = 512, H = Math.round((512 * screenH) / screenW);
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d")!;
    const wallpaper = g.createLinearGradient(0, 0, W, H);
    wallpaper.addColorStop(0, "#242733");
    wallpaper.addColorStop(0.58, "#3c4e53");
    wallpaper.addColorStop(1, "#171921");
    g.fillStyle = wallpaper;
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#fff"; g.textAlign = "center";
    g.font = "700 150px Inter, Arial"; g.fillText("9:41", W / 2, H * 0.2 + 150);
    g.fillStyle = "#ffffffcc";
    g.beginPath();
    g.roundRect(W * 0.33, H - 28, W * 0.34, 6, 3);
    g.fill();
    const cutout = phone.camera === "quad" ? 25 : 124;
    g.fillStyle = "#050507";
    g.beginPath();
    g.roundRect((W - cutout) / 2, 22, cutout, Math.min(36, cutout), 18);
    g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, [screenW, screenH, phone.camera]);
  useEffect(() => () => screenTex.dispose(), [screenTex]);
  useEffect(() => () => screenGeo.dispose(), [screenGeo]);
  useEffect(() => () => bezelGeo.dispose(), [bezelGeo]);

  const clear = finishId === "transparent";
  const grainStrength = finishId === "leather" ? 0.018 : 0.003;
  const material = {
    roughness: finishId === "matte" ? 0.64 : fin.roughness,
    metalness: fin.metalness,
    clearcoat: finishId === "matte" ? 0.13 : fin.clearcoat,
    clearcoatRoughness: finishId === "matte" ? 0.48 : 0.17,
    transparent: clear,
    opacity: fin.opacity,
    bumpMap: finishId === "matte" || finishId === "leather" ? grain : undefined,
    bumpScale: grainStrength,
  };
  const artworkMaterial = {
    map: texture,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.012,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    roughness: material.roughness,
    clearcoat: material.clearcoat,
    opacity: clear ? 0.86 : 1,
  };
  const railColor = new THREE.Color(caseColor).multiplyScalar(caseId === "armor" ? 0.22 : 0.84);

  return (
    <group position={[0, 0, -depth / 2]}>
      <mesh geometry={chassis} position={[0, 0, phoneFront + 0.0035]}>
        <meshPhysicalMaterial color="#4b4b50" roughness={0.36} metalness={0.72} />
      </mesh>

      <group position={[0, 0, phoneFront + 0.0005]} rotation={[0, Math.PI, 0]}>
        <mesh geometry={bezelGeo}><meshPhysicalMaterial color="#0b0b0e" roughness={0.22} clearcoat={0.8} /></mesh>
        <mesh geometry={screenGeo} position={[0, 0, 0.001]}>
          <meshPhysicalMaterial color="#0b1018" emissive="#ffffff" emissiveMap={screenTex}
            emissiveIntensity={0.72} metalness={0.12} roughness={0.22} clearcoat={0.8} />
        </mesh>
      </group>

      <mesh geometry={shell.rail}><meshPhysicalMaterial color={railColor} {...material} /></mesh>
      <mesh geometry={shell.panel}><meshPhysicalMaterial color={caseColor} {...material} /></mesh>

      {texture && (
        <>
          <mesh geometry={shell.wrappedArtwork}><meshPhysicalMaterial {...artworkMaterial} /></mesh>
          <mesh geometry={shell.artwork}><meshPhysicalMaterial {...artworkMaterial} /></mesh>
        </>
      )}

      <group position={[cameraX, cameraY, Math.max(phoneBack + 0.020, depth + 0.006)]}>
        <CameraCover layout={camera} color={caseColor} depth={depth - phoneBack + 0.020} />
      </group>
      <CaseEdgeDetails profile={profile} phone={phone} style={caseId} color={railColor} />

      {caseId === "magsafe" && (
        <mesh position={[0, -0.07, depth + 0.0009]}>
          <ringGeometry args={[0.263, 0.280, 96]} />
          <meshStandardMaterial color="#bcb8bf" metalness={0.46} roughness={0.42} />
        </mesh>
      )}

      <ContactShadows key={`${phoneId}-${caseId}`} position={[0, -height / 2 - 0.010, depth / 2]}
        opacity={0.61} scale={2.6} blur={2.6} far={1.7} resolution={384} frames={1} />
    </group>
  );
}

function CameraControls({ reset }: { reset: number }) {
  const controls = useRef<ElementRef<typeof OrbitControls>>(null);
  useEffect(() => { controls.current?.reset(); }, [reset]);
  return <OrbitControls ref={controls} enablePan={false} enableDamping minDistance={2.5} maxDistance={6.5} />;
}

export default function PhoneViewer({ reset }: { reset: number }) {
  return (
    <div className="phone-viewer" role="img" aria-label="Rotatable 3D model of the customized phone case">
      <Canvas frameloop="demand" dpr={[1, 2]} camera={{ position: [-1.72, 0.61, 3.86], fov: 29 }}
        gl={{ antialias: true, preserveDrawingBuffer: false }}>
        <Environment resolution={256} frames={1}>
          <Lightformer position={[-3.2, 3.7, 2.5]} target={[0, 0, 0]} scale={4} color="#fff3de" intensity={2.7} />
          <Lightformer position={[3.5, 1.2, 2.4]} target={[0, 0, 0]} scale={3.4} color="#f0f4ff" intensity={1.05} />
          <Lightformer position={[0, 2.5, -4.5]} target={[0, 0, 0]} scale={3.2} intensity={2.6} />
        </Environment>
        <ambientLight intensity={0.26} />
        <pointLight position={[-0.86, 1.2, 1.35]} color="#fff4e3" intensity={8.4} decay={2} />
        <PhoneWithCase />
        <CameraControls reset={reset} />
      </Canvas>
    </div>
  );
}
