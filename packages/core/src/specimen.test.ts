import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  createPlayer,
  humanCard,
  oceanRivals,
  organismProfile,
  rivalName,
  visibleRivals,
  withCrowd,
} from "./index";
import { WORLD_PLACES } from "./places";
import { isSpecimen } from "./screen-api";

const PLACES = Array.from({ length: BALANCE.world.organisms }, (_, slot) => slot);
const player = (slot: number, worldSeed = 27) => createPlayer(slot + 1, 0, 0, { worldSeed, slot });
const numberOf = (name: unknown): number =>
  typeof name === "object" && name !== null && "specimen" in name ? Number(name.specimen) : 0;

describe("un organisme simulé porte son numéro", () => {
  it("celui de sa place, le même dans tous les mondes : aucun n'est donné deux fois", () => {
    for (const worldSeed of [1, 27, 4242]) {
      const numbers = PLACES.map((slot) => numberOf(organismProfile(worldSeed, slot).name));
      expect(numbers).toEqual(PLACES.map((slot) => slot + 1));
    }
  });

  it("un voisin de la goutte a le sien, au-dessus de toutes les places, jamais partagé", () => {
    const owners = new Map<number, string>();
    for (const slot of PLACES) {
      for (const { id, name } of visibleRivals(27, slot)) {
        expect(numberOf(name)).toBeGreaterThan(WORLD_PLACES);
        expect(owners.get(numberOf(name)) ?? id).toBe(id);
        owners.set(numberOf(name), id);
      }
    }
    expect(new Set(owners.values()).size).toBe(owners.size);
    expect(owners.size).toBeGreaterThan(PLACES.length / 2);
  });

  it("un joueur prend la place d'un robot : son nom à lui ; il la quitte : le même numéro", () => {
    const state = player(4);
    const card = { ...humanCard({ ...player(213), tier: 9 }), name: "Mirtal", tier: 9 };
    const crowded = withCrowd(state, { cards: [card] });
    expect(rivalName(state, "o:213")).toEqual({ specimen: 214 });
    expect(rivalName(crowded, "o:213")).toBe("Mirtal");
    expect(rivalName(withCrowd(crowded, { cards: [] }), "o:213")).toEqual({ specimen: 214 });
  });

  it("une place d'invité n'a pas de robot : vide, elle n'a pas de nom", () => {
    for (let slot = BALANCE.world.organisms; slot < WORLD_PLACES; slot += 1)
      expect(rivalName(player(4), `o:${String(slot)}`)).toBe("");
  });

  it("à la carte, tout organisme simulé a un numéro, et aucun joueur", () => {
    const card = { ...humanCard({ ...player(12), tier: 9 }), tier: 9 };
    const seen = oceanRivals({ ...withCrowd(player(4), { cards: [card] }), tier: 9 });
    expect(seen.length).toBeGreaterThan(PLACES.length / 2);
    expect(seen.filter(({ human, name }) => human === isSpecimen(name))).toEqual([]);
  });
});
