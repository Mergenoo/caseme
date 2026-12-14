"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Activity, ArrowDownToLine, AudioLines, Box, CalendarDays, Check, ChevronDown, Dna, FolderOpen, Link2, Maximize2, Orbit, Pencil, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PHONES } from "@/lib/catalog";
import {
  breed, geneNames, materials, population, readDNA, revise, type AudioLayer, type CaseDNA, type Gene,
} from "@/lib/lab/dna";
import type { AudioFeatures } from "@/lib/lab/audio";
import { startJob } from "@/lib/lab/jobs";
import { connected, lifeLayer, type Member } from "@/lib/lab/layers";
import type { CaseMesh, MeshQuality } from "@/lib/lab/mesh";
import { emptyLab, readLab, STORAGE_KEY, type LabState } from "@/lib/lab/storage";
import type { Result, Scenario } from "@/lib/lab/physics";
import { PhoneSelect, Readout, Readouts, Select } from "./Fields";
import { labHref, labSections, type LabSection } from "@/lib/lab/navigation";
import { presetDNA, type LabPreset } from "@/lib/lab/presets";
import RecipeControls, { surfaces, type Surface } from "./RecipeControls";
import type { Part, View } from "./Viewport";
import { Specimen } from "./Specimen";
import SoundControls, { SoundReadout } from "./SoundControls";
import LifeControls from "./LifeControls";
import ConnectedControls from "./ConnectedControls";
import PhysicsControls, { Comparison } from "./PhysicsControls";

const Viewport = dynamic(() => import("./Viewport"), { ssr: false });
const sectionIcons = {
  studio: Box, life: CalendarDays, sound: AudioLines, physics: Activity,
  connected: Link2, evolution: Dna, saved: FolderOpen,
};
const sections = Object.keys(labSections) as LabSection[];
const cameraViews: readonly View[] = ["Orbit", "Front", "Back", "Side", "Top"];
const geneLabels: Record<Gene, string> = {
  family: "Pattern family", density: "Density", symmetry: "Symmetry", curvature: "Curvature",
  depth: "Relief depth", complexity: "Complexity", branching: "Branching", rotation: "Orientation",
};
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const phoneName = (dna: CaseDNA) => PHONES.find((p) => p.id === dna.phoneModel)!.name;
const cache = new Map<string, CaseMesh>();
function saveFile(name: string, blob: Blob) {
  const link = document.createElement("a"), url = URL.createObjectURL(blob);
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function useMeshes(designs: CaseDNA[], quality: MeshQuality, notice: (value: string) => void) {
  const [rendered, setRendered] = useState<{ key: string; designs: CaseDNA[]; meshes: CaseMesh[] }>();
  const key = designs.map((dna) => dna.id).join("/") + "/" + quality;
  const ready = rendered?.key === key;
  useEffect(() => {
    let job: ReturnType<typeof startJob<"mesh">> | undefined;
    const cacheKey = (dna: CaseDNA) => dna.id + "/" + quality;
    const missing = designs.filter((dna) => !cache.has(cacheKey(dna)));
    const publish = () => {
      setRendered({ key, designs, meshes: designs.map((dna) => cache.get(cacheKey(dna))!) });
      while (cache.size > 18) cache.delete(cache.keys().next().value!);
    };
    if (!missing.length) { publish(); return; }
    const timeout = setTimeout(() => {
      try {
        job = startJob<"mesh">({ kind: "mesh", designs: missing, quality });
        job.promise.then((meshes) => {
          missing.forEach((dna, i) => cache.set(cacheKey(dna), meshes[i]));
          publish();
        }).catch((error: Error) => {
          if (error.name !== "AbortError") { notice(error.message); setRendered({ key, designs, meshes: [] }); }
        });
      } catch (error) { notice((error as Error).message); setRendered({ key, designs, meshes: [] }); }
    }, 125);
    return () => { clearTimeout(timeout); job?.cancel(); };
  }, [designs, key, notice, quality]);
  const sameDevices = rendered?.designs.length === designs.length &&
    rendered.designs.every((dna, i) => dna.phoneModel === designs[i].phoneModel);
  return { frame: ready || sameDevices ? rendered : undefined, pending: !ready };
}

export default function DesignLab({ initialSection = "studio", starter }: { initialSection?: LabSection; starter?: LabPreset }) {
  const starterRecipe = useMemo(() => starter ? presetDNA(starter) : undefined, [starter]);
  const [state, setState] = useState<LabState>(() => starterRecipe ? { ...emptyLab, current: starterRecipe } : emptyLab);
  const [loaded, setLoaded] = useState(false);
  const [activeSection, setActive] = useState(initialSection);
  const active = labSections[activeSection];
  const [status, notice] = useState("");
  const [comparison, setComparison] = useState<CaseDNA>();
  const [view, setView] = useState<View>(initialSection === "connected" ? "Back" : "Orbit");
  const [look, setLook] = useState<Surface>(starter?.surface ?? "Mineral");
  const [quality, setQuality] = useState<MeshQuality>("final");
  const [wire, setWire] = useState(false);
  const [heat, setHeat] = useState(false);
  const [scenario, setScenario] = useState<Scenario>("Corner impact");
  const [reset, setReset] = useState(0);
  const [arranged, setArranged] = useState(true);
  const [generation, setGeneration] = useState(0);
  const [parents, setParents] = useState<CaseDNA[]>([]);
  const [locks, setLocks] = useState<Gene[]>([]);
  const [mutation, setMutation] = useState<"Low" | "Medium" | "High">("Medium");
  const [features, setFeatures] = useState<AudioFeatures>();
  const [soundSession, resetSoundSession] = useState(0);
  const [result, setResult] = useState<Result>();
  const [exporting, setExporting] = useState(false);
  const previewRef = useRef<HTMLElement>(null);
  const exportJob = useRef<ReturnType<typeof startJob<"export">>>();
  const recognized = useRef(true);
  const current = state.current, group = state.group;
  const groupView = active === "Connected Cases" && arranged && !!group.length;
  const selectedResult = result ?? state.results[0];
  const designs = useMemo(() => groupView ? group : comparison ? [comparison, current] : [current], [groupView, group, current, comparison]);
  const { frame, pending } = useMeshes(designs, quality, notice);
  const parts = useMemo<Part[]>(() => {
    if (!frame) return [];
    return frame.meshes.map((mesh, i) => {
      const dna = frame.designs[i], region = groupView ? dna.group : undefined;
      const comparing = frame.designs.length === 2;
      return { dna, mesh, angle: region?.angle ?? 0, x: region ? region.x * 1.13 : comparing ? (i ? 0.49 : -0.49) : 0,
        y: region ? region.y * 1.09 : 0,
        caption: groupView ? `${i+1} · ${phoneName(dna)}` : comparing ? (i ? "Active" : "Comparison") : phoneName(dna) };
    });
  }, [frame, groupView]);
  const issues = Array.from(new Set(parts.flatMap(({ mesh }) => mesh.issues)));
  const currentMesh = parts.find((p) => p.dna.id === current.id)?.mesh;
  const specimens = state.populations[Math.min(generation, state.populations.length - 1)] ?? [];
  const ancestry = useMemo(() => new Map([
    ...state.populations.flat(), ...state.favorites, ...state.timeline.map(({ dna }) => dna), current,
  ].map((dna) => [dna.id, dna])), [state.populations, state.favorites, state.timeline, current]);

  useEffect(() => {
    try {
      const saved = readLab(localStorage.getItem(STORAGE_KEY));
      setState(starterRecipe ? { ...saved, current: starterRecipe } : saved);
      setGeneration(saved.populations.length - 1);
      if (starter) notice(`${starter.name} starter loaded.`);
    } catch {
      recognized.current = false;
      setState({ ...emptyLab, current: starterRecipe ?? emptyLab.current, salt: crypto.randomUUID() });
      notice("Local lab data could not be read. This session is temporary until local data is reset.");
    }
    if (starter) {
      const url = new URL(window.location.href);
      if (url.searchParams.get("starter") === starter.slug) {
        url.searchParams.delete("starter");
        window.history.replaceState(null, "", url);
      }
    }
    setLoaded(true);
  }, [starter, starterRecipe]);
  useEffect(() => {
    if (!loaded || !recognized.current) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { notice("Browser storage is full or unavailable. Export DNA to keep a copy of your design."); }
  }, [loaded, state]);
  useEffect(() => () => exportJob.current?.cancel(), []);

  const updateCurrent = useCallback((dna: CaseDNA) => setState((value) => ({ ...value, current: dna })), []);
  function changeSection(section: LabSection) {
    setActive(section); setComparison(undefined);
    window.history.replaceState(null, "", labHref(section));
    if (section === "connected") { setArranged(true); setView("Back"); }
    else setView("Orbit");
  }
  function inspectStructure() {
    changeSection("physics");
    setHeat(true);
  }
  function updateAudio(audio: AudioLayer | undefined) {
    setState((value) => ({ ...value, current: revise(value.current, { audio }) }));
    notice(audio ? "Sound relief added to the active case." : "Sound relief removed.");
  }
  function toggleFavorite(dna: CaseDNA) {
    setState((value) => {
      const saved = value.favorites.some((entry) => entry.id === dna.id);
      return { ...value, favorites: saved ? value.favorites.filter((entry) => entry.id !== dna.id) : [dna, ...value.favorites].slice(0, 60) };
    });
  }
  function evolve(cross: boolean) {
    try {
      if (cross && parents.length !== 2) throw new Error("Select two parents from the specimen history.");
      const created = cross
        ? breed(parents[0], parents[1], seed(), { Low: 0.18, Medium: 0.5, High: 0.87 }[mutation], locks)
        : population(current, seed());
      setState((value) => ({ ...value, populations: [...value.populations, created], current: created[0] }));
      setGeneration(state.populations.length); setComparison(undefined);
      notice(cross ? "Six offspring generated." : "Six ancestors generated.");
    } catch (error) { notice((error as Error).message); }
  }
  function selectParent(dna: CaseDNA) {
    setParents((selected) => selected.some((parent) => parent.id === dna.id)
      ? selected.filter((parent) => parent.id !== dna.id) : selected.length === 2 ? [selected[1], dna] : [...selected, dna]);
  }
  function version(scale: number) {
    const dna = revise(current, { life: lifeLayer(state.events, scale, state.salt) });
    setState((value) => ({ ...value, current: dna, timeline: [{ dna, created: new Date().toISOString() }, ...value.timeline].slice(0, 60) }));
    notice("A new life timeline version is ready.");
  }
  function createGroup(mode: NonNullable<CaseDNA["group"]>["mode"], members: Member[], layout: "row" | "grid") {
    const next = connected(current, mode, members, layout, seed());
    setState((value) => ({ ...value, group: next, current: next[0] }));
    setArranged(true); setComparison(undefined); setView("Back");
    notice(`Generated a shared composition for ${next.length} cases.`);
  }
  function onResult(next: Result) {
    setResult(next);
    setState((value) => ({ ...value, current: next.after, results: [next, ...value.results].slice(0, 20) }));
    setComparison(next.before); setScenario(next.scenario); setView("Back");
    notice(`Evaluated ${next.iterations} structural candidates.`);
  }
  async function exportMesh(format: "stl" | "3mf", wholeGroup = false) {
    let job: ReturnType<typeof startJob<"export">> | undefined;
    try {
      setExporting(true);
      job = startJob<"export">({ kind: "export", designs: wholeGroup ? group : [current], format, arranged: wholeGroup });
      exportJob.current = job;
      const data = await job.promise;
      saveFile(`mecase-${wholeGroup ? "composition" : current.id}.${format}`, new Blob([data], {
        type: format === "stl" ? "model/stl" : "model/3mf",
      }));
      notice(`Millimeter-scale ${format.toUpperCase()} downloaded.`);
    } catch (error) {
      if ((error as Error).name !== "AbortError") notice((error as Error).message);
    } finally {
      if (exportJob.current === job) exportJob.current = undefined;
      setExporting(false);
    }
  }
  function exportDNA(dna = current) {
    saveFile(`mecase-${dna.id}.dna.json`, new Blob([JSON.stringify(dna, null, 2)], { type: "application/json" }));
    notice("Case DNA downloaded.");
  }
  function choose(dna: CaseDNA) {
    updateCurrent(dna); setComparison(undefined);
    if (active === "Connected Cases") setArranged(false);
  }
  function compare(dna: CaseDNA) {
    setComparison(comparison?.id === dna.id ? undefined : dna); setArranged(false); setView("Back");
  }
  const favorite = state.favorites.some((dna) => dna.id === current.id);
  const canExport = loaded && !exporting;
  const shelf = active === "Evolution Lab" ? "Population" : active === "Life Timeline" ? "Version history" : active === "Sound Lab" ? "Audio analysis" :
    active === "Connected Cases" ? "Cases in composition" : active === "Physics Lab" ? "Structural comparison" : active === "Saved Designs" ? "Your library" : "Mesh details";

  return <main className="lab">
    <aside className="lab-sidebar">
      <Link href="/" className="lab-brand"><Box size={20} aria-hidden="true" />mecase</Link>
      <p className="lab-workspace-label">Generative workspace</p>
      <nav aria-label="Generation tools">{sections.map((section) => {
        const Icon = sectionIcons[section];
        return <button key={section} aria-current={activeSection === section ? "page" : undefined} onClick={() => changeSection(section)}>
          <Icon size={17} aria-hidden="true" />{labSections[section]}
        </button>;
      })}</nav>
      <Link href="/case-simulator" className="lab-artwork-link"><Pencil size={16} aria-hidden="true" />Original Artwork Studio</Link>
    </aside>
    <header className="lab-header">
      <div className="lab-title"><div><h1>{active}</h1><p>{groupView ? `${group.length} cases · ${group[0].group?.mode}` : current.id}</p></div>
        {active === "Design Studio" ? <PhoneSelect value={current.phoneModel} onChange={(phoneModel) => {
          if (current.group) { notice("Detach the case in Connected Cases before changing its phone model."); return; }
          updateCurrent(revise(current, { phoneModel }));
        }} /> : !groupView && <span className="lab-device">{phoneName(current)}</span>}
      </div>
      <div className="lab-actions">
        <button aria-pressed={favorite} disabled={!loaded} onClick={() => toggleFavorite(current)}><Save size={15} aria-hidden="true" />{favorite ? "Saved" : "Save design"}</button>
        <details className="lab-export"><summary className="lab-button lab-primary"><ArrowDownToLine size={15} aria-hidden="true" />{exporting ? "Preparing export…" : "Export"}<ChevronDown size={13} aria-hidden="true" /></summary>
          <div className="lab-export-menu">
            <button disabled={!canExport} onClick={() => exportMesh("stl")}>Active case STL</button>
            <button disabled={!canExport} onClick={() => exportMesh("3mf")}>Active case 3MF</button>
            <button disabled={!loaded} onClick={() => exportDNA()}>Case DNA file</button>
            {!!group.length && <button disabled={!canExport} onClick={() => exportMesh("3mf", true)}>Composition 3MF</button>}
            {exporting && <button onClick={() => exportJob.current?.cancel()}>Cancel export</button>}
          </div>
        </details>
      </div>
    </header>

    <section className="lab-main" aria-label="Design workspace">
      <section className="lab-preview" ref={previewRef} aria-label="Case preview">
        <div className="lab-view-toolbar">
          <div className="lab-actions" role="group" aria-label="Camera view">
            {cameraViews.map((name) =>
              <button key={name} aria-pressed={view === name} onClick={() => { setView(name); setReset((v) => v+1); }}>
                {name === "Orbit" && <Orbit size={14} />} {name}
              </button>)}
          </div>
          <div className="lab-actions">
            <button title="Reset camera" aria-label="Reset camera" onClick={() => setReset((v) => v+1)}><RotateCcw size={16} /></button>
            <button title="Fullscreen" aria-label="Fullscreen preview" onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen().catch((e: Error) => notice(e.message));
              else if (previewRef.current?.requestFullscreen) previewRef.current.requestFullscreen().catch((e: Error) => notice(e.message));
              else notice("Fullscreen is unavailable in this browser.");
            }}><Maximize2 size={16} /></button>
          </div>
        </div>
        <div className="lab-stage" aria-busy={pending}>
          {!!parts.length && <Viewport parts={parts} view={view} color={surfaces[look]} wireframe={wire} scenario={active === "Physics Lab" && heat ? scenario : undefined} reset={reset} />}
          {pending && <p className={`lab-stage-state${parts.length ? " lab-stage-updating" : ""}`}>Building mesh…</p>}
          {!pending && !parts.length && <p className="lab-stage-state">Mesh preview unavailable.</p>}
          {parts.length > 1 && <div className="lab-part-labels">{parts.map((part, i) => <span key={i}>{part.caption}</span>)}</div>}
          {active === "Physics Lab" && heat && <div className="lab-heat">Lower <i /><i /><i /><i /> Higher estimated load</div>}
        </div>
        <div className="lab-view-footer">
          <button aria-pressed={wire} onClick={() => setWire(!wire)}>Wireframe</button>
          <button aria-pressed={quality === "final"} title="Inspect the resolution used for downloads" onClick={() => setQuality((value) => value === "draft" ? "final" : "draft")}>Final resolution</button>
          {comparison && <button onClick={() => setComparison(undefined)}>Close comparison</button>}
        </div>
      </section>
      {active === "Design Studio" && <div className="lab-metrics" aria-label="Mesh measurements">
        <div className="lab-mesh-state">
          {currentMesh && !issues.length ? <Check size={17} aria-hidden="true" /> : <Box size={17} aria-hidden="true" />}
          <div><strong>{pending ? "Building model" : issues.length ? "Review mesh" : currentMesh ? "Model ready" : "No mesh available"}</strong>
            <small>{currentMesh && !issues.length ? "Topology checks passed" : "Prototype geometry"}</small></div>
        </div>
        {currentMesh && <Readouts>
          <Readout label="Volume" value={`${currentMesh.volume.toFixed(2)} cm³`} />
          <Readout label={`Est. mass (${current.material})`} value={`${(currentMesh.volume * materials[current.material]).toFixed(1)} g`} />
          <Readout label="Min. wall estimate" value={`${currentMesh.minWall.toFixed(2)} mm`} />
          <Readout label="Triangles" value={(currentMesh.triangles.length / 3).toLocaleString("en-US")} />
        </Readouts>}
        <button onClick={inspectStructure}><ShieldCheck size={15} aria-hidden="true" /> Inspect structure</button>
      </div>}
      <p className="lab-status" role="status">{issues.length ? issues.join(" ") : status || (parts.length ? "Mesh topology checks passed · prototype dimensions" : "Preparing the workspace…")}</p>
      <section className="lab-shelf" aria-label={shelf}>
        <div className="lab-shelf-heading"><h2>{shelf}</h2>
          {active === "Evolution Lab" && <label>Population <select value={generation} onChange={(e) => setGeneration(Number(e.target.value))}>
            {state.populations.map((items, i) => <option key={i} value={i}>{i+1} · Generation {items[0]?.generation}</option>)}
          </select></label>}
          {active === "Connected Cases" && group.length > 0 && <button aria-pressed={groupView} onClick={() => { setArranged(!groupView); setComparison(undefined); }}>View assembled</button>}
        </div>
        {active === "Design Studio" && (currentMesh ? <Readouts>
          <Readout label="Bounds" value={`${currentMesh.width.toFixed(1)} × ${currentMesh.height.toFixed(1)} × ${currentMesh.depth.toFixed(1)} mm`} />
          <Readout label="Resolution" value={quality === "draft" ? "Draft preview" : "Final mesh"} />
          <Readout label="Components" value={String(currentMesh.components)} />
        </Readouts> : <p className="lab-help">Measurements appear when the mesh is ready.</p>)}
        {active === "Sound Lab" && <SoundReadout features={features ?? current.audio} />}
        {active === "Physics Lab" && (selectedResult ? <>
          <div className="lab-actions">
            <button onClick={() => {
              updateCurrent(selectedResult.after); setComparison(selectedResult.before); setScenario(selectedResult.scenario);
            }}>Show before and after</button>
            {state.results.length > 1 && <label className="lab-inline-field">Previous run <select value={state.results.indexOf(selectedResult)} onChange={(e) => setResult(state.results[Number(e.target.value)])}>
              {state.results.map((entry, i) => <option key={i} value={i}>{entry.scenario} · {entry.after.id}</option>)}
            </select></label>}
          </div>
          <Comparison result={selectedResult} />
        </> : <p className="lab-help">Run optimization to compare material volume, mass, wall thickness and relative score.</p>)}
        {active === "Connected Cases" && (group.length ? <div className="lab-specimens">{group.map((dna, i) => (
          <button key={dna.id} className="lab-specimen-button" aria-pressed={!groupView && dna.id === current.id} onClick={() => choose(dna)}>
            <Specimen dna={dna} /><span>{i+1} · {phoneName(dna)}</span>
          </button>))}</div> : <p className="lab-help">Choose participant devices and generate a composition.</p>)}
        {active === "Life Timeline" && (state.timeline.length ? <ul className="lab-history">{state.timeline.map(({ dna, created }, i) =>
          <li key={created + i}><span><strong>{new Date(created).toLocaleDateString()}</strong><small>{dna.life.length} event motifs · {dna.id}</small></span>
            <div className="lab-actions"><button onClick={() => choose(dna)}>Restore</button><button aria-pressed={comparison?.id === dna.id} onClick={() => compare(dna)}>Compare</button>
              <button onClick={() => exportDNA(dna)}>DNA</button></div></li>)}</ul>
          : <p className="lab-help">Generate a version from selected events to start your case timeline.</p>)}
        {active === "Evolution Lab" && <>
          <div className="lab-specimens">{specimens.map((dna) => <div className="lab-specimen-card" key={dna.id}>
            <button className="lab-specimen-button" aria-pressed={dna.id === current.id} onClick={() => choose(dna)}>
              <Specimen dna={dna} /><span>{dna.genes.family}</span>
            </button>
            <button className="lab-parent" aria-pressed={parents.some((p) => p.id === dna.id)} onClick={() => selectParent(dna)}>Parent</button>
            <button className="lab-parent" disabled={dna.id === current.id} aria-pressed={comparison?.id === dna.id} onClick={() => compare(dna)}>Compare</button>
          </div>)}</div>
          <details className="lab-tree" open><summary>Family tree · {current.id}</summary>
            <FamilyBranch dna={current} known={ancestry} choose={choose} depth={0} />
            <p className="lab-help">{current.mutations.length ? `Mutations: ${current.mutations.map((gene) => geneLabels[gene]).join(", ")}` : "No recorded mutations."}</p>
            {!!Object.keys(current.inherited).length && <details><summary>Inherited genes</summary><Readouts>
              {Object.entries(current.inherited).map(([gene, value]) => <Readout key={gene} label={geneLabels[gene as Gene]} value={value} />)}
            </Readouts></details>}
          </details>
        </>}
        {active === "Saved Designs" && (state.favorites.length ? <ul className="lab-history">{state.favorites.map((dna) =>
          <li key={dna.id}><span><strong>{dna.genes.family} · {phoneName(dna)}</strong><small>{dna.id} · Generation {dna.generation}</small></span>
            <div className="lab-actions"><button onClick={() => choose(dna)}>Restore</button><button aria-pressed={comparison?.id === dna.id} onClick={() => compare(dna)}>Compare</button>
              <button onClick={() => exportDNA(dna)}>DNA</button><button onClick={() => toggleFavorite(dna)}>Remove</button></div></li>)}</ul>
          : <p className="lab-help">Saved designs appear here. Use Save design to keep the active recipe in this browser.</p>)}
      </section>
    </section>
    <aside className={`lab-inspector ${active === "Design Studio" ? "lab-recipe" : ""}`} aria-label={`${active} controls`}>
      {active !== "Design Studio" && <h2>{active === "Evolution Lab" ? "Breeding controls" : active === "Saved Designs" ? "Library settings" : "Generation settings"}</h2>}
      {active === "Design Studio" && <RecipeControls dna={current} update={updateCurrent} surface={look} onSurface={setLook} inspect={inspectStructure} />}
      {active === "Life Timeline" && <LifeControls events={state.events}
        onChange={(events) => setState((draft) => ({ ...draft, events }))} generate={version} notice={notice} />}
      <SoundControls key={soundSession} active={active === "Sound Lab"} layer={current.audio} features={features} setFeatures={setFeatures} onApply={updateAudio} notice={notice} />
      {active === "Life Timeline" && !!current.life.length && <button onClick={() => {
        updateCurrent(revise(current, { life: [] })); notice("Life motifs removed from the active case.");
      }}>Clear active life motifs</button>}
      {active === "Connected Cases" && <ConnectedControls group={group} generate={createGroup} onDetach={() => {
        updateCurrent(revise(current, { group: undefined })); setArranged(false); notice("Active case detached. The saved composition is still available.");
      }} />}
      {active === "Physics Lab" && <PhysicsControls dna={current} scenario={scenario} setScenario={setScenario} heat={heat}
        setHeat={setHeat} update={updateCurrent} onResult={onResult} notice={notice} />}
      {active === "Evolution Lab" && <div className="lab-stack">
        <div className="lab-actions">
          <button onClick={() => evolve(false)}>New population</button>
          <button aria-pressed={parents.some((p) => p.id === current.id)} onClick={() => selectParent(current)}>Use active as parent</button>
        </div>
        <Readouts><Readout label="First parent" value={parents[0]?.id ?? "Choose a specimen"} /><Readout label="Second parent" value={parents[1]?.id ?? "Choose a specimen"} /></Readouts>
        <Select label="Mutation strength" value={mutation} options={["Low","Medium","High"] as const} onChange={setMutation} />
        <fieldset className="lab-locks"><legend>Lock genes to first parent</legend>{geneNames.map((gene) =>
          <label key={gene}><input type="checkbox" checked={locks.includes(gene)} onChange={(e) =>
            setLocks(e.target.checked ? [...locks, gene] : locks.filter((item) => item !== gene))} />{geneLabels[gene]}</label>)}</fieldset>
        <button className="lab-primary" disabled={parents.length !== 2} onClick={() => evolve(true)}>Breed six offspring</button>
        <button disabled={!parents.length} onClick={() => compare(parents[0])}>Compare with first parent</button>
        <button onClick={() => { if (specimens[0]) choose(specimens[0]); }} disabled={!specimens.length}>Restore shown population</button>
      </div>}
      {active === "Saved Designs" && <div className="lab-stack">
        <label className="lab-button lab-primary">Import Case DNA<input type="file" accept=".json,application/json" onChange={async (e) => {
          const file = e.target.files?.[0]; e.target.value = "";
          if (!file) return;
          try {
            if (file.size > 131072) throw new Error("Choose a Case DNA file under 128 KB.");
            choose(readDNA(JSON.parse(await file.text()))); notice("Case DNA imported. Save it to add it to your library.");
          } catch (error) { notice((error as Error).message); }
        }} /></label>
        <button onClick={() => exportDNA()}>Export current DNA</button>
        <button onClick={() => {
          if (!window.confirm("Delete this browser’s generative recipes, saved designs, optimization results and life events?")) return;
          try {
            localStorage.removeItem(STORAGE_KEY); recognized.current = true;
            setState({ ...emptyLab, salt: crypto.randomUUID() }); setResult(undefined); setGeneration(0); setParents([]); setComparison(undefined);
            setFeatures(undefined); resetSoundSession((value) => value + 1); notice("Local generative lab data cleared.");
          } catch (error) { notice((error as Error).message); }
        }}>Clear local lab data</button>
        <p className="lab-help">The library is stored in this browser. DNA files can reproduce the recipe on another device running the same generator version.</p>
      </div>}
    </aside>
  </main>;
}

function FamilyBranch({ dna, known, choose, depth }: { dna: CaseDNA; known: Map<string, CaseDNA>; choose: (dna: CaseDNA) => void; depth: number }) {
  if (!dna.parents.length) return <p className="lab-help">Generation {dna.generation} · Original ancestor</p>;
  return <ul className="lab-branch">{dna.parents.map((id) => {
    const parent = known.get(id);
    return <li key={id}>{parent ? <>
      <button onClick={() => choose(parent)}>{id} · Gen {parent.generation} · {parent.genes.family}</button>
      {depth < 2 && !!parent.parents.length && <details><summary>Earlier ancestors</summary>
        <FamilyBranch dna={parent} known={known} choose={choose} depth={depth+1} /></details>}
    </> : <span>{id} · DNA recipe unavailable in this library</span>}</li>;
  })}</ul>;
}
