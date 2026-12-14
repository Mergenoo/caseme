"use client";

import type { ReactNode } from "react";
import { PHONES } from "@/lib/catalog";
import type { PhoneModelId } from "@/lib/types";

export function Select<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly T[]; onChange: (value: T) => void;
}) {
  return <label className="lab-field">{label}<select value={value} onChange={(event) => onChange(event.target.value as T)}>
    {options.map((option) => <option key={option}>{option}</option>)}
  </select></label>;
}
export function PhoneSelect({ value, onChange, label = "Phone model" }: { value: PhoneModelId; onChange: (phone: PhoneModelId) => void; label?: string }) {
  return <label className="lab-field">{label}<select value={value} onChange={(event) => onChange(event.target.value as PhoneModelId)}>
    {PHONES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
  </select></label>;
}
export function Slider({ label, value, onChange, min = 0, max = 1, step = 0.01, unit }: {
  label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; unit?: string;
}) {
  return <label className="lab-slider"><span>{label}<output>{unit ? `${value.toFixed(2)} ${unit}` : `${Math.round(value * 100)}%`}</output></span>
    <input type="range" min={min} max={Math.max(min, max)} step={step} value={value} onChange={(e) => onChange(e.target.valueAsNumber)} />
  </label>;
}
export function Readouts({ children }: { children: ReactNode }) {
  return <dl className="lab-readouts">{children}</dl>;
}
export function Readout({ label, value }: { label: string; value: string }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}
