import { createPlayer, humanCard as cardOf, shownName, speciesOf, withCrowd } from "@o27/core";
import { describe, expect, it } from "vitest";
import { humanCard } from "./human.fixture";
import { NAME_HELD_MS, named, ownName } from "./ownName";

const born = { ...createPlayer(7, 0, 1000, { worldSeed: 27, slot: 4 }), tier: 4 };
const latin = speciesOf(born).name;
const other = humanCard(12);
const seen = withCrowd(born, { cards: [cardOf(born), other] });

const mine = (state: typeof born) => state.crowd?.cards.find(({ slot }) => slot === 4);

describe("son propre nom, dès que le serveur l'a gardé", () => {
  it("le nom choisi se pose sur sa vitrine, l'espèce dessous ; les autres ne changent pas", () => {
    const now = named(seen, "Mirtal");
    expect(shownName(now)).toBe("Mirtal");
    expect(mine(now)).toMatchObject({ name: "Mirtal", species: latin });
    expect(now.crowd?.cards).toContain(other);
    expect(now.crowd?.cards).toHaveLength(2);
  });

  it("un second changement garde l'espèce, et retirer le nom la rend", () => {
    const twice = named(named(seen, "Mirtal"), "Nova");
    expect(mine(twice)).toMatchObject({ name: "Nova", species: latin });
    const back = named(twice, null);
    expect(shownName(back)).toBe(latin);
    expect(mine(back)).not.toHaveProperty("species");
  });

  it("sans vitrine à soi, elle est ajoutée à sa place", () => {
    const now = named(withCrowd(born, { cards: [other] }), "Mirtal");
    expect(shownName(now)).toBe("Mirtal");
    expect(now.crowd?.cards.map(({ slot }) => slot)).toEqual([4, 12]);
  });

  it("rien à changer : la même partie, au même objet", () => {
    const now = named(seen, "Mirtal");
    expect(named(now, "Mirtal")).toBe(now);
    expect(named(seen, null)).toBe(seen);
  });

  it("une foule plus vieille que le changement ne ramène pas l'ancien nom, puis le serveur reprend la main", () => {
    const own = ownName();
    expect(own.keep(seen)).toBe(seen);
    own.take(seen, "Mirtal", 1000);
    expect(shownName(own.keep({ ...seen, now: 1000 + NAME_HELD_MS }))).toBe("Mirtal");
    expect(shownName(own.keep({ ...seen, now: 1001 + NAME_HELD_MS }))).toBe(latin);
  });

  it("un nom gardé ne se pose pas sur une autre partie", () => {
    const own = ownName();
    own.take(seen, "Mirtal", 1000);
    const another = { ...seen, seed: seen.seed + 1 };
    expect(own.keep(another)).toBe(another);
  });

  it("un ancien nom relu n'est pas gardé contre le serveur", () => {
    const fresh = named(seen, "Nova");
    for (const chosenAt of [1000 - 8 * 86_400_000, null]) {
      const own = ownName();
      own.take(seen, "Mirtal", chosenAt);
      expect(own.keep(fresh)).toBe(fresh);
    }
  });
});
