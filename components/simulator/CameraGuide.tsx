import { CANVAS_H, CANVAS_W, CASE_TYPES, PHONES } from "@/lib/catalog";
import { caseProfile } from "@/lib/caseProfile";
import { useSim } from "@/lib/store";

export default function CameraGuide() {
  const phoneId = useSim((state) => state.phoneId);
  const caseId = useSim((state) => state.caseId);
  const phone = PHONES.find(({ id }) => id === phoneId)!;
  const style = CASE_TYPES.find(({ id }) => id === caseId)!;
  const { width, height, camera, cameraX, cameraY } = caseProfile(phone, style);
  const scaleX = CANVAS_W / width;
  const scaleY = CANVAS_H / height;
  const x = CANVAS_W / 2 + cameraX * scaleX;
  const y = CANVAS_H / 2 - cameraY * scaleY;
  const opening = camera.island;

  return (
    <svg className="camera-guide" viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`} aria-hidden="true">
      {opening ? (
        <rect x={x - opening[0] * scaleX / 2} y={y - opening[1] * scaleY / 2}
          width={opening[0] * scaleX} height={opening[1] * scaleY} rx={0.074 * scaleX} ry={0.074 * scaleY} />
      ) : (
        [...camera.lenses, camera.flash, ...camera.sensors].map(([left, top, radius]) => (
          <ellipse key={`${left},${top}`} cx={x + left * scaleX} cy={y - top * scaleY}
            rx={(radius + 0.011) * scaleX} ry={(radius + 0.011) * scaleY} />
        ))
      )}
    </svg>
  );
}
