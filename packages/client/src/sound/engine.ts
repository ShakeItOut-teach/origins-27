/**
 * Le moteur du son (ADR 0071), chargé seulement au premier geste du joueur : il ne pèse rien au
 * premier chargement. Deux voies, la musique et les effets, chacune avec son volume ; une
 * réverbération pour l'espace des grands fonds ; un compresseur pour que rien ne sature.
 */
import { createRng } from "@o27/core";
import { recordCrash } from "../game/crash";
import { mayPlay } from "../game/soundCues";
import type { Cue } from "../game/soundCues";
import type { SoundSettings } from "../game/soundSettings";
import { fillBank, playCue, renderer } from "./bank";
import type { CueBank } from "./bank";
import { duckingOf } from "./effects";
import { createMusic, planOf } from "./music";
import type { Scene } from "./music";
import { loadTrack } from "./track";
import { makeNoise, makeReverb } from "./voices";
import type { Kit } from "./voices";

export interface SoundEngine {
  readonly apply: (settings: SoundSettings) => void;
  readonly play: (cue: Cue) => void;
  readonly setScene: (scene: Scene) => void;
  /** Reprend après un geste, ou au retour sur l'onglet. */
  readonly wake: () => void;
  /** Onglet caché, téléphone verrouillé : silence. */
  readonly sleep: () => void;
  /** Secondes depuis que le jeu peut sonner. */
  readonly age: () => number;
  /** Les fois où la carte son a manqué de son (le grésillement) ; `null` si le navigateur ne le dit pas. */
  readonly hiccups: () => number | null;
  readonly close: () => void;
}

/** Sur un iPhone, l'interrupteur « silencieux » coupe le jeu, et le jeu ne coupe pas la musique du joueur. */
function shareTheSpeaker(): void {
  const session: unknown = Reflect.get(navigator, "audioSession");
  if (typeof session === "object" && session !== null) Reflect.set(session, "type", "ambient");
}

interface Bus {
  readonly input: GainNode;
  /** La part envoyée dans la réverbération. */
  readonly send: GainNode;
  readonly volume: GainNode;
}

/** Un refus du navigateur ne casse rien : le jeu reste muet, la panne est notée (règle C-05). */
function noted(change: Promise<void>): void {
  change.catch(() => {
    recordCrash("son_casse");
  });
}

/** Une voie : son entrée, une part envoyée dans la réverbération, puis son volume. */
function makeBus(kit: Kit, echo: number, seconds: number, out: AudioNode): Bus {
  const { ac } = kit;
  const input = ac.createGain();
  const volume = ac.createGain();
  const send = ac.createGain();
  const reverb = makeReverb(kit, seconds);
  send.gain.value = echo;
  input.connect(volume);
  input.connect(send);
  send.connect(reverb);
  reverb.connect(volume);
  volume.connect(out);
  return { input, send, volume };
}

/** Le morceau se lit en 22 050 Hz, mono : deux fois moins de mémoire, et rien de perdu, les aigus
 * étant coupés bien avant (ADR 0076). */
const TRACK_RATE = 22050;

/** Un décodeur à 22 050 Hz ; un navigateur qui refuse cette fréquence décode avec le contexte du jeu. */
function decoderFor(ac: AudioContext): BaseAudioContext {
  try {
    return new OfflineAudioContext(1, 1, TRACK_RATE);
  } catch {
    return ac;
  }
}

/** Ce que dit le navigateur des coupures de la carte son (Chrome) ; `null` s'il ne le dit pas. */
export function hiccupsOf(ac: object): number | null {
  const stats: unknown = Reflect.get(ac, "playbackStats");
  if (typeof stats !== "object" || stats === null) return null;
  const count: unknown = Reflect.get(stats, "underrunEvents");
  return typeof count === "number" ? count : null;
}

/**
 * Une marge pour la carte son (ADR 0084) : un téléphone chargé a le temps de la remplir, au prix
 * de quelques centièmes de seconde de retard, insensibles dans un jeu de stratégie.
 */
const LATENCY: AudioContextLatencyCategory = "balanced";

/** `null` si ce navigateur ne sait pas jouer de son : le jeu reste muet, rien d'autre ne change. */
export function createSoundEngine(seed: number): SoundEngine | null {
  if (typeof AudioContext === "undefined") return null;
  shareTheSpeaker();
  const ac = new AudioContext({ latencyHint: LATENCY });
  const rng = createRng(seed);
  const base = { ac, rnd: () => rng.next() };
  const kit: Kit = { ...base, noise: makeNoise(base), strings: new Map() };
  const master = ac.createGain();
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -16;
  limiter.ratio.value = 4;
  master.connect(limiter);
  limiter.connect(ac.destination);
  const duck = ac.createGain();
  duck.connect(master);
  const music = makeBus(kit, planOf({ day: 1, moment: "calm" }).echo, 3.4, duck);
  const effects = makeBus(kit, 0.22, 1.8, master);
  // La musique est remontée au niveau des effets, comme l’ancienne : 15 % reste juste (ADR 0072).
  music.input.gain.value = 1.8;
  const score = createMusic(kit, music.input, () =>
    loadTrack((bytes) => decoderFor(ac).decodeAudioData(bytes)),
  );
  const lastPlayed = new Map<Cue, number>();
  let settings: SoundSettings = { on: false, music: 0, effects: 0 };
  // Calculés seulement si les effets sonnent : rien de pris à un joueur qui les a coupés.
  let bank: CueBank | null = null;

  const lower = (depth: number): void => {
    if (depth >= 1) return;
    const now = ac.currentTime;
    duck.gain.cancelScheduledValues(now);
    duck.gain.setTargetAtTime(depth, now, 0.03);
    duck.gain.setTargetAtTime(1, now + (depth < 0.5 ? 1.6 : 0.8), 0.4);
  };

  return {
    apply(next) {
      settings = next;
      const now = ac.currentTime;
      master.gain.setTargetAtTime(next.on ? 1 : 0, now, 0.05);
      music.volume.gain.setTargetAtTime(next.music * 0.9, now, 0.08);
      effects.volume.gain.setTargetAtTime(next.effects, now, 0.05);
      if (next.on && next.effects > 0)
        bank ??= fillBank(renderer(kit), () => {
          recordCrash("son_casse");
        });
      if (next.on && next.music > 0) score.start();
      else score.stop();
      // Son coupé : le moteur s'arrête tout à fait, pour la batterie.
      if (!next.on && ac.state === "running") noted(ac.suspend());
      if (next.on && ac.state === "suspended") noted(ac.resume());
    },
    play(cue) {
      const now = ac.currentTime;
      if (!mayPlay(settings, ac.state === "running", now - (lastPlayed.get(cue) ?? -1))) return;
      lastPlayed.set(cue, now);
      playCue(kit, bank, cue, now + 0.02, effects.input);
      lower(duckingOf(cue));
    },
    setScene(scene) {
      score.setScene(scene);
      music.send.gain.setTargetAtTime(planOf(scene).echo, ac.currentTime, 1.5);
    },
    wake() {
      if (settings.on && ac.state === "suspended") noted(ac.resume());
    },
    sleep() {
      if (ac.state === "running") noted(ac.suspend());
    },
    age: () => ac.currentTime,
    hiccups: () => hiccupsOf(ac),
    close() {
      score.stop();
      noted(ac.close());
    },
  };
}
