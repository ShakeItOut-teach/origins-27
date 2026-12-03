// La fermeture de la saison (R-139, étape A) : à `F`, une partie ne bouge plus, quelle que soit
// l'heure de la visite.
import { SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  advance,
  applyOrder,
  createPlayer,
  DAY_MS,
  seasonEndOf,
  seasonEndsAt,
  seasonOver,
  serializeState,
} from "./index";
import type { PlayerState } from "./index";

const SEASON = 1_800_000_000_000;
const END = SEASON + SEASON_DAYS * DAY_MS;
const YEAR = 365 * DAY_MS;

/** Une partie qui vit : des récoltes au début, puis tout ce qui pousse jusqu'à la veille. */
function busy(): PlayerState {
  let state = createPlayer(11, SEASON, SEASON);
  for (let tap = 0; tap < 40; tap++) {
    const result = applyOrder(state, { type: "harvest", taps: 5 }, SEASON + tap * 1000);
    if (!result.ok) throw new Error(result.error);
    state = result.state;
  }
  return advance(state, END - DAY_MS).state;
}

describe("la fin de la saison", () => {
  it("tombe 27 jours de 24 h après le début, le même instant pour toute la saison", () => {
    expect(seasonEndOf(SEASON)).toBe(END);
    expect(seasonEndsAt(createPlayer(3, SEASON, SEASON + 5 * DAY_MS))).toBe(END);
    expect(seasonOver(createPlayer(3, SEASON, SEASON), END - 1)).toBe(false);
    expect(seasonOver(createPlayer(3, SEASON, SEASON), END)).toBe(true);
  });

  it("une partie ne dépasse jamais la fin : avancée un an plus tard, elle s'arrête à la fin", () => {
    const state = busy();
    const late = advance(state, END + YEAR);
    expect(late.state.now).toBe(END);
    expect(serializeState(late.state)).toBe(serializeState(advance(state, END).state));
  });

  it("une partie figée à la fin est identique un an plus tard, sans aucun événement", () => {
    const frozen = advance(busy(), END).state;
    const again = advance(frozen, END + YEAR);
    expect(again.events).toEqual([]);
    expect(again.state).toBe(frozen);
  });

  it("le temps ne recule toujours pas", () => {
    const frozen = advance(busy(), END).state;
    expect(() => advance(frozen, END - 1)).toThrow(RangeError);
  });
});
