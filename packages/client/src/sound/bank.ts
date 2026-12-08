/**
 * Les sons des réussites et des alertes, calculés d'avance (ADR 0084). Fabriqués en direct, une
 * quinzaine de voix partent d'un coup : un téléphone n'a plus le temps de remplir sa carte son, et
 * le son grésille. Calculés une fois, hors du temps réel, ils ne coûtent plus qu'une lecture. Les
 * gestes (clic, chantier lancé, récolte…), courts, légers et variés, restent fabriqués en direct.
 */
import type { Cue } from "../game/soundCues";
import { EFFECTS } from "./effects";
import type { Kit } from "./voices";

/** Les sons calculés d'avance : les plus longs et les plus chargés. */
export const BANKED = [
  "buildDone",
  "ready",
  "win",
  "lose",
  "tuto",
  "reward",
  "incoming",
  "season",
  "report",
  "alliance",
] as const satisfies readonly Cue[];
export type Banked = (typeof BANKED)[number];

/** Le temps laissé à un son pour s'éteindre, en secondes ; les trois cloches de la saison durent plus. */
export function windowOf(cue: Banked): number {
  return cue === "season" ? 7 : 4;
}

/** Sous ce niveau (−80 dB), la fin d'un son n'est plus que du silence : elle est coupée. */
export const SILENCE = 1e-4;

/** La longueur utile d'un son, en échantillons : jusqu'au dernier audible, plus 10 ms. */
export function audibleLength(samples: Float32Array, sampleRate: number): number {
  let last = -1;
  for (let i = samples.length - 1; i >= 0; i--) {
    if (Math.abs(samples[i] ?? 0) > SILENCE) {
      last = i;
      break;
    }
  }
  if (last === -1) return 1;
  return Math.min(samples.length, last + 1 + Math.round(sampleRate * 0.01));
}

/** Calcule un son hors du temps réel. */
export type RenderCue = (cue: Banked) => Promise<AudioBuffer>;

/** Ce qu'il faut pour calculer hors du temps réel : un contexte qui rend, et un tampon neuf. */
export interface Offline {
  readonly open: (length: number, sampleRate: number) => OfflineAudioContext;
  readonly buffer: (length: number, sampleRate: number) => AudioBuffer;
}

const BROWSER: Offline = {
  open: (length, sampleRate) => new OfflineAudioContext(1, length, sampleRate),
  buffer: (length, sampleRate) => new AudioBuffer({ numberOfChannels: 1, length, sampleRate }),
};

/** Le calcul d'un son, avec les timbres et le hasard du jeu, sa fin silencieuse coupée. */
export function renderer(kit: Kit, offline: Offline = BROWSER): RenderCue {
  return async (cue) => {
    const rate = kit.ac.sampleRate;
    const ac = offline.open(Math.ceil(rate * windowOf(cue)), rate);
    EFFECTS[cue]({ ...kit, ac }, 0, ac.destination);
    const full = await ac.startRendering();
    const samples = full.getChannelData(0);
    const length = audibleLength(samples, rate);
    const cut = offline.buffer(length, rate);
    cut.copyToChannel(samples.subarray(0, length), 0);
    return cut;
  };
}

/** La réserve des sons calculés. */
export interface CueBank {
  /** Le son calculé, ou `undefined` : pas encore prêt, ou fabriqué en direct. */
  readonly get: (cue: Cue) => AudioBuffer | undefined;
  /** Tenue quand le calcul est fini, ou arrêté par une panne : jamais refusée. */
  readonly ready: Promise<void>;
}

/**
 * Remplit la réserve un son après l'autre, sans rien bloquer. Une panne est notée (règle C-05) et
 * arrête le calcul : les sons qui manquent restent fabriqués en direct, comme avant.
 */
export function fillBank(render: RenderCue, onFail: () => void): CueBank {
  const kept = new Map<Cue, AudioBuffer>();
  const fill = async (): Promise<void> => {
    for (const cue of BANKED) kept.set(cue, await render(cue));
  };
  const ready = fill().catch(onFail);
  return { get: (cue) => kept.get(cue), ready };
}

/** Joue un son : calculé d'avance s'il est prêt (une seule lecture), sinon fabriqué en direct. */
export function playCue(
  kit: Kit,
  bank: CueBank | null,
  cue: Cue,
  at: number,
  out: AudioNode,
): void {
  const ready = bank?.get(cue);
  if (ready === undefined) {
    EFFECTS[cue](kit, at, out);
    return;
  }
  const source = kit.ac.createBufferSource();
  source.buffer = ready;
  source.connect(out);
  source.start(at);
}
