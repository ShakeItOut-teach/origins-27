import { MICRO, orderTier } from "@o27/core";
import type { Report } from "@o27/core";
import { FIRST_ATTACKABLE_TIER } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import {
  NO_COMBATS,
  combatKey,
  combatLoot,
  countCardShown,
  dropCombat,
  enqueueCombats,
  nextShowing,
  shownBoosts,
} from "./combatQueue";
import type { CombatReport } from "./combatQueue";
import { countGesturesOn, pendingGestures } from "./gestures";

/**
 * Les cartes de combat (demande du propriétaire du 11/12/2026) : chaque combat, attaque reçue
 * ou attaque envoyée, s'ouvre seul en une carte courte, un par un, du plus ancien au plus récent.
 */
const BOOST_TIER = orderTier("useBoost");

function report(over: Partial<Report> & Pick<Report, "at" | "kind">): Report {
  return {
    won: true,
    who: "o:3",
    sugar: 0,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 0,
    ...over,
  };
}

function fight(over: Partial<CombatReport> & Pick<CombatReport, "at" | "kind">): CombatReport {
  return { won: true, who: "o:3", sugar: 0, bricks: 0, proteins: 0, lost: 0, troops: 0, ...over };
}

/** Le journal du moteur : le plus récent en tête. */
const journal: readonly Report[] = [
  report({ at: 500, kind: "harvest" }),
  report({ at: 400, kind: "defense", won: false, who: "o:9" }),
  report({ at: 300, kind: "hunt" }),
  report({ at: 200, kind: "raid" }),
  report({ at: 100, kind: "defense" }),
];

describe("la file des cartes de combat", () => {
  it("n'enfile rien tant que le premier état n'est pas là", () => {
    expect(enqueueCombats(NO_COMBATS, journal, null)).toBe(NO_COMBATS);
  });

  it("n'enfile que les combats neufs, du plus ancien au plus récent", () => {
    const queue = enqueueCombats(NO_COMBATS, journal, 200);
    expect(queue.waiting.map((entry) => [entry.at, entry.kind])).toEqual([
      [200, "raid"],
      [400, "defense"],
    ]);
  });

  it("n'enfile jamais deux fois le même combat, même une fois montré", () => {
    const queue = enqueueCombats(NO_COMBATS, journal, 0);
    expect(enqueueCombats(queue, journal, 0)).toBe(queue);
    const shown = dropCombat(queue);
    expect(shown.waiting).toHaveLength(2);
    expect(enqueueCombats(shown, journal, 0)).toBe(shown);
  });

  it("un combat arrivé ensuite passe derrière ceux qui attendent", () => {
    const queue = enqueueCombats(NO_COMBATS, journal, 300);
    const later = enqueueCombats(queue, [report({ at: 900, kind: "raid" }), ...journal], 300);
    expect(later.waiting.map((entry) => entry.at)).toEqual([400, 900]);
  });

  it("deux combats au même instant contre deux rivaux font deux cartes", () => {
    const one = report({ at: 50, kind: "defense", who: "o:1" });
    const two = report({ at: 50, kind: "defense", who: "o:2" });
    expect(enqueueCombats(NO_COMBATS, [two, one], 0).waiting).toHaveLength(2);
    expect(combatKey(one)).not.toBe(combatKey(two));
  });

  it("retirer d'une file vide la laisse vide", () => {
    expect(dropCombat(NO_COMBATS)).toBe(NO_COMBATS);
  });
});

describe("ce qui s'ouvre, et dans quel ordre", () => {
  it("d'abord les combats, puis le bilan, puis l'ami qui pille, puis rien", () => {
    expect(nextShowing(2, true, true)).toBe("card");
    expect(nextShowing(0, true, true)).toBe("summary");
    expect(nextShowing(0, false, true)).toBe("raider");
    expect(nextShowing(0, false, false)).toBeNull();
  });
});

describe("le butin d'une carte", () => {
  const rich = { sugar: 1_240 * MICRO, bricks: MICRO - 1, proteins: 45 * MICRO };

  it("une attaque gagnée montre ce qu'elle rapporte, en plus", () => {
    const loot = combatLoot(fight({ at: 1, kind: "raid", ...rich }), 9);
    expect(loot).toEqual([
      { id: "sugar", amount: 1_240 * MICRO, sign: "plus" },
      { id: "proteins", amount: 45 * MICRO, sign: "plus" },
    ]);
  });

  it("une attaque subie montre ce qui a été pillé, en moins", () => {
    const loot = combatLoot(fight({ at: 1, kind: "defense", won: false, ...rich }), 9);
    expect(loot.map((line) => line.sign)).toEqual(["minus", "minus"]);
  });

  it("une attaque perdue ou repoussée n'a pas de butin", () => {
    expect(combatLoot(fight({ at: 1, kind: "raid", won: false, ...rich }), 9)).toEqual([]);
    expect(combatLoot(fight({ at: 1, kind: "defense", won: true, ...rich }), 9)).toEqual([]);
  });

  it("une ressource pas encore débloquée ne se montre pas (règle F-03)", () => {
    const loot = combatLoot(fight({ at: 1, kind: "raid", ...rich }), 1);
    expect(loot.map((line) => line.id)).toEqual(["sugar"]);
  });
});

describe("les accélérateurs gagnés contre un nouvel ennemi (ADR 0080)", () => {
  afterEach(() => {
    countGesturesOn(null);
  });

  it("ne se montrent qu'à partir de leur palier", () => {
    expect(shownBoosts(2, BOOST_TIER)).toBe(2);
    for (let tier = FIRST_ATTACKABLE_TIER; tier < BOOST_TIER; tier += 1) {
      expect(shownBoosts(1, tier)).toBe(0);
    }
  });

  it("la carte montrée est comptée, avec les accélérateurs qu'elle annonce (règle C-17)", () => {
    const items = new Map<string, string>();
    const storage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => {
        items.set(key, value);
      },
    };
    countGesturesOn(storage);
    countCardShown(0);
    countCardShown(2);
    expect(pendingGestures(storage)).toEqual({ combatCard: 2, newFoeBoost: 2 });
  });
});
