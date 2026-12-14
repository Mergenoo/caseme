"use client";

import Link from "next/link";
import { ArrowLeft, Download, Save } from "lucide-react";
import { DRAFT_KEY, getConfig, type Draft } from "@/lib/designStorage";
import { STUDIO_PATH } from "@/lib/starters";
import { useSim } from "@/lib/store";

export default function HeaderBar() {
  const actions = useSim((state) => state.actions);
  const message = useSim((state) => state.message);
  const setMessage = useSim((state) => state.setMessage);

  function save() {
    if (!actions) return;
    try {
      const draft: Draft = { version: 1, config: getConfig(useSim.getState()), artwork: actions.serialize() };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      if (new URLSearchParams(window.location.search).has("starter")) {
        window.history.replaceState(window.history.state, "", STUDIO_PATH + window.location.hash);
      }
      setMessage("Design saved in this browser.");
    } catch {
      setMessage("Could not save the design in this browser. You can still download the PNG.");
    }
  }

  function download() {
    if (!actions) return;
    try {
      const link = document.createElement("a");
      link.href = actions.renderArtwork();
      link.download = `mecase-${useSim.getState().phoneId}-artwork.png`;
      link.click();
      setMessage("Artwork PNG downloaded.");
    } catch {
      setMessage("Could not export the artwork. Check your images and try again.");
    }
  }

  return (
    <header className="studio-header">
      <div className="studio-header-row">
        <Link href="/" className="studio-home"><ArrowLeft size={17} aria-hidden="true" /> mecase</Link>
        <h1>Case Studio</h1>
        <div className="studio-header-actions">
          <Link href="/design-lab" className="studio-button">Generative Design Lab ↗</Link>
          <button className="studio-button" onClick={save} disabled={!actions}><Save size={16} aria-hidden="true" /> Save design</button>
          <button className="studio-button studio-primary" onClick={download} disabled={!actions}><Download size={16} aria-hidden="true" /> Download PNG</button>
        </div>
      </div>
      <p className="studio-status" role="status">{message}</p>
    </header>
  );
}
