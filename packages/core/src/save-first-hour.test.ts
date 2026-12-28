import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { advance, createPlayer, deserializeState, playerSeen, serializeState } from "./index";
import type { PlayerState } from "./index";
import { renumbered } from "./save-former.fixture";
import { SAVE_V46 } from "./saves-premiere-attaque.fixture";
import { SAVE_V48 } from "./saves-premiere-heure.fixture";
import { SAVE_V47 } from "./saves-quetes.fixture";

const BIRTH = 5_000_000;
const MINUTE = 60_000;
const HOUR_MS = BALANCE.energy.firstRefillSeconds * 1000;
const PAUSE_MS = BALANCE.energy.firstRefillPauseSeconds * 1000;
const WITHIN_MS = BALANCE.energy.firstRefillWithinSeconds * 1000;

interface Save {
  readonly now: number;
  readonly energyAt: number;
}

const V46 = JSON.parse(SAVE_V46) as Save;
const V47 = JSON.parse(SAVE_V47) as Save;
const V48 = JSON.parse(SAVE_V48) as Save;

const opened = (save: Save, change: object): PlayerState =>
  deserializeState(JSON.stringify({ ...save, ...change }));

const leftOf = (state: PlayerState): number =>
  (state.firstHour?.leftMs ?? 0) + Math.max(0, state.energyAt - state.now);

describe("l'exemple figé de l'heure de jeu réel (B-20, ADR 0248)", () => {
  it("se relit et se réécrit à l'identique, sa fenêtre ouverte", () => {
    const state = deserializeState(SAVE_V48);
    expect(state.energyAt - state.now).toBe(45_000);
    expect(state.firstHour).toEqual({ leftMs: 1_995_000, endsBy: state.now + 50_400_000 });
    expect(serializeState(state)).toBe(renumbered(SAVE_V48, 48));
  });

  it("ouverte, en pause ou finie, l'heure se relit telle quelle, gardée ou reçue du serveur", () => {
    const born = createPlayer(7, 0, BIRTH);
    const paused = advance(born, BIRTH + 3 * PAUSE_MS).state;
    const over = playerSeen(advance(born, BIRTH + WITHIN_MS).state);
    expect(paused.firstHour).not.toBeNull();
    expect(over.firstHour).toBeNull();
    for (const state of [born, paused, over])
      for (const text of [serializeState(state), JSON.stringify(state)])
        expect(deserializeState(text)).toEqual(state);
  });

  it("refuse une heure abîmée", () => {
    for (const firstHour of [
      1,
      "oui",
      [],
      {},
      { leftMs: -1, endsBy: 1 },
      { leftMs: 1.5, endsBy: 1 },
      { leftMs: 1 },
    ])
      expect(() => opened(V48, { firstHour }), JSON.stringify(firstHour)).toThrow(TypeError);
  });

  it("jamais plus d'une heure ni plus d'un jour, même écrit dans la partie", () => {
    const far = V48.now + 400 * WITHIN_MS;
    const state = opened(V48, { energyAt: far, firstHour: { leftMs: far, endsBy: far } });
    expect(leftOf(state)).toBe(HOUR_MS);
    expect(state.energyAt).toBe(state.now + PAUSE_MS);
    expect(state.firstHour?.endsBy).toBe(state.now + WITHIN_MS);
  });
});

describe.each([
  { version: 46, text: SAVE_V46, save: V46 },
  { version: 47, text: SAVE_V47, save: V47 },
])(
  "une partie de la version $version, née avec l'heure de l'ADR 0246 (B-20, C-16)",
  ({ version, text, save }) => {
    it("en cours d'heure, elle garde son reste, jusqu'à un jour après sa naissance", () => {
      for (const minutes of [60, 57, 20, 1]) {
        const left = minutes * MINUTE;
        const state = opened(save, { energyAt: save.now + left });
        expect(leftOf(state)).toBe(left);
        expect(state.energyAt).toBe(save.now + Math.min(left, PAUSE_MS));
        expect(state.firstHour?.endsBy).toBe(save.now + left - HOUR_MS + WITHIN_MS);
        expect(state.quests).toEqual(deserializeState(text).quests);
        expect(deserializeState(serializeState(state))).toEqual(state);
      }
    });

    it("l'heure finie, elle n'a rien de plus et ne change que de numéro", () => {
      const state = deserializeState(text);
      expect(save.energyAt).toBeLessThanOrEqual(save.now);
      expect(state.firstHour).toBeNull();
      expect(playerSeen(state)).toBe(state);
      expect(serializeState(state)).toBe(renumbered(text, version));
    });

    it("une fin trop lointaine est ramenée à une heure", () => {
      const state = opened(save, { energyAt: save.now + 400 * WITHIN_MS });
      expect(leftOf(state)).toBe(HOUR_MS);
      expect(state.firstHour?.endsBy).toBe(save.now + WITHIN_MS);
    });
  },
);

describe("de 46 à 48, d'un coup ou en passant par 47 (B-20, C-16)", () => {
  it("la même partie, le même reste d'heure", () => {
    for (const minutes of [-1, 0, 1, 57, 60]) {
      const energyAt = V46.now + minutes * MINUTE;
      const direct = opened(V46, { energyAt });
      expect(opened(V46, { energyAt, version: 47 })).toEqual(direct);
      expect((direct.firstHour === null) === minutes <= 0).toBe(true);
    }
  });
});
