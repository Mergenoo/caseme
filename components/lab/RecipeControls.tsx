"use client";

import { Shuffle } from "lucide-react";
import { useState } from "react";
import { createDNA, families, materials, revise, scalarGenes, type CaseDNA, type Material, type Structure } from "@/lib/lab/dna";
import { Readout, Readouts, Select, Slider } from "./Fields";
import { Specimen } from "./Specimen";

export const surfaces = { Mineral: "#a2aa8b", Chalk: "#e1dace", Slate: "#56637b", Clay: "#b98e74" } as const;
export type Surface = keyof typeof surfaces;
const tabs = ["Pattern", "Structure", "Material", "Advanced"] as const;
const labels = {
  density: "Density", symmetry: "Symmetry", curvature: "Curvature", depth: "Relief depth",
  complexity: "Complexity", branching: "Branching", rotation: "Orientation",
};
const samples = families.map((_, i) => createDNA("iphone16pro", 184275, i));
const shellControls: { key: keyof Structure; label: string }[] = [
  { key: "wall", label: "Side walls" },
  { key: "back", label: "Back plate" },
  { key: "corner", label: "Corner reinforcement" },
  { key: "edge", label: "Edge reinforcement" },
  { key: "camera", label: "Camera lip" },
  { key: "ribs", label: "Exterior ribs" },
  { key: "grip", label: "Surface grip" },
];

export default function RecipeControls({ dna, update, surface, onSurface, inspect }: {
  dna: CaseDNA; update: (dna: CaseDNA) => void; surface: Surface;
  onSurface: (surface: Surface) => void; inspect: () => void;
}) {
  const [tab, setTab] = useState<typeof tabs[number]>("Pattern");
  function family(value: CaseDNA["genes"]["family"]) {
    update(revise(dna, { genes: { ...dna.genes, family: value } }));
  }
  return <>
    <div className="lab-recipe-tabs" role="group" aria-label="Recipe settings">
      {tabs.map((name) => <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}
    </div>
    {tab === "Pattern" && <div className="lab-stack">
      <Select label="Pattern family" value={dna.genes.family} options={families} onChange={family} />
      <div className="lab-pattern-grid" role="group" aria-label="Pattern previews">
        {samples.map((sample) => <button key={sample.id} title={sample.genes.family} aria-label={sample.genes.family}
          aria-pressed={dna.genes.family === sample.genes.family} onClick={() => family(sample.genes.family)}><Specimen dna={sample} surface /></button>)}
      </div>
      {scalarGenes.filter((gene) => gene !== "rotation").map((gene) => <Slider key={gene} label={labels[gene]} value={dna.genes[gene]}
        onChange={(value) => update(revise(dna, { genes: { ...dna.genes, [gene]: value } }))} />)}
      <button className="lab-primary lab-regenerate" onClick={() => update(revise(dna, { seed: crypto.getRandomValues(new Uint32Array(1))[0] }))}>
        <Shuffle size={15} aria-hidden="true" /> Regenerate pattern
      </button>
      {dna.group && <p className="lab-help">The shared composition controls the base pattern. Detach the case to edit its independent pattern.</p>}
    </div>}
    {tab === "Structure" && <div className="lab-stack">
      {shellControls.map(({ key, label }) => <Slider key={key} label={label} value={dna.structure[key]}
        onChange={(value) => update(revise(dna, { structure: { ...dna.structure, [key]: value } }))} />)}
      <button className="lab-primary" onClick={inspect}>Inspect structure</button>
      <p className="lab-help">Inspect estimated load concentration in Physics Lab.</p>
    </div>}
    {tab === "Material" && <div className="lab-stack">
      <Select label="Preview finish" value={surface} options={Object.keys(surfaces) as Surface[]} onChange={onSurface} />
      <div className="lab-finishes" role="group" aria-label="Preview finish swatches">
        {(Object.keys(surfaces) as Surface[]).map((name) => <button key={name} title={name} aria-label={name}
          aria-pressed={surface === name} style={{ backgroundColor: surfaces[name] }} onClick={() => onSurface(name)} />)}
      </div>
      <Select label="Material for mass estimate" value={dna.material} options={Object.keys(materials) as Material[]}
        onChange={(material) => update(revise(dna, { material }))} />
      <p className="lab-help">Mass is estimated from the mesh volume and nominal density of {materials[dna.material].toFixed(2)} g/cm³.</p>
    </div>}
    {tab === "Advanced" && <div className="lab-stack">
      <Slider label={labels.rotation} value={dna.genes.rotation} onChange={(rotation) => update(revise(dna, { genes: { ...dna.genes, rotation } }))} />
      <Readouts>
        <Readout label="Generator" value={dna.generatorVersion} />
        <Readout label="Generation" value={String(dna.generation)} />
        <Readout label="Seed" value={String(dna.seed)} />
        <Readout label="Applied layers" value={[dna.audio && "Sound", dna.life.length && "Life", dna.group && "Connected"].filter(Boolean).join(", ") || "Pattern"} />
      </Readouts>
    </div>}
  </>;
}
