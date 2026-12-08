"use client";

import { useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Canvas, FabricImage, FabricObject, IText } from "fabric";
import { ImagePlus, RotateCw, Type } from "lucide-react";
import { CANVAS_H, CANVAS_W, FONTS, PHONES } from "@/lib/catalog";
import { setCanvasSource } from "@/lib/canvasBridge";
import { getSavedDraft, readDraft } from "@/lib/designStorage";
import { createStarterLayers } from "@/lib/starterArtwork";
import type { Starter } from "@/lib/starters";
import { defaultConfig, useSim } from "@/lib/store";
import CameraGuide from "./CameraGuide";
import ColorOptions from "./ColorOptions";

const MIN_SIZE = 48;
const MAX_UPLOAD_SIZE = 20 * 1024 * 1024;

function constrain(object: FabricObject) {
  const bounds = object.getBoundingRect();
  const clamp = (start: number, size: number, limit: number) =>
    Math.min(Math.max(start, Math.min(0, limit - size)), Math.max(0, limit - size));
  object.set({
    left: object.left + clamp(bounds.left, bounds.width, CANVAS_W) - bounds.left,
    top: object.top + clamp(bounds.top, bounds.height, CANVAS_H) - bounds.top,
  });
  object.setCoords();
}

function loadImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
        const bitmap = document.createElement("canvas");
        bitmap.width = Math.max(1, Math.round(image.naturalWidth * scale));
        bitmap.height = Math.max(1, Math.round(image.naturalHeight * scale));
        bitmap.getContext("2d")!.drawImage(image, 0, 0, bitmap.width, bitmap.height);
        resolve(bitmap.toDataURL("image/webp", 0.86));
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image could not be decoded"));
    };
    image.src = url;
  });
}

export default function DesignCanvas({ starter }: { starter?: Starter }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const elRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadingRef = useRef(false);
  const [selected, setSelected] = useState<FabricObject | null>(null);
  const [layers, setLayers] = useState<FabricObject[]>([]);
  const [drag, setDrag] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [, redrawControls] = useState(0);
  const { caseColor, canvasBg, actions, bumpTexture, registerActions, setMessage, updateConfig } = useSim(useShallow(
    ({ caseColor, canvasBg, actions, bumpTexture, registerActions, setMessage, updateConfig }) =>
      ({ caseColor, canvasBg, actions, bumpTexture, registerActions, setMessage, updateConfig }),
  ));

  useEffect(() => {
    const host = hostRef.current;
    const element = elRef.current;
    if (!host || !element) return;

    const c = new Canvas(element, {
      width: CANVAS_W, height: CANVAS_H, preserveObjectStacking: true, selection: false,
    });
    fabricRef.current = c;
    const controller = new AbortController();

    Object.assign(FabricObject.ownDefaults, {
      cornerSize: 14, touchCornerSize: 28, transparentCorners: false, cornerColor: "#3e6152",
      cornerStyle: "circle", borderColor: "#3e6152", padding: 4,
    });

    const resize = new ResizeObserver(() => {
      c.setDimensions({ width: host.clientWidth, height: host.clientHeight }, { cssOnly: true });
      c.calcOffset();
    });
    resize.observe(host);

    const syncLayers = () => setLayers([...c.getObjects()]);
    const syncSelection = () => setSelected(c.getActiveObject() ?? null);
    const syncControls = () => redrawControls((value) => value + 1);
    c.on("object:moving", ({ target }) => constrain(target));
    c.on("object:rotating", ({ target }) => constrain(target));
    c.on("object:modified", ({ target }) => { constrain(target); syncControls(); });
    c.on("object:scaling", ({ target }) => {
      const min = Math.max(MIN_SIZE / target.width, MIN_SIZE / target.height);
      target.set({ scaleX: Math.max(target.scaleX, min), scaleY: Math.max(target.scaleY, min) });
      constrain(target);
      syncControls();
    });
    c.on("after:render", bumpTexture);
    c.on("object:added", syncLayers);
    c.on("object:removed", syncLayers);
    c.on("selection:created", syncSelection);
    c.on("selection:updated", syncSelection);
    c.on("selection:cleared", syncSelection);
    c.on("text:changed", syncControls);
    setCanvasSource(c.lowerCanvasEl);
    c.renderAll();

    async function restore() {
      const { signal } = controller;
      let config = defaultConfig;
      let notice = "";
      try {
        if (starter) {
          config = { ...defaultConfig, ...starter.config };
          c.add(...createStarterLayers(starter));
          notice = `${starter.name} opened. Save your changes to keep this design in this browser.`;
        }
        const raw = starter ? null : getSavedDraft(localStorage);
        if (raw) {
          const { draft, missingImages, changedPhone } = readDraft(raw);
          await c.loadFromJSON(draft.artwork, undefined, { signal });
          config = draft.config;
          notice = "Saved design loaded.";
          if (changedPhone) {
            const phone = PHONES.find(({ id }) => id === config.phoneId);
            notice += ` Preview switched to ${phone?.name} because the previous model is no longer supported.`;
          }
          if (missingImages) notice += " Upload any older images again.";
        }
      } catch {
        if (signal.aborted) return;
        notice = "The saved design could not be opened. You can start a new one.";
      }
      if (signal.aborted) return;
      updateConfig(config);
      c.backgroundColor = config.canvasBg ?? "";
      c.renderAll();
      registerActions({
        serialize: () => c.toJSON(),
        renderArtwork: () => {
          const width = 720;
          c.backgroundColor = useSim.getState().canvasBg ?? "";
          c.renderAll();
          const result = document.createElement("canvas");
          result.width = width;
          result.height = Math.round(width * CANVAS_H / CANVAS_W);
          const context = result.getContext("2d")!;
          context.fillStyle = useSim.getState().caseColor;
          context.fillRect(0, 0, result.width, result.height);
          context.drawImage(c.lowerCanvasEl, 0, 0, result.width, result.height);
          return result.toDataURL("image/png");
        },
      });
      setMessage(notice);
    }
    void restore();

    return () => {
      controller.abort();
      resize.disconnect();
      registerActions(null);
      setCanvasSource(null);
      fabricRef.current = null;
      void c.dispose();
    };
  }, [bumpTexture, registerActions, setMessage, starter, updateConfig]);

  useEffect(() => {
    const c = fabricRef.current;
    if (!c) return;
    c.backgroundColor = canvasBg ?? "";
    c.requestRenderAll();
  }, [canvasBg]);

  async function upload(file?: File) {
    const c = fabricRef.current;
    if (!file || !c || !actions || uploadingRef.current) return;
    if (file.size > MAX_UPLOAD_SIZE) {
      setMessage("Choose an image under 20 MB.");
      return;
    }

    uploadingRef.current = true;
    setUploading(true);
    try {
      const image = await FabricImage.fromURL(await loadImageFile(file));
      if (fabricRef.current !== c) return;
      const scale = Math.max(CANVAS_W / image.width, CANVAS_H / image.height);
      image.set({
        scaleX: scale, scaleY: scale, left: CANVAS_W / 2, top: CANVAS_H / 2,
        originX: "center", originY: "center",
      });
      c.add(image);
      c.setActiveObject(image);
      c.requestRenderAll();
      setMessage("Image added.");
    } catch {
      if (fabricRef.current === c) setMessage("That image could not be opened. Try a PNG, JPEG, or WebP file.");
    } finally {
      uploadingRef.current = false;
      setUploading(false);
    }
  }

  function addText() {
    const c = fabricRef.current;
    if (!c) return;
    const text = new IText("Your text", {
      left: CANVAS_W / 2, top: CANVAS_H / 2, originX: "center", originY: "center",
      fontFamily: FONTS[0], fontSize: 40, fill: "#211c27", fontWeight: "700",
    });
    c.add(text);
    c.setActiveObject(text);
    c.requestRenderAll();
  }

  function updateSelected(properties: Record<string, unknown>) {
    if (!selected) return;
    selected.set(properties);
    if (selected instanceof IText) selected.initDimensions();
    selected.setCoords();
    constrain(selected);
    fabricRef.current?.requestRenderAll();
    redrawControls((value) => value + 1);
  }

  function removeLayers(all = false) {
    const c = fabricRef.current;
    if (!c) return;
    const objects = all ? c.getObjects() : c.getActiveObjects();
    c.discardActiveObject();
    c.remove(...objects);
    if (all) updateConfig({ canvasBg: null });
    c.requestRenderAll();
  }

  const text = selected instanceof IText ? selected : null;
  const minScale = selected ? Math.max(MIN_SIZE / selected.width, MIN_SIZE / selected.height) : 0.1;
  const canClear = layers.length > 0 || canvasBg !== null;

  return (
    <div className="artwork">
      <div className="artwork-tools">
        <button className="studio-button" disabled={!actions || uploading} onClick={() => fileRef.current?.click()}>
          <ImagePlus size={16} aria-hidden="true" /> {uploading ? "Uploading…" : "Upload image"}
        </button>
        <button className="studio-button" disabled={!actions} onClick={addText}>
          <Type size={16} aria-hidden="true" /> Add text
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden data-testid="upload-input"
          onChange={(event) => { void upload(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
      </div>

      <div
        className="artwork-well" data-dragging={drag}
        onDragOver={(event) => { event.preventDefault(); setDrag(true); }}
        onDragLeave={(event) => {
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDrag(false);
        }}
        onDrop={(event) => { event.preventDefault(); setDrag(false); void upload(event.dataTransfer.files[0]); }}
        onKeyDown={(event) => {
          if (selected && (event.key === "Delete" || event.key === "Backspace") && event.target === event.currentTarget) {
            event.preventDefault();
            removeLayers();
          }
        }}
        tabIndex={0}
        role="group"
        aria-label="Artwork placement canvas. Use the layer controls to select and transform artwork."
      >
        <div className="artwork-canvas" ref={hostRef} style={{ backgroundColor: canvasBg ?? caseColor }}>
          <canvas ref={elRef} />
          <CameraGuide />
        </div>
      </div>

      <p className="artwork-guide-note">Shaded areas mark the camera openings.</p>

      {layers.length > 0 && (
        <div className="studio-field">
          <span>Layers</span>
          <div className="layer-list" role="group" aria-label="Artwork layers">
            {layers.map((layer, index) => (
              <button className="studio-button" key={index} aria-pressed={layer === selected}
                onClick={() => { fabricRef.current?.setActiveObject(layer); fabricRef.current?.requestRenderAll(); }}>
                {layer instanceof IText ? layer.text?.slice(0, 24) || "Empty text" : `${layer instanceof FabricImage ? "Image" : "Graphic"} ${index + 1}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {selected && (
        <div className="artwork-selection">
          {text && (
            <>
              <label className="studio-field">
                <span>Text</span>
                <input value={text.text ?? ""} maxLength={100} onChange={(event) => updateSelected({ text: event.target.value })} />
              </label>
              <label className="studio-field">
                <span>Typeface</span>
                <select value={text.fontFamily} onChange={(event) => updateSelected({ fontFamily: event.target.value })}>
                  {[...new Set([...FONTS, text.fontFamily])].map((font) => <option key={font}>{font}</option>)}
                </select>
              </label>
              <ColorOptions label="Text color" value={String(text.fill)} onChange={(color) => updateSelected({ fill: color })} />
            </>
          )}
          <label className="studio-field">
            <span>Scale</span>
            <input type="range" min={minScale} max={Math.max(minScale * 4, selected.scaleX, 4)}
              step="any" value={Math.max(selected.scaleX, minScale)}
              onChange={(event) => updateSelected({ scaleX: +event.target.value, scaleY: +event.target.value })} />
          </label>
          <div className="artwork-tools">
            <button className="studio-button" onClick={() => updateSelected({
              left: CANVAS_W / 2, top: CANVAS_H / 2, originX: "center", originY: "center",
            })}>Center</button>
            <button className="studio-button" onClick={() => {
              const bounds = selected.getBoundingRect();
              if (!bounds.width || !bounds.height) return;
              const scale = Math.max(CANVAS_W / bounds.width, CANVAS_H / bounds.height);
              updateSelected({
                scaleX: selected.scaleX * scale, scaleY: selected.scaleY * scale,
                left: CANVAS_W / 2, top: CANVAS_H / 2, originX: "center", originY: "center",
              });
            }}>Fill</button>
            <button className="studio-button" onClick={() => updateSelected({ angle: (selected.angle + 90) % 360 })}>
              <RotateCw size={15} aria-hidden="true" /> Rotate
            </button>
            <button className="studio-button text-action" onClick={() => removeLayers()}>Delete layer</button>
          </div>
        </div>
      )}

      <details className="artwork-background">
        <summary>Artwork background</summary>
        <ColorOptions label="Artwork background" value={canvasBg} onChange={(color) => updateConfig({ canvasBg: color })} />
        <button className="studio-button" aria-pressed={canvasBg === null}
          onClick={() => updateConfig({ canvasBg: null })}>Use case color</button>
      </details>
      {canClear && <button className="clear-artwork text-action" onClick={() => removeLayers(true)}>Clear artwork</button>}
    </div>
  );
}
