"use client";

import { useEffect, useRef, useState } from "react";
import { audioDefaults, decodeMono, demoAudio, encodeWav, samples, type AudioFeatures } from "@/lib/lab/audio";
import { soundModes, type AudioLayer } from "@/lib/lab/dna";
import { startJob } from "@/lib/lab/jobs";
import { Readout, Readouts, Select, Slider } from "./Fields";

type Clip = ReturnType<typeof demoAudio> & { name: string };
const settingKeys = ["intensity", "density", "depth", "smoothing", "symmetry", "direction"] as const;
const settings = { intensity: "Intensity", density: "Pattern density", depth: "Relief depth", smoothing: "Smoothing", symmetry: "Symmetry", direction: "Direction" };
type Settings = Pick<AudioLayer, "mode" | typeof settingKeys[number]>;

export function Waveform({ features }: { features: AudioFeatures | undefined }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g || !features) return;
    g.clearRect(0, 0, 640, 96);
    g.fillStyle = "#d1d8cd"; g.fillRect(0, 48, 640, 1);
    g.fillStyle = "#456453";
    features.wave.forEach((sample, i) => {
      const amplitude = Math.max(2, Math.abs(sample) * 42);
      g.fillRect(i * 13.33 + 2, sample < 0 ? 48 : 48 - amplitude, 8.5, amplitude);
    });
    g.fillStyle = "#8e7764";
    features.beats.forEach((at) => g.fillRect(at * 639, 0, 2, 10));
  }, [features]);
  return features ? <canvas ref={ref} width={640} height={96} role="img" aria-label="Selected segment waveform and detected onsets" /> : null;
}

export default function SoundControls({ active, layer, onApply, notice, features, setFeatures }: {
  active: boolean; layer?: AudioLayer; onApply: (audio: AudioLayer | undefined) => void; notice: (text: string) => void;
  features: AudioFeatures | undefined; setFeatures: (value: AudioFeatures | undefined) => void;
}) {
  const [clip, setClip] = useState<Clip>();
  const [from, setFrom] = useState(0), [to, setTo] = useState(0);
  const [source, setSource] = useState<string>();
  const [setting, setSetting] = useState<Settings>(audioDefaults);
  const [sample, setSample] = useState<typeof samples[number]>(samples[0]);
  const [recording, setRecording] = useState(false), [busy, setBusy] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null), streamRef = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const working = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
      if (recorder.current?.state === "recording") recorder.current.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);
  useEffect(() => {
    if (!active) {
      audio.current?.pause();
      if (recorder.current?.state === "recording") recorder.current.stop();
    }
  }, [active]);
  useEffect(() => {
    setSetting(layer ? { mode: layer.mode, intensity: layer.intensity, density: layer.density, depth: layer.depth,
      smoothing: layer.smoothing, symmetry: layer.symmetry, direction: layer.direction } : audioDefaults);
  }, [layer]);
  useEffect(() => {
    if (!clip) return;
    const url = URL.createObjectURL(encodeWav(clip.pcm, clip.rate, from, to));
    setSource(url);
    return () => URL.revokeObjectURL(url);
  }, [clip, from, to]);
  useEffect(() => {
    if (!clip) return;
    let job: ReturnType<typeof startJob<"audio">> | undefined;
    setBusy(true);
    const pending = setTimeout(() => {
      try {
        job = startJob<"audio">({ kind: "audio", pcm: clip.pcm.subarray(0, Math.ceil(to * clip.rate)), rate: clip.rate, from, to });
        job.promise.then(setFeatures).catch((error: Error) => {
          if (error.name !== "AbortError") { setFeatures(undefined); notice(error.message); }
        }).finally(() => { if (job) setBusy(false); });
      } catch (error) { setBusy(false); notice((error as Error).message); }
    }, 130);
    return () => { clearTimeout(pending); const old = job; job = undefined; old?.cancel(); };
  }, [clip, from, to, setFeatures, notice]);

  function load(next: Clip) {
    setFrom(0); setTo(Math.min(next.duration, 30)); setFeatures(undefined); setClip(next);
  }
  async function decode(blob: Blob, name: string) {
    if (blob.size > 30 * 1024 * 1024) throw new Error("Choose an audio file smaller than 30 MB.");
    const context = new AudioContext({ sampleRate: 22050 });
    try {
      const decoded = await context.decodeAudioData(await blob.arrayBuffer());
      if (decoded.duration < 0.25 || decoded.duration > 180) throw new Error("Use audio between 0.25 seconds and 3 minutes.");
      if (mounted.current) load({ ...decodeMono(decoded), name });
    } finally { await context.close(); }
  }
  async function record() {
    if (recorder.current?.state === "recording") { recorder.current.stop(); return; }
    if (working.current) return;
    working.current = true;
    let stream: MediaStream | undefined;
    try {
      if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") throw new Error("Microphone capture needs HTTPS or localhost and a supported browser.");
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream;
      const device = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.current = device;
      device.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      device.onerror = () => notice("Microphone recording failed. Try uploading a clip.");
      device.onstop = () => {
        if (timer.current) clearTimeout(timer.current);
        stream?.getTracks().forEach((track) => track.stop());
        recorder.current = null;
        if (!mounted.current) return;
        setRecording(false);
        decode(new Blob(chunks, { type: device.mimeType }), "Microphone recording").catch((e: Error) => notice(e.message));
      };
      device.start(); setRecording(true);
      timer.current = setTimeout(() => { if (device.state === "recording") device.stop(); }, 60000);
    } catch (e) { stream?.getTracks().forEach((track) => track.stop()); notice((e as Error).message); }
    finally { working.current = false; }
  }
  const current = clip ? features : layer;
  return (
    <div className="lab-stack" hidden={!active}>
      <p className="lab-help">Audio stays in this browser. Case DNA stores only the derived signal features.</p>
      <Select label="Demo sample" value={sample} options={samples} onChange={setSample} />
      <div className="lab-actions">
        <button onClick={() => load({ ...demoAudio(sample), name: sample })}>Load demo</button>
        <label className="lab-button">Upload audio<input type="file" accept="audio/*,.wav,.mp3,.m4a,.ogg,.webm" onChange={(e) => {
          const file = e.target.files?.[0]; e.target.value = "";
          if (file) decode(file, file.name).catch((error: Error) => notice(error.message));
        }} /></label>
        <button onClick={record}>{recording ? "Stop recording" : "Record microphone"}</button>
      </div>
      {clip && <>
        <strong className="lab-filename">{clip.name}</strong>
        <audio controls ref={audio} src={source} preload="metadata" aria-label="Play selected audio segment" />
        <Slider label="Segment start" value={from} min={Math.max(0, to - 30)} max={to - 0.25} step={0.01} unit="s" onChange={setFrom} />
        <Slider label="Segment end" value={to} min={from + 0.25} max={Math.min(from + 30, clip.duration)} step={0.01} unit="s" onChange={setTo} />
      </>}
      <Select label="Geometry mode" value={setting.mode} options={soundModes} onChange={(mode) => setSetting({ ...setting, mode })} />
      {settingKeys.map((key) => <Slider key={key} label={settings[key]} value={setting[key]} onChange={(value) => setSetting({ ...setting, [key]: value })} />)}
      <button className="lab-primary" disabled={!current || busy} onClick={() => {
        if (current) onApply({ ...current, ...setting });
      }}>{busy ? "Analyzing…" : "Apply sound relief"}</button>
      <div className="lab-actions">
        <button disabled={!layer} onClick={() => onApply(undefined)}>Clear sound layer</button>
        <button disabled={!clip || recording} onClick={() => { setClip(undefined); setFeatures(undefined); setSource(undefined); setBusy(false); }}>Forget audio</button>
      </div>
    </div>
  );
}

export function SoundReadout({ features }: { features?: AudioFeatures }) {
  return features ? <>
    <Waveform features={features} />
    <div className="lab-spectrum" role="img" aria-label="Twelve logarithmic frequency bands, low to high">
      {features.bands.map((value, i) => <span key={i} style={{ height: `${Math.max(2, value * 100)}%` }} title={`Band ${i+1}: ${Math.round(value*100)}%`} />)}
    </div>
    <Readouts>
      <Readout label="Estimated tempo" value={features.tempo ? `${features.tempo} BPM` : "No stable estimate"} />
      <Readout label="Dominant frequency" value={`${features.dominant} Hz`} />
      <Readout label="Spectral centroid" value={`${features.centroid} Hz`} />
      <Readout label="Bass share" value={`${Math.round(features.bass * 100)}%`} />
      <Readout label="Dynamic spread" value={`${Math.round(features.range * 100)}%`} />
    </Readouts>
  </> : <p className="lab-help">Load a demo, upload a clip, or record a sound to analyze a segment.</p>;
}
