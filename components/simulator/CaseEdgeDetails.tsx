import { RoundedBox } from "@react-three/drei";
import type { Color } from "three";
import type { caseProfile } from "@/lib/caseProfile";
import type { CaseTypeId, PhoneModel } from "@/lib/types";

export default function CaseEdgeDetails({
  profile, phone, style, color,
}: {
  profile: ReturnType<typeof caseProfile>;
  phone: PhoneModel;
  style: CaseTypeId;
  color: Color;
}) {
  const { width, height, depth } = profile;
  // Controls are laid out as seen from the rear.
  const buttons = phone.camera === "quad"
    ? [{ side: -1, y: 0.34, length: 0.173 }, { side: -1, y: 0.17, length: 0.089 }]
    : [
      { side: -1, y: 0.46, length: 0.040 },
      { side: -1, y: 0.37, length: 0.073 },
      { side: -1, y: 0.266, length: 0.073 },
      { side: 1, y: 0.317, length: 0.117 },
      ...(phone.camera === "triple" ? [{ side: 1, y: -0.27, length: 0.075 }] : []),
    ];
  const edgeZ = depth * 0.46;

  return (
    <>
      {buttons.map(({ side, y, length }) => (
        <group key={`${side},${y}`} position={[side * (width / 2 + 0.004), y, edgeZ]}>
          <RoundedBox args={[0.0037, length + 0.009, 0.031]} radius={0.002} smoothness={4}>
            <meshPhysicalMaterial color={color.clone().multiplyScalar(0.48)} roughness={0.64} />
          </RoundedBox>
          <RoundedBox args={[0.006, length, 0.025]} radius={0.003} smoothness={5}
            position={[side * 0.002, 0, 0]}>
            <meshPhysicalMaterial color={color} roughness={0.5} />
          </RoundedBox>
        </group>
      ))}

      <group position={[0, -height / 2 - 0.0041, edgeZ]}>
        <RoundedBox args={[0.105, 0.004, 0.036]} radius={0.002} smoothness={4}>
          <meshStandardMaterial color="#252429" roughness={0.7} />
        </RoundedBox>
        <RoundedBox args={[0.073, 0.003, 0.010]} radius={0.001} smoothness={3} position={[0, -0.002, 0]}>
          <meshStandardMaterial color="#7b7775" metalness={0.56} roughness={0.52} />
        </RoundedBox>
        {[-0.139, -0.116, -0.093, 0.104, 0.127, 0.150, 0.173, 0.196].map((x) => (
          <mesh key={x} position={[x, -0.0015, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.004, 24]} />
            <meshStandardMaterial color="#26252a" roughness={0.8} />
          </mesh>
        ))}
      </group>

      {style === "wallet" && (
        <RoundedBox args={[0.024, height * 0.93, depth * 0.79]} radius={0.010} smoothness={6}
          position={[-width / 2 - 0.002, 0, depth * 0.45]}>
          <meshPhysicalMaterial color={color} roughness={0.76} />
        </RoundedBox>
      )}
    </>
  );
}
