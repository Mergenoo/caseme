"use client";

import { Component, type ReactNode, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { RotateCcw } from "lucide-react";
import { CANVAS_H, CANVAS_W, PHONES } from "@/lib/catalog";
import { getCanvasSource } from "@/lib/canvasBridge";
import type { Starter } from "@/lib/starters";
import { useSim } from "@/lib/store";
import CameraGuide from "./CameraGuide";
import HeaderBar from "./HeaderBar";
import LeftPanel from "./LeftPanel";
import RightPanel from "./RightPanel";

const PhoneViewer = dynamic(() => import("./PhoneViewer"), {
  ssr: false,
  loading: () => <p className="preview-message" role="status">Loading 3D preview…</p>,
});

class PreviewBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function FlatPreview() {
  const preview = useRef<HTMLCanvasElement>(null);
  const color = useSim((state) => state.caseColor);
  useEffect(() => {
    const canvas = preview.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    function paint() {
      const source = getCanvasSource();
      context!.clearRect(0, 0, CANVAS_W, CANVAS_H);
      if (source) context!.drawImage(source, 0, 0, CANVAS_W, CANVAS_H);
    }

    paint();
    return useSim.subscribe((state, previous) => {
      if (state.textureVersion !== previous.textureVersion) paint();
    });
  }, []);

  return (
    <div className="flat-frame">
      <canvas ref={preview} className="flat-preview" width={CANVAS_W} height={CANVAS_H}
        style={{ backgroundColor: color }} role="img" aria-label="Flat preview of the case artwork" />
      <CameraGuide />
    </div>
  );
}

function PreviewPanel() {
  const [mode, setMode] = useState<"3d" | "flat">("3d");
  const [available, setAvailable] = useState<boolean | null>(null);
  const [reset, setReset] = useState(0);
  const phoneId = useSim((state) => state.phoneId);
  const phone = PHONES.find((option) => option.id === phoneId)!;

  useEffect(() => {
    try {
      const context = document.createElement("canvas").getContext("webgl2");
      setAvailable(Boolean(context));
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      setAvailable(false);
    }
  }, []);

  const showing3D = mode === "3d" && available !== false;
  return (
    <section className="studio-panel preview-panel" aria-labelledby="preview-title">
      <div className="preview-header">
        <div>
          <h2 id="preview-title">Case preview</h2>
          <p>{phone.name}</p>
        </div>
        <div className="preview-modes" aria-label="Preview mode" role="group">
          <button className="studio-button" aria-pressed={showing3D} disabled={available === false} onClick={() => setMode("3d")}>3D</button>
          <button className="studio-button" aria-pressed={!showing3D} onClick={() => setMode("flat")}>Flat</button>
        </div>
      </div>
      <div className="preview-stage">
        {showing3D && available ? (
          <PreviewBoundary onFail={() => setAvailable(false)}>
            <PhoneViewer reset={reset} />
          </PreviewBoundary>
        ) : showing3D ? <p className="preview-message" role="status">Preparing preview…</p> : <FlatPreview />}
      </div>
      <div className="preview-footer">
        <p>{available === false ? "3D is unavailable on this device. Flat preview is active."
          : showing3D ? "Drag to rotate. Scroll or pinch to zoom."
            : "Flat view shows the artwork and base color."}</p>
        {showing3D && <button className="studio-button" onClick={() => setReset((value) => value + 1)}>
          <RotateCcw size={15} aria-hidden="true" /> Reset view
        </button>}
      </div>
    </section>
  );
}

export default function Simulator({ starter }: { starter?: Starter }) {
  return (
    <div className="studio">
      <HeaderBar />
      <nav className="studio-jump" aria-label="Studio sections">
        <a href="#case-settings">Case settings</a>
        <a href="#artwork">Edit artwork</a>
      </nav>
      <main className="studio-grid">
        <PreviewPanel />
        <LeftPanel />
        <RightPanel starter={starter} />
      </main>
    </div>
  );
}
