"use client";

import { useState } from "react";
import { compositions, type CaseDNA, type GroupLayer } from "@/lib/lab/dna";
import type { Member } from "@/lib/lab/layers";
import { PhoneSelect, Select } from "./Fields";

export default function ConnectedControls({ group, generate, onDetach }: {
  group: CaseDNA[];
  generate: (mode: GroupLayer["mode"], members: Member[], layout: "row" | "grid") => void;
  onDetach: () => void;
}) {
  const [members, setMembers] = useState<Member[]>(() => group.length ? group.map(dna =>
    ({ phone: dna.phoneModel, rotation: dna.group?.angle ? 180 : 0 })) : [{ phone: "iphone16pro", rotation: 0 }, { phone: "iphone15", rotation: 0 }]);
  const [mode, setMode] = useState<GroupLayer["mode"]>(group[0]?.group?.mode ?? "Duo");
  const [layout, setLayout] = useState<"row" | "grid">(group.some((dna) => dna.group?.y) ? "grid" : "row");
  const size = (length: number) => setMembers((current) => Array.from({ length }, (_, i) =>
    current[i] ?? { phone: i % 2 ? "iphone15" : "iphone16pro", rotation: 0 }));
  const fixed = mode === "Duo" || mode === "Trio";
  const swap = (from: number, to: number) => setMembers((current) => {
    const next = [...current];
    [next[from], next[to]] = [next[to], next[from]];
    return next;
  });
  return <div className="lab-stack">
    <p className="lab-help">Every participant samples a single master relief. Camera openings interrupt the artwork where they cross it.</p>
    <Select label="Composition" value={mode} options={compositions} onChange={(value) => {
      setMode(value); size(value === "Duo" ? 2 : value === "Trio" ? 3 : value === "Group" ? Math.max(4, members.length) : members.length);
    }} />
    <Select label="Arrangement" value={layout} options={["row", "grid"] as const} onChange={setLayout} />
    {!fixed && <label className="lab-field">Case count<select value={members.length} onChange={(e) => size(Number(e.target.value))}>
      {(mode === "Group" ? [4,5,6] : [2,3,4,5,6]).map((n) => <option key={n}>{n}</option>)}
    </select></label>}
    <ol className="lab-participants">
      {members.map((member, i) => <li key={i}>
        <PhoneSelect label={`Case ${i+1}`} value={member.phone} onChange={(phone) =>
          setMembers(members.map((entry, j) => j === i ? { ...entry, phone } : entry))} />
        <div className="lab-actions">
          <button aria-pressed={member.rotation === 180} onClick={() => setMembers(members.map((entry, j) =>
            j === i ? { ...entry, rotation: entry.rotation === 0 ? 180 : 0 } : entry))}>Rotate 180°</button>
          <button disabled={i === 0} onClick={() => swap(i, i-1)} aria-label={`Move case ${i+1} earlier`}>Move up</button>
          <button disabled={i === members.length-1} onClick={() => swap(i, i+1)} aria-label={`Move case ${i+1} later`}>Move down</button>
        </div>
      </li>)}
    </ol>
    <button className="lab-primary" onClick={() => generate(mode, members, layout)}>{group.length ? "Regenerate composition" : "Generate composition"}</button>
    {!!group.length && <button onClick={onDetach}>Detach active case from composition</button>}
    <p className="lab-help">Life and sound layers stay local to each case. Matching seams come from the shared relief, and display gaps separate the meshes for inspection.</p>
  </div>;
}
