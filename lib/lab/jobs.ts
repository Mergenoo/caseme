import type { AudioFeatures } from "./audio";
import type { CaseDNA } from "./dna";
import type { CaseMesh, MeshQuality } from "./mesh";
import type { Priorities, Result, Scenario } from "./physics";

export type Request =
  | { kind: "mesh"; designs: CaseDNA[]; quality: MeshQuality }
  | { kind: "audio"; pcm: Float32Array; rate: number; from: number; to: number }
  | { kind: "physics"; dna: CaseDNA; scenario: Scenario; priorities: Priorities }
  | { kind: "export"; designs: CaseDNA[]; format: "stl" | "3mf"; arranged: boolean };

export type Replies = { mesh: CaseMesh[]; audio: AudioFeatures; physics: Result; export: ArrayBuffer };
export function startJob<K extends Request["kind"]>(request: Extract<Request, { kind: K }>) {
  const worker = new Worker(new URL("./lab.worker.ts", import.meta.url));
  let rejectJob: (error: Error) => void;
  const promise = new Promise<Replies[K]>((resolve, reject) => {
    rejectJob = reject;
    worker.onmessage = ({ data }) => {
      worker.terminate();
      if (data.error) reject(new Error(data.error));
      else resolve(data.value);
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message || "The background worker could not finish this operation."));
    };
    worker.onmessageerror = () => {
      worker.terminate();
      reject(new Error("The background worker returned unreadable data."));
    };
    worker.postMessage(request);
  });
  return { promise, cancel: () => { worker.terminate(); rejectJob(new DOMException("Cancelled", "AbortError")); } };
}
