"use client";

import { useState } from "react";
import { eventKinds, parseEvents, type LifeEvent } from "@/lib/lab/layers";
import { Select, Slider } from "./Fields";

export default function LifeControls({ events, onChange, generate, notice }: {
  events: LifeEvent[]; onChange: (events: LifeEvent[]) => void;
  generate: (scale: number) => void; notice: (message: string) => void;
}) {
  const [kind, setKind] = useState<LifeEvent["kind"]>("Walking");
  const [label, setLabel] = useState(""), [date, setDate] = useState(""), [amount, setAmount] = useState(12), [scale, setScale] = useState(0.82);
  return <div className="lab-stack">
    <p className="lab-help">Event details stay on this device. A new version uses the selected events and stores their abstract geometry in Case DNA.</p>
    <form className="lab-stack" onSubmit={(event) => {
      event.preventDefault();
      try {
        onChange([...events, ...parseEvents([{ kind, label, date, amount: kind === "Walking" || kind === "Mood" ? amount : 0 }])]);
        setLabel(""); setDate("");
      } catch (error) { notice((error as Error).message); }
    }}>
      <Select label="Event type" value={kind} options={eventKinds} onChange={(value) => { setKind(value); setAmount(value === "Mood" ? 5 : 12); }} />
      <label className="lab-field">Event name<input required maxLength={120} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Evening walk, birthday, first trip…" /></label>
      <label className="lab-field">Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      {(kind === "Walking" || kind === "Mood") && <label className="lab-field">{kind === "Walking" ? "Walking distance (km)" : "Mood intensity (0–10)"}
        <input type="number" min={0} max={kind === "Mood" ? 10 : 1000} step="0.1" required value={Number.isFinite(amount) ? amount : ""}
          onChange={(e) => setAmount(e.target.valueAsNumber)} />
      </label>}
      <button disabled={events.length >= 32}>Add event</button>
    </form>
    <div className="lab-actions">
      <label className="lab-button">Import events JSON<input type="file" accept=".json,application/json" onChange={async (e) => {
        const file = e.target.files?.[0]; e.target.value = "";
        if (!file) return;
        try {
          if (file.size > 65536) throw new Error("Import an event file under 64 KB.");
          const imported = parseEvents(JSON.parse(await file.text()));
          if (imported.length + events.length > 32) throw new Error("A timeline can contain up to 32 events.");
          onChange([...events, ...imported]); notice(`Imported ${imported.length} events.`);
        } catch (error) { notice((error as Error).message); }
      }} /></label>
      <button disabled={!events.length} onClick={() => {
        if (window.confirm("Delete all raw events stored in this browser? Geometry already saved in designs will be retained.")) onChange([]);
      }}>Delete all events</button>
    </div>
    {!!events.length && <ul className="lab-event-list">{events.map((event) =>
      <li key={event.key}>
        <label><input type="checkbox" checked={event.enabled} onChange={(e) => onChange(events.map((item) => item.key === event.key ? { ...item, enabled: e.target.checked } : item))} />
          <span>{event.label}<small>{event.kind}{event.date ? ` · ${event.date}` : ""}</small></span>
        </label>
        <button onClick={() => onChange(events.filter((item) => item.key !== event.key))} aria-label={`Delete ${event.label}`}>Delete</button>
      </li>)}</ul>}
    <Slider label="Mapping strength" value={scale} onChange={setScale} />
    <button className="lab-primary" disabled={!events.some((event) => event.enabled)} onClick={() => generate(scale)}>Generate timeline version</button>
    <details><summary>Geometry mappings</summary><p className="lab-help">Long walks extend paths. Places create nodes. Travel and activities add routes. Dates and moods add rings, and milestones and memories raise peaks.</p></details>
  </div>;
}
