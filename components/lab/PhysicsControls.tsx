"use client";

import { useEffect, useRef, useState } from "react";
import { materials, revise, type CaseDNA, type Material, type Structure } from "@/lib/lab/dna";
import { startJob } from "@/lib/lab/jobs";
import { balanced, objectives, scenarios, type Result, type Scenario } from "@/lib/lab/physics";
import { Readout, Readouts, Select, Slider } from "./Fields";

export function Comparison({ result }: { result: Result }) {
  const { initial, updated } = result;
  const diff = (100 * (initial.volume - updated.volume) / initial.volume);
  const reinforcement = (["wall", "back", "corner", "edge", "ribs", "grip", "camera"] as const)
    .filter((key) => result.after.structure[key] > result.before.structure[key]).join(", ");
  return <Readouts>
    <Readout label="Material volume" value={`${initial.volume.toFixed(2)} → ${updated.volume.toFixed(2)} cm³`} />
    <Readout label="Estimated mass" value={`${initial.mass.toFixed(1)} → ${updated.mass.toFixed(1)} g`} />
    <Readout label="Minimum wall estimate" value={`${initial.thickness.toFixed(2)} → ${updated.thickness.toFixed(2)} mm`} />
    <Readout label="Relative structural score" value={`${initial.score.toFixed(1)} → ${updated.score.toFixed(1)} / 100`} />
    <Readout label="Material change" value={`${Math.abs(diff).toFixed(1)}% ${diff > 0.01 ? "reduction" : diff < -0.01 ? "increase" : "change"}`} />
    <Readout label="Reinforced regions" value={reinforcement || "None"} />
  </Readouts>;
}

export default function PhysicsControls({ dna, scenario, setScenario, heat, setHeat, update, onResult, notice }: {
  dna: CaseDNA; scenario: Scenario; setScenario: (s: Scenario) => void; heat: boolean; setHeat: (v: boolean) => void;
  update: (dna: CaseDNA) => void; onResult: (value: Result) => void; notice: (message: string) => void;
}) {
  const [priorities, setPriorities] = useState(balanced);
  const [busy, setBusy] = useState(false);
  const running = useRef<ReturnType<typeof startJob<"physics">>>();
  function cancel() {
    running.current?.cancel(); running.current = undefined; setBusy(false);
  }
  useEffect(() => () => { running.current?.cancel(); running.current = undefined; }, []);
  async function run() {
    try {
      const job = startJob<"physics">({ kind: "physics", dna, scenario, priorities });
      running.current = job;
      setBusy(true);
      const result = await job.promise;
      if (running.current === job) onResult(result);
    } catch (error) { if ((error as Error).name !== "AbortError") notice((error as Error).message); }
    finally { running.current = undefined; setBusy(false); }
  }
  return <div className="lab-stack">
    <p className="lab-help">Relative structural heuristic. The heatmap indicates load concentration for the chosen scenario. Protection requires physical fit and drop testing.</p>
    <Select label="Load scenario" value={scenario} options={scenarios} onChange={setScenario} />
    <button aria-pressed={heat} onClick={() => setHeat(!heat)}>Estimated load heatmap</button>
    <Select label="Material density" value={dna.material} options={Object.keys(materials) as Material[]}
      onChange={(material) => update(revise(dna, { material }))} />
    <details><summary>Shell parameters</summary><div className="lab-stack">
      {(Object.keys(dna.structure) as (keyof Structure)[]).map((key) => <Slider label={key[0].toUpperCase()+key.slice(1)} key={key}
        value={dna.structure[key]} onChange={(value) => update(revise(dna, { structure: { ...dna.structure, [key]: value } }))} />)}
    </div></details>
    <h3>Optimization priorities</h3>
    {objectives.map((objective) => <Slider label={objective} value={priorities[objective]} key={objective}
      onChange={(value) => setPriorities({ ...priorities, [objective]: value })} />)}
    <div className="lab-actions">
      <button onClick={() => setPriorities(balanced)}>Balanced defaults</button>
      {busy && <button onClick={cancel}>Cancel</button>}
    </div>
    <button className="lab-primary" disabled={busy || !Object.values(priorities).some(Boolean)} onClick={run}>{busy ? "Optimizing…" : "Optimize active case"}</button>
  </div>;
}
