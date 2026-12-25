import { humanCard as cardOf, nearRivals, ranking, rivalFace, withCrowd } from "@o27/core";
import type { HumanCard, PlayerState } from "@o27/core";
import { PLAIN_PORTRAIT } from "@o27/data";
import { describe, expect, it } from "vitest";
import { humanCard } from "./human.fixture";
import { allied } from "./neighbours.fixture";
import { NO_LOOK, ownLook, playerLook, rowLook } from "./playerLook";

const state = allied();
const GUEST = 503;

const beside = (card: HumanCard): PlayerState => withCrowd(state, { cards: [card] });

const chosen = { figure: "heros-megalodon", water: "cobalt", outline: "cilia" } as const;

describe("le portrait d'un organisme (ADR 0193)", () => {
  it("un vrai joueur montre ce qu'il a choisi, à sa teinte et dans sa forme", () => {
    const card = { ...humanCard(12), hue: 210, portrait: chosen };
    expect(playerLook(beside(card), "o:12")).toEqual({ ...chosen, hue: 210, seed: 12 });
  });

  it("un organisme simulé montre sa cellule entière, à sa teinte", () => {
    const hue = rivalFace(state, "o:12")?.hue;
    expect(playerLook(state, "o:12")).toEqual({ ...PLAIN_PORTRAIT, hue, seed: 12 });
  });

  it("un invité dont on n'a pas la vitrine n'a pas de visage, présent il a le sien (ADR 0192)", () => {
    const id = `o:${String(GUEST)}`;
    expect(playerLook(state, id)).toBe(NO_LOOK);
    expect(NO_LOOK.figure).toBeNull();
    const here = beside({ ...humanCard(GUEST), portrait: chosen });
    expect(playerLook(here, id).figure).toBe(chosen.figure);
  });

  it("un voisin d'avant l'océan a une cellule à sa teinte", () => {
    const [near] = nearRivals({ ...state, tier: 5 });
    expect(near?.id).toMatch(/^r:/);
    expect(playerLook(state, near?.id ?? "")).toMatchObject({ figure: "cell", hue: near?.hue });
  });

  it("sur sa carte, le joueur se voit comme les autres le voient", () => {
    for (const pigment of [null, "cobalt"] as const) {
      const me = { ...state, pigment, portrait: { ...PLAIN_PORTRAIT, water: "violet" } as const };
      const { portrait, hue, slot } = cardOf(me);
      expect(ownLook(me), String(pigment)).toEqual({ ...portrait, hue, seed: slot });
      expect(portrait.water).toBe("violet");
    }
  });

  it("une ligne du classement a le visage de la fiche qu'elle ouvre", () => {
    const met = beside({ ...humanCard(12), hue: 210, portrait: chosen });
    const { rows, mine } = ranking(met, "power");
    for (const slot of [12, 13]) {
      const row = rows.find((one) => one.slot === slot);
      if (row === undefined) throw new Error("une ligne attendue");
      expect(rowLook(met, row)).toEqual(playerLook(met, `o:${String(slot)}`));
    }
    expect(rowLook(met, mine)).toEqual(ownLook(met));
  });
});
