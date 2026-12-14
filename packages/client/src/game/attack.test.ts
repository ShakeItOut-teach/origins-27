import { createPlayer, playerCell } from "@o27/core";
import { afterEach, describe, expect, it } from "vitest";
import { attackFacts, attackLeft, openAttack } from "./attack";
import { countGesturesOn, pendingGestures } from "./gestures";
import { clearMapFocus, focusedSpot } from "./mapFocus";
import { translate } from "./text";

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

afterEach(() => {
  countGesturesOn(null);
});

describe("l'attaque qui approche (ADR 0101)", () => {
  it("le temps qui reste, à la seconde, jamais négatif", () => {
    expect(attackLeft(312_000, 0, "fr")).toBe("5 min 12");
    expect(attackLeft(0, 5_000, "fr")).toBe("0 s");
  });

  it("la fiche : qui, puis l'arrivée ; l'attaquant est connu au combat", () => {
    const facts = attackFacts(312_000, 0, "fr");
    expect(facts.map((fact) => fact.label)).toEqual([
      translate("fr", "attack.who"),
      translate("fr", "attack.arrival"),
    ]);
    expect(facts[0]?.value).toBe(translate("fr", "attack.whoAtFight"));
    expect(facts[1]).toEqual({ label: "Arrivée", value: "5 min 12", number: true });
    expect(attackFacts(312_000, 0, "en")[0]?.label).toBe("Who");
  });

  it("un toucher sur la bande : l'océan sur la cellule, puis la fiche, et le geste compté (règle C-17)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const state = createPlayer(7, 0, 1000);
    let sheet = 0;
    openAttack(state, () => {
      sheet += 1;
    });
    expect(focusedSpot()).toEqual(playerCell(state));
    expect(sheet).toBe(1);
    expect(pendingGestures(shelf)).toEqual({ attackBand: 1 });
    clearMapFocus();
  });
});
