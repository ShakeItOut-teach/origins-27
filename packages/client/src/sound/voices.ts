/**
 * Les timbres du jeu (ADR 0071), tous fabriqués par le navigateur : aucun fichier, aucune
 * licence. Chaque voix pose ses nœuds dans le graphe à l'instant voulu, puis s'éteint seule.
 */

/** Ce dont les voix ont besoin : le contexte, un hasard semé (décor seulement), deux tampons. */
export interface Kit {
  readonly ac: BaseAudioContext;
  /** Nombre dans [0, 1), d'une suite semée : le même jeu donne la même musique. */
  readonly rnd: () => number;
  readonly noise: AudioBuffer;
  readonly strings: Map<number, AudioBuffer>;
}

/** Une note : sa hauteur (Hz), son instant, son volume, où elle va, et sa durée. */
export interface Note {
  readonly f: number;
  readonly at: number;
  readonly gain: number;
  readonly out: AudioNode;
  readonly len?: number;
}

export const midiToHz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

const SILENT = 0.0001;

/** Une attaque puis une décroissance, sans clic. */
function envelope(gain: GainNode, { at, attack, peak, len }: Env): void {
  gain.gain.setValueAtTime(SILENT, at);
  gain.gain.exponentialRampToValueAtTime(Math.max(peak, SILENT * 2), at + attack);
  gain.gain.exponentialRampToValueAtTime(SILENT, at + attack + len);
}
interface Env {
  readonly at: number;
  readonly attack: number;
  readonly peak: number;
  readonly len: number;
}

interface ToneShape {
  readonly type?: OscillatorType;
  /** Glissé vers cette hauteur, en `glide` secondes. */
  readonly to?: number;
  readonly glide?: number;
  readonly attack?: number;
}

/** Un son pur, éventuellement glissé. */
export function tone(kit: Kit, note: Note, shape: ToneShape = {}): void {
  const { ac } = kit;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const len = note.len ?? 0.3;
  const attack = shape.attack ?? 0.005;
  osc.type = shape.type ?? "sine";
  osc.frequency.setValueAtTime(note.f, note.at);
  if (shape.to !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(shape.to, note.at + (shape.glide ?? len));
  }
  envelope(gain, { at: note.at, attack, peak: note.gain, len });
  osc.connect(gain);
  gain.connect(note.out);
  osc.start(note.at);
  osc.stop(note.at + attack + len + 0.05);
}

/** Un souffle filtré : le grain, le papier, la plume. */
export interface Hiss {
  readonly at: number;
  readonly len: number;
  readonly gain: number;
  readonly out: AudioNode;
  readonly f: number;
  readonly to?: number;
  readonly q?: number;
  readonly filter?: BiquadFilterType;
  readonly attack?: number;
}

export function hiss(kit: Kit, h: Hiss): void {
  const { ac } = kit;
  const src = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  src.buffer = kit.noise;
  filter.type = h.filter ?? "bandpass";
  filter.frequency.setValueAtTime(h.f, h.at);
  if (h.to !== undefined) filter.frequency.exponentialRampToValueAtTime(h.to, h.at + h.len);
  filter.Q.value = h.q ?? 1;
  envelope(gain, { at: h.at, attack: h.attack ?? 0.003, peak: h.gain, len: h.len });
  src.connect(filter);
  filter.connect(gain);
  gain.connect(h.out);
  src.start(h.at, kit.rnd() * 1.5);
  src.stop(h.at + h.len + 0.1);
}

/** Une lame de boîte à musique. */
export function celesta(kit: Kit, note: Note): void {
  const len = note.len ?? 1.6;
  tone(kit, { ...note, len });
  tone(kit, { ...note, f: note.f * 4, len: 0.25, gain: note.gain * 0.15 });
  tone(kit, { ...note, f: note.f * 2, len: 0.5, gain: note.gain * 0.08 }, { type: "triangle" });
}

/** Une cloche de verre ou de bronze (modulation de fréquence). */
export function bell(kit: Kit, note: Note): void {
  const { ac } = kit;
  const len = note.len ?? 3;
  const carrier = ac.createOscillator();
  const mod = ac.createOscillator();
  const depth = ac.createGain();
  const gain = ac.createGain();
  carrier.frequency.value = note.f;
  mod.frequency.value = note.f * 3.5;
  depth.gain.setValueAtTime(note.f * 2.2, note.at);
  depth.gain.exponentialRampToValueAtTime(note.f * 0.05, note.at + len);
  mod.connect(depth);
  depth.connect(carrier.frequency);
  envelope(gain, { at: note.at, attack: 0.004, peak: note.gain, len });
  carrier.connect(gain);
  gain.connect(note.out);
  for (const osc of [carrier, mod]) {
    osc.start(note.at);
    osc.stop(note.at + len + 0.1);
  }
  tone(kit, { ...note, f: note.f * 2.76, len: len * 0.4, gain: note.gain * 0.25 });
}

/** Une corde pincée (Karplus-Strong), calculée une fois par hauteur. */
function stringOf(kit: Kit, f: number): AudioBuffer {
  const key = Math.round(f * 2);
  const kept = kit.strings.get(key);
  if (kept !== undefined) return kept;
  const rate = kit.ac.sampleRate;
  const buffer = kit.ac.createBuffer(1, Math.floor(rate * 2.4), rate);
  const data = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(rate / f));
  const ring = new Float32Array(period).map(() => kit.rnd() * 2 - 1);
  for (let i = 1; i < period; i++) ring[i] = ((ring[i] ?? 0) + (ring[i - 1] ?? 0)) / 2;
  let p = 0;
  for (let i = 0; i < data.length; i++) {
    const q = (p + 1) % period;
    const value = ring[p] ?? 0;
    data[i] = value;
    ring[p] = (value + (ring[q] ?? 0)) * 0.4987;
    p = q;
  }
  kit.strings.set(key, buffer);
  return buffer;
}

export function pluck(kit: Kit, note: Note): void {
  const src = kit.ac.createBufferSource();
  const gain = kit.ac.createGain();
  src.buffer = stringOf(kit, note.f);
  gain.gain.value = note.gain;
  src.connect(gain);
  gain.connect(note.out);
  src.start(note.at);
  src.stop(note.at + 2.4);
}

/** Une timbale lointaine. */
export function drum(kit: Kit, note: Note): void {
  tone(kit, { ...note, len: 1.3 }, { to: note.f * 0.92, glide: 0.4 });
  tone(kit, { ...note, f: note.f * 1.5, len: 0.4, gain: note.gain * 0.3 });
  hiss(kit, { ...note, len: 0.08, gain: note.gain * 0.5, f: 900, filter: "lowpass" });
}

/** Un coup sourd : un tampon sur le papier. */
export function thump(kit: Kit, at: number, gain: number, out: AudioNode): void {
  tone(kit, { f: 130, at, gain, out, len: 0.28 }, { to: 45, glide: 0.14 });
  hiss(kit, { at, len: 0.03, gain: gain * 0.4, out, f: 600, filter: "lowpass" });
}

export function bubble(kit: Kit, note: Note): void {
  tone(kit, { ...note, len: 0.12 }, { to: note.f * 2.6, glide: 0.11, attack: 0.01 });
}

/** Une note de verre, longue et douce. */
export function glass(kit: Kit, note: Note): void {
  tone(kit, { ...note, len: 3.6 }, { attack: 0.025 });
  tone(kit, { ...note, f: note.f * 2.01, len: 1.2, gain: note.gain * 0.12 }, { attack: 0.02 });
}

/** Un cor : deux scies accordées, ouvertes puis refermées par un filtre. */
export function horn(kit: Kit, note: Note): void {
  const { ac } = kit;
  const len = note.len ?? 0.6;
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  filter.type = "lowpass";
  filter.Q.value = 1.5;
  filter.frequency.setValueAtTime(250, note.at);
  filter.frequency.linearRampToValueAtTime(1600, note.at + 0.09);
  filter.frequency.setTargetAtTime(800, note.at + 0.1, 0.2);
  gain.gain.setValueAtTime(0, note.at);
  gain.gain.linearRampToValueAtTime(note.gain, note.at + 0.07);
  gain.gain.setTargetAtTime(0, note.at + len, 0.12);
  for (const detune of [0, 7]) {
    const osc = ac.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = note.f;
    osc.detune.value = detune;
    osc.connect(filter);
    osc.start(note.at);
    osc.stop(note.at + len + 0.9);
  }
  filter.connect(gain);
  gain.connect(note.out);
}

/** Une réverbération fabriquée : un souffle qui s'éteint, en stéréo. */
export function makeReverb(kit: Pick<Kit, "ac" | "rnd">, seconds: number): ConvolverNode {
  const { ac } = kit;
  const rate = ac.sampleRate;
  const length = Math.floor(rate * seconds);
  const buffer = ac.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const fadeIn = Math.min(1, i / (rate * 0.012));
      data[i] = (kit.rnd() * 2 - 1) * Math.pow(1 - i / length, 2.8) * fadeIn;
    }
  }
  const reverb = ac.createConvolver();
  reverb.buffer = buffer;
  return reverb;
}

/** Deux secondes de souffle blanc, partagées par toutes les voix. */
export function makeNoise(kit: Pick<Kit, "ac" | "rnd">): AudioBuffer {
  const buffer = kit.ac.createBuffer(1, kit.ac.sampleRate * 2, kit.ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = kit.rnd() * 2 - 1;
  return buffer;
}
