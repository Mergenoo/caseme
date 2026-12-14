import { analyzeAudio } from "./audio";
import { stl, threeMF } from "./export";
import type { Request } from "./jobs";
import { makeMesh } from "./mesh";
import { optimize } from "./physics";

const context = self as unknown as {
  onmessage: ((event: MessageEvent<Request>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
};
context.onmessage = ({ data }) => {
  try {
    switch (data.kind) {
      case "mesh": {
        const meshes = data.designs.map((dna) => makeMesh(dna, data.quality));
        context.postMessage({ value: meshes }, meshes.flatMap((mesh) => [mesh.vertices.buffer, mesh.triangles.buffer]));
        break;
      }
      case "audio":
        context.postMessage({ value: analyzeAudio(data.pcm, data.rate, data.from, data.to) });
        break;
      case "physics":
        context.postMessage({ value: optimize(data.dna, data.scenario, data.priorities) });
        break;
      case "export": {
        const parts = data.designs.map((dna) => ({
          mesh: makeMesh(dna), x: data.arranged ? (dna.group?.x ?? 0)*1.13 : 0,
          y: data.arranged ? (dna.group?.y ?? 0)*1.09 : 0, angle: data.arranged ? dna.group?.angle ?? 0 : 0,
        }));
        const value = data.format === "stl" ? stl(parts[0].mesh) : threeMF(parts);
        context.postMessage({ value }, [value]);
        break;
      }
    }
  } catch (error) {
    context.postMessage({ error: error instanceof Error ? error.message : "Generation failed." });
  }
};
