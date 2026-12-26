import { withCrowd } from "@o27/core";
import type { FriendRead } from "@o27/data/friends-page";
import { describe, expect, it } from "vitest";
import { friendFacts, friendLook } from "./friendCard";
import { humanCard } from "./human.fixture";
import { allied } from "./neighbours.fixture";

const friend: FriendRead = {
  ...{ id: 4, name: "Ragophe", slot: 12, hue: 210 },
  portrait: { figure: "tyrannosaur", water: "cobalt", outline: "ferns" },
};
const card = { ...humanCard(12, "krk"), zone: 0, x: 31, y: -44 };

describe("la fiche d'un ami (ADR 0216)", () => {
  it("dans le même océan : sa vraie place, comme depuis le classement", () => {
    const facts = friendFacts(withCrowd(allied(), { cards: [card] }), friend);
    expect(facts.place).toMatchObject({ x: 31, y: -44 });
    expect(facts.human).toBe(true);
  });

  it("dans un autre océan, ou pas encore revenu : son nom et son portrait, sans lieu", () => {
    for (const one of [friend, { ...friend, slot: undefined }]) {
      const facts = friendFacts(withCrowd(allied(), { cards: [] }), one);
      expect(facts).toMatchObject({ name: "Ragophe", place: null, banner: null });
      expect(facts.look).toMatchObject({ figure: "tyrannosaur", water: "cobalt", hue: 210 });
    }
  });

  it("un portrait illisible ou absent montre une cellule, pas une panne", () => {
    expect(friendLook({ ...friend, portrait: null }).figure).toBe("cell");
    expect(friendLook({ id: 9, name: null, portrait: null }).hue).toBe(0);
  });
});
