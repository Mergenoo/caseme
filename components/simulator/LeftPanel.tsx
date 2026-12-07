"use client";

import { useShallow } from "zustand/react/shallow";
import { CASE_TYPES, FINISHES, FINISH_SURCHARGE, PHONES, formatPrice } from "@/lib/catalog";
import { useSim } from "@/lib/store";
import type { FinishId, PhoneModelId } from "@/lib/types";
import ColorOptions from "./ColorOptions";

export default function LeftPanel() {
  const { phoneId, caseId, finishId, caseColor, updateConfig, setCase } = useSim(useShallow(
    ({ phoneId, caseId, finishId, caseColor, updateConfig, setCase }) =>
      ({ phoneId, caseId, finishId, caseColor, updateConfig, setCase }),
  ));
  const selectedCase = CASE_TYPES.find((option) => option.id === caseId)!;

  return (
    <section className="studio-panel case-settings" id="case-settings" aria-labelledby="case-settings-title">
      <h2 id="case-settings-title">Case settings</h2>
      <label className="studio-field">
        <span>Phone model</span>
        <select value={phoneId} onChange={(e) => updateConfig({ phoneId: e.target.value as PhoneModelId })}>
          {PHONES.map((phone) => <option key={phone.id} value={phone.id}>{phone.name}</option>)}
        </select>
      </label>
      <label className="studio-field">
        <span>Case style</span>
        <select value={caseId} onChange={(e) => {
          const style = CASE_TYPES.find((option) => option.id === e.target.value);
          if (style) setCase(style.id);
        }}>
          {CASE_TYPES.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
        </select>
        <small>{selectedCase.description}</small>
      </label>
      <label className="studio-field">
        <span>Finish</span>
        <select value={finishId} onChange={(e) => updateConfig({ finishId: e.target.value as FinishId })}>
          {FINISHES.map((finish) => (
            <option key={finish.id} value={finish.id}>
              {finish.name}{FINISH_SURCHARGE[finish.id] > 0 ? ` (+${formatPrice(FINISH_SURCHARGE[finish.id])})` : ""}
            </option>
          ))}
        </select>
      </label>
      <div className="studio-field">
        <span>Case color</span>
        <ColorOptions label="Case color" value={caseColor} onChange={(color) => updateConfig({ caseColor: color })} />
      </div>
    </section>
  );
}
