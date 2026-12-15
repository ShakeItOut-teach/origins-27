/**
 * Les sons d'action et les alertes, dans la famille choisie par le propriétaire : le
 * « mélange » (ADR 0071). La matière pour les gestes (burin, bulles, grains, plume), les
 * instruments pour les réussites (boîte à musique, harpe, cloches). L'attaque sonne au cor.
 */
import type { Cue } from "../game/soundCues";
import { bell, bubble, celesta, drum, hiss, horn, midiToHz, pluck, thump, tone } from "./voices";
import type { Kit } from "./voices";

type Play = (kit: Kit, at: number, out: AudioNode) => void;

const hz = midiToHz;

/** Des notes de harpe l'une après l'autre. */
function arpeggio(
  kit: Kit,
  at: number,
  out: AudioNode,
  midis: readonly number[],
  step: number,
): void {
  midis.forEach((midi, i) => {
    pluck(kit, { f: hz(midi), at: at + i * step, gain: 0.2, out });
  });
}

const GESTURES: Readonly<
  Record<"click" | "locked" | "build" | "recruit" | "harvest" | "attack", Play>
> = {
  click: (kit, at, out) => {
    hiss(kit, { at, len: 0.02, gain: 0.12, out, f: 3200, q: 3 });
  },
  // Le cadenas qui ne cède pas (demande du propriétaire, 15/12/2026) : deux chocs sourds.
  locked: (kit, at, out) => {
    hiss(kit, { at, len: 0.04, gain: 0.1, out, f: 700, filter: "lowpass" });
    thump(kit, at, 0.14, out);
    thump(kit, at + 0.09, 0.09, out);
  },
  build: (kit, at, out) => {
    [0, 0.11, 0.2].forEach((delay, i) => {
      hiss(kit, { at: at + delay, len: 0.05, gain: 0.25 - i * 0.05, out, f: 1700 + i * 300, q: 4 });
    });
    thump(kit, at, 0.18, out);
  },
  recruit: (kit, at, out) => {
    bubble(kit, { f: 380, at, gain: 0.12, out });
    bubble(kit, { f: 520, at: at + 0.12, gain: 0.09, out });
    bubble(kit, { f: 560, at: at + 0.14, gain: 0.08, out });
  },
  harvest: (kit, at, out) => {
    for (let i = 0; i < 7; i++) {
      const f = 2200 + kit.rnd() * 2500;
      hiss(kit, {
        at: at + i * 0.035 + kit.rnd() * 0.02,
        len: 0.025,
        gain: 0.18 * (1 - i / 9),
        out,
        f,
        q: 6,
      });
    }
    tone(kit, { f: hz(96), at: at + 0.26, gain: 0.04, out, len: 0.25 });
  },
  attack: (kit, at, out) => {
    hiss(kit, { at, len: 0.35, gain: 0.18, out, f: 800, to: 3500, q: 0.8, attack: 0.05 });
    thump(kit, at + 0.3, 0.35, out);
  },
};

const SUCCESSES: Readonly<
  Record<"buildDone" | "ready" | "win" | "lose" | "tuto" | "reward", Play>
> = {
  buildDone: (kit, at, out) => {
    [72, 76, 79, 84].forEach((midi, i) => {
      celesta(kit, { f: hz(midi), at: at + i * 0.08, gain: 0.09, out, len: 1.4 });
    });
    bell(kit, { f: hz(84), at: at + 0.34, gain: 0.04, out, len: 2.5 });
  },
  ready: (kit, at, out) => {
    arpeggio(kit, at, out, [64, 66, 68, 71, 73], 0.06);
  },
  win: (kit, at, out) => {
    arpeggio(kit, at, out, [67, 71, 74, 79], 0.07);
    bell(kit, { f: hz(79), at: at + 0.32, gain: 0.06, out });
    bell(kit, { f: hz(83), at: at + 0.32, gain: 0.04, out });
  },
  lose: (kit, at, out) => {
    arpeggio(kit, at, out, [55, 51, 48], 0.16);
    drum(kit, { f: hz(36), at: at + 0.5, gain: 0.25, out });
  },
  tuto: (kit, at, out) => {
    [76, 79, 84].forEach((midi, i) => {
      celesta(kit, { f: hz(midi), at: at + i * 0.09, gain: 0.1, out, len: 1.5 });
    });
    bell(kit, { f: hz(88), at: at + 0.3, gain: 0.05, out });
  },
  reward: (kit, at, out) => {
    for (let i = 0; i < 7; i++) {
      celesta(kit, { f: 900 + kit.rnd() * 1400, at: at + i * 0.05, gain: 0.04, out, len: 0.8 });
    }
    bell(kit, { f: hz(67), at, gain: 0.06, out });
  },
};

const ALERTS: Readonly<Record<"incoming" | "season" | "report" | "alliance", Play>> = {
  incoming: (kit, at, out) => {
    horn(kit, { f: hz(50), at, gain: 0.12, out, len: 0.38 });
    horn(kit, { f: hz(55), at: at + 0.45, gain: 0.13, out, len: 0.7 });
  },
  season: (kit, at, out) => {
    for (const delay of [0, 1.4, 2.8])
      bell(kit, { f: hz(48), at: at + delay, gain: 0.12, out, len: 4 });
  },
  report: (kit, at, out) => {
    hiss(kit, { at, len: 0.22, gain: 0.1, out, f: 1500, to: 4000, q: 0.7, attack: 0.04 });
    celesta(kit, { f: hz(79), at: at + 0.2, gain: 0.07, out, len: 1.2 });
  },
  alliance: (kit, at, out) => {
    pluck(kit, { f: hz(67), at, gain: 0.2, out });
    pluck(kit, { f: hz(74), at: at + 0.14, gain: 0.2, out });
  },
};

export const EFFECTS: Readonly<Record<Cue, Play>> = { ...GESTURES, ...SUCCESSES, ...ALERTS };

/** Les sons qui font baisser la musique un instant, et de combien (1 : pas du tout). */
export function duckingOf(cue: Cue): number {
  if (cue === "incoming" || cue === "season") return 0.3;
  if (cue === "click" || cue === "locked" || cue === "harvest") return 1;
  return 0.55;
}
