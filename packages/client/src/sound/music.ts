/**
 * La musique des profondeurs (ADR 0071) : « un calme préoccupant mais une présence du danger
 * continue », sans aucun grondement grave. Des accords suspendus dans le médium qui ne se
 * posent jamais ; deux notes voisines, un demi-ton d'écart, qui reviennent sans fin au loin (le
 * danger) ; des chants de créatures, un sonar, quelques notes de verre. Elle remonte d'un ton
 * à chaque âge de la saison et change avec le moment de la partie.
 */
import type { Moment } from "../game/soundCues";
import { bubble, glass, midiToHz, pluck, tone } from "./voices";
import type { Kit } from "./voices";

export interface Scene {
  /** Le jour de la saison, de 1 à 27. */
  readonly day: number;
  readonly moment: Moment;
}

/** Les quatre âges : les abysses, les eaux moyennes, le rivage, l'APEX. */
const AGES = [
  { lastDay: 9, root: 38, beat: 2.6 },
  { lastDay: 18, root: 41, beat: 2.4 },
  { lastDay: 26, root: 43, beat: 2.2 },
  { lastDay: 27, root: 45, beat: 2 },
] as const;

/** Les accords de chaque âge, en demi-tons au-dessus de la note de l'âge ; jamais résolus. */
const CHORDS: readonly (readonly (readonly number[])[])[] = [
  [
    [0, 3, 7, 14],
    [1, 5, 8, 12],
    [0, 3, 7, 14],
    [8, 12, 15, 19],
  ],
  [
    [0, 3, 7, 14],
    [8, 12, 15, 19],
    [0, 2, 7, 10],
    [1, 5, 8, 12],
  ],
  [
    [0, 2, 7, 10],
    [8, 12, 15, 19],
    [0, 3, 7, 14],
    [1, 5, 8, 12],
  ],
  [
    [0, 4, 7, 11],
    [2, 6, 9, 14],
    [0, 4, 7, 14],
    [1, 5, 8, 12],
  ],
];
const DANGER_CHORDS: readonly (readonly number[])[] = [
  [0, 3, 7, 13],
  [1, 4, 8, 13],
  [0, 3, 6, 10],
  [1, 5, 8, 12],
];

/** Un accord dure ce nombre de temps. */
export const BEATS_PER_CHORD = 5;

/** Ce que la musique joue dans une scène. */
export interface Plan {
  readonly root: number;
  /** Secondes entre deux temps. */
  readonly beat: number;
  readonly chords: readonly (readonly number[])[];
  readonly padGain: number;
  /** Fréquence de coupure des accords : plus haut, plus clair. */
  readonly brightness: number;
  /** Le volume des deux notes du danger ; 0 : elles se taisent. */
  readonly danger: number;
  /** Les chances, à chaque temps, d'une note de verre, d'un chant de créature, d'un sonar. */
  readonly melody: number;
  readonly creature: number;
  readonly sonar: number;
  readonly echo: number;
}

/** L'âge d'un jour de la saison : 0 (abysses) à 3 (APEX). */
export function ageOf(day: number): number {
  const found = AGES.findIndex((age) => day <= age.lastDay);
  return found === -1 ? AGES.length - 1 : found;
}

export function planOf(scene: Scene): Plan {
  const age = ageOf(scene.day);
  const { root, beat } = AGES[age] ?? AGES[0];
  const base: Plan = {
    root,
    beat,
    chords: CHORDS[age] ?? DANGER_CHORDS,
    padGain: 0.016,
    brightness: 1300 + age * 250,
    danger: [0.022, 0.025, 0.028, 0.034][age] ?? 0.022,
    melody: [0.2, 0.28, 0.34, 0.4][age] ?? 0.2,
    creature: 0.08,
    sonar: 0.035,
    echo: 0.45,
  };
  switch (scene.moment) {
    case "calm":
      return base;
    case "map":
      return { ...base, creature: 0.14, sonar: 0.08, echo: 0.75 };
    case "danger":
      return {
        ...base,
        beat: 1.25,
        chords: DANGER_CHORDS,
        brightness: base.brightness + 200,
        danger: 0.05,
        melody: 0.15,
        echo: 0.35,
      };
    case "rest":
      return {
        ...base,
        beat: beat * 1.6,
        padGain: 0.012,
        brightness: 900,
        danger: 0,
        melody: 0.08,
        creature: 0.05,
        echo: 0.65,
      };
  }
}

/** Un accord tenu, qui monte en trois secondes et s'éteint en quatre. */
function chord(kit: Kit, out: AudioNode, plan: Plan, notes: readonly number[], at: number): void {
  const { ac } = kit;
  const len = plan.beat * BEATS_PER_CHORD;
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  filter.type = "lowpass";
  filter.Q.value = 0.4;
  filter.frequency.setValueAtTime(plan.brightness * 0.55, at);
  filter.frequency.linearRampToValueAtTime(plan.brightness, at + len / 2);
  filter.frequency.linearRampToValueAtTime(plan.brightness * 0.6, at + len + 4);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(plan.padGain, at + 3);
  gain.gain.setValueAtTime(plan.padGain, at + len);
  gain.gain.linearRampToValueAtTime(0, at + len + 4);
  filter.connect(gain);
  gain.connect(out);
  for (const step of notes) {
    for (const detune of [-7, 7]) {
      const osc = ac.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = midiToHz(plan.root + 24 + step);
      osc.detune.value = detune + kit.rnd() * 4 - 2;
      osc.connect(filter);
      osc.start(at);
      osc.stop(at + len + 4.1);
    }
  }
}

/** Le chant d'une créature au loin : une plainte qui monte puis retombe, d'un côté ou de l'autre. */
function creature(kit: Kit, out: AudioNode, at: number): void {
  const { ac } = kit;
  const f = 180 + kit.rnd() * 90;
  const len = 3.5 + kit.rnd() * 2.5;
  const rise = 1.25 + kit.rnd() * 0.2;
  const band = ac.createBiquadFilter();
  const gain = ac.createGain();
  const pan = ac.createStereoPanner();
  const vibrato = ac.createOscillator();
  const depth = ac.createGain();
  band.type = "bandpass";
  band.frequency.value = f * 3;
  band.Q.value = 1.2;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.1, at + len * 0.35);
  gain.gain.linearRampToValueAtTime(0, at + len);
  pan.pan.value = kit.rnd() * 1.4 - 0.7;
  vibrato.frequency.value = 4 + kit.rnd() * 2;
  depth.gain.value = 2.5;
  vibrato.connect(depth);
  for (const [ratio, type] of [
    [1, "triangle"],
    [2.01, "sine"],
  ] as const) {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f * ratio, at);
    osc.frequency.linearRampToValueAtTime(f * ratio * rise, at + len * 0.4);
    osc.frequency.linearRampToValueAtTime(f * ratio * 0.78, at + len);
    depth.connect(osc.frequency);
    osc.connect(band);
    osc.start(at);
    osc.stop(at + len + 0.1);
  }
  vibrato.start(at);
  vibrato.stop(at + len + 0.1);
  band.connect(gain);
  gain.connect(pan);
  pan.connect(out);
}

function sonar(kit: Kit, out: AudioNode, at: number): void {
  tone(kit, { f: 1175, at, gain: 0.025, out, len: 1.4 }, { attack: 0.004 });
  tone(kit, { f: 1175, at: at + 0.95, gain: 0.009, out, len: 1.2 }, { attack: 0.004 });
}

/** Un temps de la musique : l'accord s'il change, les deux notes du danger, le reste au hasard. */
export function playBeat(kit: Kit, out: AudioNode, plan: Plan, beat: number, at: number): void {
  const notes = plan.chords[Math.floor(beat / BEATS_PER_CHORD) % plan.chords.length] ?? [0];
  if (beat % BEATS_PER_CHORD === 0) {
    chord(kit, out, plan, notes, at);
    if (plan.danger > 0)
      pluck(kit, { f: midiToHz(plan.root + 12 + (notes[0] ?? 0)), at, gain: 0.1, out });
  }
  if (plan.danger > 0) {
    const high = midiToHz(plan.root + 31);
    const low = midiToHz(plan.root + 30);
    glass(kit, { f: beat % 2 === 1 ? low : high, at, gain: plan.danger, out });
  }
  if (kit.rnd() < plan.melody) {
    const step = notes[Math.floor(kit.rnd() * notes.length)] ?? 0;
    const f = midiToHz(plan.root + 24 + step);
    const when = at + plan.beat * (0.3 + kit.rnd() * 0.5);
    glass(kit, { f, at: when, gain: 0.03, out });
    if (kit.rnd() < 0.35)
      glass(kit, { f: f * Math.pow(2, -1 / 12), at: when + 0.9, gain: 0.022, out });
  }
  if (kit.rnd() < plan.creature) creature(kit, out, at + kit.rnd() * plan.beat);
  if (kit.rnd() < plan.sonar) sonar(kit, out, at + kit.rnd() * plan.beat);
  if (kit.rnd() < 0.03)
    bubble(kit, { f: 500 + kit.rnd() * 400, at: at + kit.rnd(), gain: 0.02, out });
}

/** La musique qui joue : elle pose ses temps un peu en avance, tant que le contexte tourne. */
export interface Music {
  readonly start: () => void;
  readonly stop: () => void;
  readonly setScene: (scene: Scene) => void;
  readonly plan: () => Plan;
}

const LOOK_AHEAD_S = 0.35;
const TICK_MS = 80;

export function createMusic(kit: Kit, out: AudioNode): Music {
  let plan = planOf({ day: 1, moment: "calm" });
  let timer: ReturnType<typeof setInterval> | null = null;
  let next = 0;
  let beat = 0;
  const tick = (): void => {
    const now = kit.ac.currentTime;
    if (next < now) next = now + 0.05;
    while (next < now + LOOK_AHEAD_S) {
      playBeat(kit, out, plan, beat, next);
      next += plan.beat;
      beat += 1;
    }
  };
  return {
    start() {
      if (timer !== null) return;
      next = kit.ac.currentTime + 0.15;
      beat = 0;
      timer = setInterval(tick, TICK_MS);
    },
    stop() {
      if (timer !== null) clearInterval(timer);
      timer = null;
    },
    setScene(scene) {
      plan = planOf(scene);
    },
    plan: () => plan,
  };
}
