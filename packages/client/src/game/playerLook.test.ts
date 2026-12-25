import { nearRivals, rivalFace, shownPortrait, withCrowd } from "@o27/core";
import type { HumanCard, PlayerState } from "@o27/core";
import { PLAIN_PORTRAIT } from "@o27/data";
import { describe, expect, it } from "vitest";
import { humanCard } from "./human.fixture";
import { allied } from "./neighbours.fixture";
import { NO_LOOK, ownLook, playerLook } from "./playerLook";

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
    const worn = ownLook({ ...state, portrait: { ...PLAIN_PORTRAIT, water: "violet" } });
    expect(worn).toMatchObject({ figure: "cell", water: "violet", seed: state.slot });
    expect(ownLook(state)).toMatchObject(shownPortrait(state));
  });
});
