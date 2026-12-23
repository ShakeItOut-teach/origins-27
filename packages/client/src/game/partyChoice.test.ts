import { partyOf } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  choiceGesture,
  markOf,
  openingChoice,
  partyFor,
  shortcutParty,
  thirdOf,
} from "./partyChoice";
import { rowsOf } from "./army";

const total = (party: Readonly<Record<string, number>>): number =>
  TROOP_IDS.reduce((sum, id) => sum + (party[id] ?? 0), 0);

const ARMY = partyOf({ toxic: 9, scout: 6, guardian: 5, hunter: 36, swift: 12 });

describe("un tiers de l'armée", () => {
  it("compte toute l'armée, arrondie au-dessus, puis la répartit entre les troupes", () => {
    expect(thirdOf(ARMY)).toEqual(
      partyOf({ toxic: 3, scout: 2, guardian: 2, hunter: 12, swift: 4 }),
    );
    expect(total(thirdOf(ARMY))).toBe(23);
  });

  it("une troupe seule peut rester entière à la maison, jamais toute l'armée", () => {
    const small = partyOf({ toxic: 2, guardian: 1, hunter: 8, swift: 2 });
    expect(thirdOf(small)).toEqual(partyOf({ toxic: 1, hunter: 3, swift: 1 }));
    expect(total(thirdOf(partyOf({ hunter: 1 })))).toBe(1);
    expect(total(thirdOf(partyOf({ hunter: 1, swift: 1, armored: 1 })))).toBe(1);
  });

  it("aucune cellule : personne ne part", () => {
    expect(thirdOf(partyOf())).toEqual(partyOf());
  });

  it("jamais plus d'une sorte que ce qu'il y a, et toujours le tiers exact, pour toute armée", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const troops = partyOf();
      TROOP_IDS.forEach((id, index) => {
        troops[id] = (seed * (index + 3) * 7919) % (index % 3 === 0 ? 4 : 97);
      });
      const third = thirdOf(troops);
      expect(total(third)).toBe(Math.ceil(total(troops) / 3));
      for (const id of TROOP_IDS) {
        expect(third[id]).toBeGreaterThanOrEqual(Math.floor(troops[id] / 3));
        expect(third[id]).toBeLessThanOrEqual(Math.ceil(troops[id] / 3));
      }
    }
  });
});

describe("le groupe choisi", () => {
  const just = partyOf({ scout: 6 });

  it("un raccourci donne son groupe et reste marqué, même quand l'armée change", () => {
    const all = shortcutParty("all", ARMY, just);
    expect(partyFor(all, ARMY)).toEqual(ARMY);
    const grown = { ...ARMY, hunter: 40 };
    expect(partyFor(all, grown)).toEqual(grown);
    expect(markOf(all, grown, just)).toBe("all");
    const third = shortcutParty("third", ARMY, just);
    expect(partyFor(third, grown)).toEqual(thirdOf(grown));
    expect(markOf(third, grown, just)).toBe("third");
  });

  it("« Juste assez » n'est marqué que tant que ce groupe est encore le plus petit qui gagne", () => {
    const enough = shortcutParty("just", ARMY, just);
    expect(partyFor(enough, ARMY)).toEqual(just);
    expect(markOf(enough, ARMY, just)).toBe("just");
    expect(markOf(enough, ARMY, partyOf({ scout: 5 }))).toBeNull();
    expect(markOf(enough, ARMY, null)).toBeNull();
  });

  it("réglé à la main, plus aucun raccourci n'est marqué", () => {
    const byHand = { by: "slid", party: { ...ARMY, hunter: 24 } } as const;
    expect(markOf(byHand, ARMY, just)).toBeNull();
    expect(partyFor(byHand, ARMY).hunter).toBe(24);
    expect(partyFor(byHand, { ...ARMY, hunter: 10 }).hunter).toBe(10);
  });
});

describe("le groupe proposé à l'ouverture", () => {
  it("sans dernier groupe, tout le monde part", () => {
    expect(openingChoice(ARMY, null, null)).toMatchObject({ by: "all", recalled: false });
  });

  it("le dernier groupe, dans la limite des cellules présentes, sans raccourci marqué", () => {
    const last = { ...partyOf({ hunter: 90, swift: 1 }) };
    const choice = openingChoice(ARMY, last, null);
    expect(partyFor(choice, ARMY)).toEqual(partyOf({ hunter: 36, swift: 1 }));
    expect(markOf(choice, ARMY, null)).toBeNull();
  });

  it("le dernier groupe égal à un raccourci : ce raccourci est marqué", () => {
    const just = partyOf({ scout: 6 });
    expect(openingChoice(ARMY, ARMY, just)).toMatchObject({ by: "all", recalled: true });
    expect(openingChoice(ARMY, thirdOf(ARMY), just).by).toBe("third");
    expect(openingChoice(ARMY, just, just).by).toBe("just");
  });

  it("plus aucune de ses cellules : tout le monde part", () => {
    const gone = openingChoice(partyOf({ armored: 2 }), partyOf({ hunter: 3 }), null);
    expect(gone).toMatchObject({ by: "all", recalled: false });
  });
});

describe("ce que l'on compte d'un envoi", () => {
  it("la dernière façon de régler le groupe, et rien d'un groupe laissé tel quel", () => {
    expect(choiceGesture("all")).toBe("partyAll");
    expect(choiceGesture("third")).toBe("partyThird");
    expect(choiceGesture("just")).toBe("partyJust");
    expect(choiceGesture("slid")).toBe("partySlid");
    expect(choiceGesture("typed")).toBe("partyTyped");
    expect(choiceGesture("added")).toBeNull();
    expect(choiceGesture("last")).toBeNull();
  });
});

describe("l'ordre des troupes", () => {
  it("le plus haut niveau d'abord, puis la plus forte attaque, sans les absentes", () => {
    expect(rowsOf(ARMY)).toEqual(["toxic", "scout", "guardian", "hunter", "swift"]);
  });
});
