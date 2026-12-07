/**
 * La musique des profondeurs (ADR 0076) : « Underwater Exploration » de tcarisland (CC-BY 4.0),
 * choisie par le propriétaire et retravaillée pour le jeu. Trois passages du morceau tournent en
 * boucle, fondus l'un dans l'autre ; tout le grave est coupé (ni grondement ni vrombissement,
 * ADR 0071) ; le morceau est plus sombre et plus lent aux abysses, plus clair à l'APEX. Par-dessus,
 * nos propres sons : les deux notes voisines du danger, le sonar, quelques gouttes d'eau.
 */
import { recordCrash } from "../game/crash";
import type { Moment } from "../game/soundCues";
import { bubble, glass, midiToHz, tone } from "./voices";
import type { Kit } from "./voices";

export interface Scene {
  /** Le jour de la saison, de 1 à 27. */
  readonly day: number;
  readonly moment: Moment;
}

/** Les trois passages du morceau, en secondes : la montée, le passage paisible, la partie tendue. */
export const PASSAGES = {
  rise: { from: 0, to: 86.4 },
  still: { from: 88.8, to: 122.4 },
  tense: { from: 124.8, to: 196.8 },
} as const;
export type Passage = keyof typeof PASSAGES;

/** Sous cette fréquence, rien ne passe : le battement de cœur du morceau devient un pouls léger. */
export const LOW_CUT_HZ = 130;
/** Deux tours d'une boucle se chevauchent de ce nombre de secondes, en fondu. */
export const CROSSFADE_S = 3;
/** Le pas du morceau (100 battements par minute), un temps sur deux : celui des notes du danger. */
export const STEP_S = 1.2;
/**
 * Le niveau commun des trois passages, mesuré sur le morceau brut. Après les filtres, la montée
 * sonne alors comme l'ancienne musique (0,03 de moyenne quadratique, mesuré le 07/12/2026) :
 * le réglage de départ (15 %, ADR 0072) reste juste.
 */
const LEVEL = 0.028;
/** Jamais plus que ce gain, même pour un passage très doux. */
const MAX_LIFT = 4;

/** Les quatre âges : les abysses, les eaux moyennes, le rivage, l'APEX. */
const AGES = [
  { lastDay: 9, cut: 2200, rate: 0.955 },
  { lastDay: 18, cut: 3600, rate: 0.975 },
  { lastDay: 26, cut: 6000, rate: 1 },
  { lastDay: 27, cut: 10000, rate: 1.02 },
] as const;

/** La nuit étouffe tout, quel que soit l'âge. */
const NIGHT_CUT_HZ = 900;

/** Ce que la musique joue dans une scène. */
export interface Plan {
  readonly passage: Passage;
  /** Fréquence de coupure des aigus : plus haut, plus clair. */
  readonly cut: number;
  /** Vitesse de lecture : sous 1, plus lent et plus grave. */
  readonly rate: number;
  /** Le volume du passage, après sa remise au niveau commun. */
  readonly gain: number;
  /** La part envoyée dans la réverbération : plus, c'est plus loin, plus vaste. */
  readonly echo: number;
  /** Le volume des deux notes du danger ; 0 : elles se taisent. */
  readonly danger: number;
  /** Les chances, à chaque pas, d'un sonar et de gouttes d'eau. */
  readonly sonar: number;
  readonly water: number;
}

/** L'âge d'un jour de la saison : 0 (abysses) à 3 (APEX). */
export function ageOf(day: number): number {
  const found = AGES.findIndex((age) => day <= age.lastDay);
  return found === -1 ? AGES.length - 1 : found;
}

export function planOf(scene: Scene): Plan {
  const { cut, rate } = AGES[ageOf(scene.day)] ?? AGES[0];
  const calm: Plan = {
    passage: "rise",
    cut,
    rate,
    gain: 1,
    echo: 0.3,
    danger: 0,
    sonar: 0,
    water: 0.05,
  };
  switch (scene.moment) {
    case "calm":
      return calm;
    case "map":
      return { ...calm, cut: cut * 1.15, gain: 0.9, echo: 0.65, sonar: 0.12, water: 0.08 };
    case "danger":
      return {
        ...calm,
        passage: "tense",
        cut: cut * 1.25,
        gain: 0.6,
        echo: 0.22,
        danger: 0.03,
        water: 0.02,
      };
    case "rest":
      return {
        ...calm,
        passage: "still",
        cut: NIGHT_CUT_HZ,
        rate: rate * 0.94,
        gain: 0.85,
        echo: 0.5,
        water: 0.04,
      };
  }
}

/** Un tour de boucle : quand il part, d'où il lit dans le morceau, sa durée, et quand vient le suivant. */
export interface Lap {
  readonly at: number;
  readonly from: number;
  readonly span: number;
  /** Sa durée réelle, vitesse comprise. */
  readonly len: number;
  readonly next: number;
}

export function lapOf(passage: Passage, rate: number, at: number): Lap {
  const { from, to } = PASSAGES[passage];
  const len = (to - from) / rate;
  return { at, from, span: to - from, len, next: at + len - CROSSFADE_S };
}

/** Le gain qui ramène un passage au niveau commun, d'après le morceau décodé. */
export function liftOf(samples: Float32Array, sampleRate: number, passage: Passage): number {
  const { from, to } = PASSAGES[passage];
  const end = Math.min(samples.length, Math.floor(to * sampleRate));
  let energy = 0;
  let count = 0;
  for (let i = Math.floor(from * sampleRate); i < end; i += 4) {
    const value = samples[i] ?? 0;
    energy += value * value;
    count += 1;
  }
  const rms = count === 0 ? 0 : Math.sqrt(energy / count);
  return rms === 0 ? 0 : Math.min(MAX_LIFT, LEVEL / rms);
}

/** Quelques gouttes d'eau au loin, d'un côté ou de l'autre : à peine audibles. */
function water(kit: Kit, out: AudioNode, at: number): void {
  const pan = kit.ac.createStereoPanner();
  pan.pan.value = kit.rnd() * 1.4 - 0.7;
  pan.connect(out);
  const drops = 2 + Math.floor(kit.rnd() * 3);
  let when = at;
  for (let i = 0; i < drops; i++) {
    const f = 650 + kit.rnd() * 500;
    bubble(kit, { f, at: when, gain: 0.008 + kit.rnd() * 0.006, out: pan });
    when += 0.18 + kit.rnd() * 0.5;
  }
}

function sonar(kit: Kit, out: AudioNode, at: number): void {
  tone(kit, { f: 1175, at, gain: 0.02, out, len: 1.4 }, { attack: 0.004 });
  tone(kit, { f: 1175, at: at + 0.95, gain: 0.008, out, len: 1.2 }, { attack: 0.004 });
}

/** Un pas de la musique : les deux notes du danger s'il le faut, le reste au hasard. */
export function playStep(kit: Kit, out: AudioNode, plan: Plan, step: number, at: number): void {
  if (plan.danger > 0) {
    const f = midiToHz(step % 2 === 1 ? 81 : 82) * plan.rate;
    glass(kit, { f, at, gain: plan.danger, out });
  }
  if (kit.rnd() < plan.sonar) sonar(kit, out, at);
  if (kit.rnd() < plan.water) water(kit, out, at + kit.rnd() * STEP_S);
}

/** La musique qui joue : elle pose ses tours et ses pas un peu en avance, tant que le contexte tourne. */
export interface Music {
  readonly start: () => void;
  readonly stop: () => void;
  readonly setScene: (scene: Scene) => void;
}

/** Le morceau décodé, ou une panne : le jeu reste alors sans musique, les effets jouent. */
export type LoadTrack = () => Promise<AudioBuffer>;

/** Une boucle qui joue : un passage, son volume, ses tours posés. */
interface Loop {
  readonly passage: Passage;
  readonly gain: GainNode;
  readonly sources: AudioBufferSourceNode[];
  next: number;
}

const LOOK_AHEAD_S = 1;
const TICK_MS = 150;
/** Le temps d'un fondu entre deux passages. */
const FADE_S = 1.2;

/** Le chemin du morceau : deux coupe-bas (rien sous 130 Hz), puis un coupe-haut qui suit le jour. */
function makeFilters(
  ac: BaseAudioContext,
  out: AudioNode,
): { input: GainNode; highCut: BiquadFilterNode } {
  const input = ac.createGain();
  const highCut = ac.createBiquadFilter();
  let chain: AudioNode = input;
  for (let i = 0; i < 2; i++) {
    const lowCut = ac.createBiquadFilter();
    lowCut.type = "highpass";
    lowCut.frequency.value = LOW_CUT_HZ;
    lowCut.Q.value = 0.7;
    chain.connect(lowCut);
    chain = lowCut;
  }
  highCut.type = "lowpass";
  highCut.Q.value = 0.5;
  chain.connect(highCut);
  highCut.connect(out);
  return { input, highCut };
}

/** Une boucle qui part en fondu, vers le niveau donné. */
function openLoop(ac: BaseAudioContext, input: AudioNode, passage: Passage, level: number): Loop {
  const gain = ac.createGain();
  gain.gain.value = 0;
  gain.connect(input);
  gain.gain.setTargetAtTime(level, ac.currentTime, FADE_S);
  return { passage, gain, sources: [], next: ac.currentTime + 0.05 };
}

/** Pose les tours de la boucle jusqu'à un peu en avance, chacun fondu dans le suivant. */
function feedLoop(ac: BaseAudioContext, loop: Loop, buffer: AudioBuffer, rate: number): void {
  while (loop.next < ac.currentTime + LOOK_AHEAD_S) {
    const lap = lapOf(loop.passage, rate, loop.next);
    const source = ac.createBufferSource();
    const fade = ac.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    fade.gain.setValueAtTime(0, lap.at);
    fade.gain.linearRampToValueAtTime(1, lap.at + CROSSFADE_S);
    fade.gain.setValueAtTime(1, lap.at + lap.len - CROSSFADE_S);
    fade.gain.linearRampToValueAtTime(0, lap.at + lap.len);
    source.connect(fade);
    fade.connect(loop.gain);
    source.addEventListener("ended", () => {
      fade.disconnect();
    });
    source.start(lap.at, lap.from, lap.span);
    source.stop(lap.at + lap.len + 0.05);
    // Deux tours au plus se chevauchent : les plus anciens sont finis.
    loop.sources.push(source);
    if (loop.sources.length > 2) loop.sources.shift();
    loop.next = lap.next;
  }
}

/** Une boucle s'éteint en fondu ; ses tours s'arrêtent une fois le silence venu. */
function retireLoop(ac: BaseAudioContext, loop: Loop, fade: number): void {
  const now = ac.currentTime;
  loop.gain.gain.setTargetAtTime(0, now, fade);
  for (const source of loop.sources) source.stop(now + fade * 5);
  loop.sources.at(-1)?.addEventListener("ended", () => {
    loop.gain.disconnect();
  });
}

/** Le gain de chaque passage, mesuré une fois sur le morceau décodé. */
function liftsOf(buffer: AudioBuffer): Readonly<Record<Passage, number>> {
  const samples = buffer.getChannelData(0);
  const lift = (passage: Passage): number => liftOf(samples, buffer.sampleRate, passage);
  return { rise: lift("rise"), still: lift("still"), tense: lift("tense") };
}

export function createMusic(kit: Kit, out: AudioNode, load: LoadTrack): Music {
  const { ac } = kit;
  const { input, highCut } = makeFilters(ac, out);
  let plan = planOf({ day: 1, moment: "calm" });
  let track: { buffer: AudioBuffer; lifts: Readonly<Record<Passage, number>> } | null = null;
  let loading = false;
  let loop: Loop | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let step = 0;
  let nextStep = 0;

  const fetchTrack = (): void => {
    if (track !== null || loading) return;
    loading = true;
    load()
      .then((buffer) => {
        track = { buffer, lifts: liftsOf(buffer) };
      })
      .catch(() => {
        // Le morceau ne vient pas (réseau coupé, format refusé) : la panne est notée (règle C-05),
        // les effets jouent, et on réessaiera au prochain départ.
        recordCrash("musique_absente");
        loading = false;
      });
  };
  const level = (): number => (track === null ? 0 : track.lifts[plan.passage] * plan.gain);
  const shape = (): void => {
    const now = ac.currentTime;
    highCut.frequency.setTargetAtTime(plan.cut, now, 0.8);
    if (loop !== null) loop.gain.gain.setTargetAtTime(level(), now, 0.8);
  };
  const tick = (): void => {
    if (track !== null) {
      loop ??= openLoop(ac, input, plan.passage, level());
      feedLoop(ac, loop, track.buffer, plan.rate);
    }
    const now = ac.currentTime;
    if (nextStep < now) nextStep = now + 0.05;
    while (nextStep < now + LOOK_AHEAD_S) {
      playStep(kit, out, plan, step, nextStep);
      nextStep += STEP_S / plan.rate;
      step += 1;
    }
  };

  return {
    start() {
      if (timer !== null) return;
      fetchTrack();
      nextStep = ac.currentTime + 0.3;
      shape();
      timer = setInterval(tick, TICK_MS);
    },
    stop() {
      if (timer !== null) clearInterval(timer);
      timer = null;
      if (loop !== null) retireLoop(ac, loop, 0.3);
      loop = null;
    },
    setScene(scene) {
      plan = planOf(scene);
      if (loop !== null && loop.passage !== plan.passage) {
        retireLoop(ac, loop, FADE_S);
        loop = null;
      }
      shape();
    },
  };
}
