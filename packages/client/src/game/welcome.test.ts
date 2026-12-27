import { createPlayer } from "@o27/core";
import type { TutorialId } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  WELCOME_KEY,
  WELCOME_STATES,
  greetsAtBirth,
  readWelcome,
  saveWelcome,
  stillDue,
} from "./welcome";

const T0 = 1_800_000_000_000;
const born = createPlayer(1, T0, T0, { worldSeed: 10, slot: 4 });
const opened = { ...born, heroes: { ...born.heroes, arrival: born.heroes.arrival - 1 } };
const ids = (...list: TutorialId[]): Set<TutorialId> => new Set(list);
const nobody = { done: ids(), skipped: ids() };

function shelf(saved?: string) {
  const data = new Map<string, string>(saved === undefined ? [] : [[WELCOME_KEY, saved]]);
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

const refusing = {
  getItem: (): string | null => {
    throw new Error("bloqué");
  },
  setItem: (): void => {
    throw new Error("bloqué");
  },
};

describe("l'accueil du guide, ce que l'appareil retient (ADR 0235, F-19)", () => {
  it("chaque réponse se relit telle quelle", () => {
    for (const state of WELCOME_STATES) {
      const kept = shelf();
      expect(saveWelcome(kept, state)).toBe(true);
      expect(readWelcome(kept)).toBe(state);
    }
  });

  it("clé absente, abîmée, inconnue ou stockage refusé : rien, sans erreur", () => {
    for (const saved of [undefined, "", "{pas du json", '"peut-être"', "12", "null", "{}"])
      expect(readWelcome(shelf(saved))).toBeNull();
    expect(readWelcome(null)).toBeNull();
    expect(readWelcome(refusing)).toBeNull();
    expect(saveWelcome(refusing, "due")).toBe(false);
  });
});

describe("à qui la fenêtre se montre (ADR 0235)", () => {
  it("à la naissance d'un joueur que le guide n'a jamais accompagné", () => {
    expect(greetsAtBirth(null, nobody)).toBe(true);
    expect(greetsAtBirth("due", nobody)).toBe(true);
  });

  it("plus jamais à qui a déjà répondu", () => {
    for (const answer of ["followed", "declined", "closed"] as const)
      expect(greetsAtBirth(answer, nobody)).toBe(false);
  });

  it("ni à qui revient pour une saison nouvelle : tutos faits, refusés ou déjà vus", () => {
    expect(greetsAtBirth(null, { ...nobody, done: ids("Harvest") })).toBe(false);
    expect(greetsAtBirth(null, { ...nobody, skipped: ids("Harvest") })).toBe(false);
    expect(greetsAtBirth(null, { ...nobody, known: ids("Harvest") })).toBe(false);
  });

  it("elle attend une réponse jusqu'au premier coffre ouvert, et ne surgit jamais dans une partie en cours", () => {
    expect(stillDue("due", born)).toBe(true);
    expect(stillDue("due", opened)).toBe(false);
    for (const saved of [null, "followed", "declined", "closed"] as const)
      expect(stillDue(saved, born)).toBe(false);
  });
});
