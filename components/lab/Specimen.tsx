"use client";

import { useEffect, useRef } from "react";
import type { CaseDNA } from "@/lib/lab/dna";
import { reliefField } from "@/lib/lab/layers";

export function Specimen({ dna, surface = false }: { dna: CaseDNA; surface?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const { width, height } = canvas, field = reliefField(dna);
    const image = context.createImageData(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const u = x / width - 0.5, v = 0.5 - y / height;
      const corner = Math.hypot(Math.max(0, Math.abs(u) - 0.35), Math.max(0, Math.abs(v) - 0.41) * 1.85);
      if (!surface && (corner > 0.145 || (u < 0.02 && u > -0.45 && v > 0.20 && v < 0.46))) continue;
      const h = field(u,v,u*0.74,v*1.52), next = field(u + 0.026,v-0.013,u*0.74,v*1.52);
      const light = Math.max(0, Math.min(1, 0.55 + (h - next) * (surface ? 64 : 32) + h * 8));
      const at = (y * width + x) * 4;
      image.data.set([70 + light*116, 78 + light*125, 73 + light*110, 255], at);
    }
    context.putImageData(image, 0, 0);
  }, [dna, surface]);
  return <canvas className={surface ? "lab-pattern-swatch" : "lab-specimen"} ref={ref} width={64} height={surface ? 64 : 115} aria-hidden="true" />;
}
