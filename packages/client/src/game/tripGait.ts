import { troopLook } from "./glyphsTroops";
import type { Loco } from "./glyphsTroops";
import { FULL, frac } from "./numbers";
import type { Swimmer } from "./tripScene";

export interface Beats {
  readonly beat: number;
  readonly stroke: number;
  readonly sway: number;
  readonly drift: number;
  readonly spin: number;
}

interface Swum {
  readonly who: Swimmer;
  readonly rank: number;
  x: number;
  y: number;
  turn: number;
}

export const smooth = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const shift = (rank: number): number => frac(Math.sin(rank * 127.1 + 11.7) * 43758.5453);

export const locoOf = (who: Swimmer): Loco => (who === "bubble" ? "cils" : troopLook(who).loco);
const isHeavy = (who: Swimmer): boolean => who !== "bubble" && troopLook(who).isHeavy;

export class Gait {
  private readonly push = { along: 0, across: 0, turn: 0 };

  constructor(private readonly beats: Beats) {}

  private wave(at: number, lasts: number, late: number): number {
    return Math.sin((FULL * at) / lasts + late);
  }

  private beatOf(who: Swimmer, rank: number, at: number): void {
    const { push } = this;
    const { beat, stroke, sway, drift } = this.beats;
    const late = shift(rank + 3) * 6;
    const loco = locoOf(who);
    push.along = push.across = push.turn = 0;
    if (isHeavy(who)) {
      push.along = 1.5 * this.wave(at, drift, late);
      push.across = 1.6 * this.wave(at, sway + beat, late);
      push.turn = 0.13 * this.wave(at, sway + beat, late + 1);
    } else if (loco === "fouet" || loco === "ondule") {
      push.along = 4.5 * this.wave(at, 2 * stroke + beat, late);
      push.across = 3.6 * this.wave(at, stroke, late);
      push.turn = 0.3 * this.wave(at, stroke, late + Math.PI / 2);
    } else if (loco === "rampe") {
      push.along = 3.4 * this.wave(at, sway, late);
      push.across = 1.1 * this.wave(at, drift, late);
      push.turn = 0.1 * this.wave(at, sway, late);
    } else if (loco === "bonds") {
      const leap = frac(at / sway + late);
      push.along = 9 * (leap < 0.25 ? smooth(leap / 0.25) : 1 - smooth((leap - 0.25) / 0.75)) - 4;
    } else {
      push.along = 2 * this.wave(at, 2 * stroke, late);
      push.across = 2 * this.wave(at, drift, late);
      push.turn = 0.06 * this.wave(at, drift, late);
    }
  }

  swim(pose: Swum, at: number, calm: number): void {
    this.beatOf(pose.who, pose.rank, at);
    const { along, across, turn } = this.push;
    const c = Math.cos(pose.turn);
    const s = Math.sin(pose.turn);
    pose.x += (c * along - s * across) * calm;
    pose.y += (s * along + c * across) * calm;
    pose.turn += turn * calm;
  }
}
