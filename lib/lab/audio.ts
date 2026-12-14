import { clamp, type AudioLayer } from "./dna";

export const audioDefaults = {
  mode: "Waveform", intensity: 0.85, density: 0.55, depth: 0.85, smoothing: 0.3, symmetry: 0, direction: 0.5,
} satisfies Partial<AudioLayer>;
export type AudioFeatures = Omit<AudioLayer, keyof typeof audioDefaults>;
const N = 1024;
function spectrum(samples: Float32Array, start: number, end: number) {
  const real = new Float64Array(N), imag = new Float64Array(N);
  for (let i = 0, j = 0; i < N; i++) {
    real[j] = (start + i < end ? samples[start + i] : 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
    let bit = N >> 1;
    while (bit && (j & bit)) { j ^= bit; bit >>= 1; }
    j ^= bit;
  }
  for (let step = 2; step <= N; step *= 2) {
    for (let i = 0; i < step / 2; i++) {
      const angle = -2 * Math.PI * i / step, c = Math.cos(angle), s = Math.sin(angle);
      for (let j = i; j < N; j += step) {
        const k = j + step / 2, r = c * real[k] - s * imag[k], q = s * real[k] + c * imag[k];
        real[k] = real[j] - r; imag[k] = imag[j] - q;
        real[j] += r; imag[j] += q;
      }
    }
  }
  return real.slice(0, N / 2).map((r, i) => Math.hypot(r, imag[i]));
}
export function analyzeAudio(samples: Float32Array, rate: number, from: number, to: number): AudioFeatures {
  const length = samples.length;
  const start = Math.max(0, Math.floor(from * rate)), end = Math.min(length, Math.floor(to * rate));
  if (end - start < rate * 0.24) throw new Error("Select at least 0.25 seconds of audio.");
  const duration = (end - start) / rate;
  const frames = Math.min(800, Math.ceil(duration * 70)), hop = (end - start) / frames;
  const wave = new Array<number>(48).fill(0), rms = new Array<number>(frames);
  const average = new Float64Array(N / 2), flux = new Float64Array(frames);
  let previous = new Float64Array(N / 2);
  for (let f = 0; f < frames; f++) {
    const offset = Math.floor(start + f * hop), limit = Math.min(end, Math.floor(offset + hop));
    let sum = 0, peak = 0;
    for (let i = offset; i < limit; i++) {
      const sample = samples[i];
      if (Math.abs(sample) > Math.abs(peak)) peak = sample;
      sum += sample * sample;
    }
    const index = Math.min(47, Math.floor(f / frames * 48));
    rms[f] = Math.sqrt(sum / Math.max(1, limit - offset));
    // A signed low-frequency contour of the segment envelope gives a stable physical trace.
    wave[index] += Math.sign(peak) * rms[f] / Math.max(1, Math.ceil(frames / 48));
    const magnitudes = spectrum(samples, offset, end);
    for (let i = 1; i < magnitudes.length; i++) {
      average[i] += magnitudes[i];
      flux[f] += Math.max(0, magnitudes[i] - previous[i]);
    }
    previous = magnitudes;
  }
  const sorted = [...rms].sort((a, b) => a - b), amplitude = Math.max(...wave.map(Math.abs), 1e-6);
  const range = clamp((sorted[Math.floor(frames * 0.95)] - sorted[Math.floor(frames * 0.1)]) * 2);
  let total = 0, bass = 0, center = 0, dominant = 0;
  const bands = new Array<number>(12).fill(0);
  for (let bin = 1; bin < average.length; bin++) {
    const freq = bin * rate / N, power = average[bin];
    total += power; center += freq * power;
    if (freq < 250) bass += power;
    if (power > average[dominant]) dominant = bin;
    const band = Math.min(11, Math.max(0, Math.floor(Math.log2(freq / 38) * 1.35)));
    bands[band] += power;
  }
  if (total < 1e-5) throw new Error("The selected segment is silent. Choose another segment.");
  const top = Math.max(...bands, 1e-6);
  const onsets: number[] = [];
  const avgFlux = flux.reduce((a, b) => a + b, 0) / frames;
  for (let f = 1; f < frames - 1; f++) {
    if (flux[f] > avgFlux * 1.45 && flux[f] >= flux[f-1] && flux[f] > flux[f+1] &&
        (!onsets.length || (f / frames - onsets[onsets.length-1]) * duration > 0.22)) onsets.push(f / frames);
  }
  const intervals = onsets.slice(1).map((beat, i) => (beat - onsets[i]) * duration).sort((a, b) => a - b);
  let tempo = intervals.length ? 60 / intervals[Math.floor(intervals.length / 2)] : 0;
  if (tempo && tempo < 55) tempo *= 2;
  if (tempo > 180) tempo /= 2;
  // Quantize derived values before saving so the recipe is compact and portable.
  const q = (value: number) => Math.round(value * 10000) / 10000;
  const picked = onsets.filter((_, index) => index % Math.ceil(onsets.length / 24) === 0);
  return { wave: wave.map((w) => q(clamp(w / amplitude, -1, 1))), bands: bands.map((b) => q(Math.sqrt(b / top))),
    bass: q(clamp(bass / total)), beats: picked.map(q), tempo: Math.round(clamp(tempo, 0, 240)), range: q(range),
    centroid: Math.round(center / total), dominant: Math.round(dominant * rate / N) };
}

export const samples = ["Soft pulse", "Glass percussion"] as const;
export function demoAudio(which: typeof samples[number]) {
  const rate = 22050, duration = 8, pcm = new Float32Array(rate * duration);
  const percussion = which === "Glass percussion", bpm = percussion ? 138 : 91;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / rate, pulse = t * bpm / 60, phase = pulse % 1, beat = Math.floor(pulse);
    const freq = percussion ? [540, 880, 760, 1120][beat % 4] : [92, 122, 110, 146][beat % 4];
    const envelope = Math.exp(-phase * (percussion ? 10 : 3.7)) * Math.min(1, phase * 70);
    pcm[i] = 0.64 * envelope * (Math.sin(t * freq * Math.PI * 2) + 0.38 * Math.sin(t * (freq * 2.01) * Math.PI * 2));
  }
  return { pcm, rate, duration };
}
export function decodeMono(buffer: AudioBuffer) {
  const pcm = new Float32Array(buffer.length);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const channel = buffer.getChannelData(c);
    for (let i = 0; i < pcm.length; i++) pcm[i] += channel[i] / buffer.numberOfChannels;
  }
  return { pcm, rate: buffer.sampleRate, duration: buffer.duration };
}
export function encodeWav(pcm: Float32Array, rate: number, from = 0, to = pcm.length / rate) {
  const start = Math.floor(from * rate), end = Math.min(pcm.length, Math.floor(to * rate));
  const data = new DataView(new ArrayBuffer(44 + (end - start) * 2));
  const label = (offset: number, text: string) => [...text].forEach((c, i) => data.setUint8(offset + i, c.charCodeAt(0)));
  label(0, "RIFF"); data.setUint32(4, data.byteLength - 8, true); label(8, "WAVE"); label(12, "fmt ");
  data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, 1, true);
  data.setUint32(24, rate, true); data.setUint32(28, rate * 2, true); data.setUint16(32, 2, true); data.setUint16(34, 16, true);
  label(36, "data"); data.setUint32(40, data.byteLength - 44, true);
  for (let i = start; i < end; i++) data.setInt16(44 + (i - start) * 2, clamp(pcm[i], -1, 1) * 32767, true);
  return new Blob([data.buffer], { type: "audio/wav" });
}
