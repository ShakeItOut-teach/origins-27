import { createPlayer, playerCell } from "@o27/core";
import { afterEach, describe, expect, it } from "vitest";
import { attackFacts, attackLeft, openAttack, screenAlarm } from "./attack";
import { countGesturesOn, pendingGestures } from "./gestures";
import { clearMapFocus, focusedSpot, hasFreshFocus, takeFreshFocus } from "./mapFocus";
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
  clearMapFocus();
});

describe("l'attaque qui approche (ADR 0102)", () => {
  it("le temps qui reste, à la seconde, jamais négatif", () => {
    expect(attackLeft(312_000, 0, "fr")).toBe("5 min 12");
    expect(attackLeft(0, 5_000, "fr")).toBe("0 s");
  });

  it("la fiche : qui (le rival annoncé, ADR 0105), puis l'arrivée", () => {
    const facts = attackFacts(312_000, 0, "fr", "Vorticelle");
    expect(facts.map((fact) => fact.label)).toEqual([
      translate("fr", "attack.who"),
      translate("fr", "attack.arrival"),
    ]);
    expect(facts[0]).toEqual({ label: "Qui", value: "Vorticelle", number: false });
    expect(facts[1]).toEqual({ label: "Arrivée", value: "5 min 12", number: true });
    expect(attackFacts(312_000, 0, "en", "Vorticelle")[0]?.label).toBe("Who");
  });

  it("sans annonce dans l'état, la ligne « Qui » n'est pas écrite : rien de faux", () => {
    expect(attackFacts(312_000, 0, "fr", null).map((fact) => fact.label)).toEqual(["Arrivée"]);
    expect(attackFacts(312_000, 0, "fr", "")).toHaveLength(1);
  });

  it("un toucher sur la bande, avec l'océan : il se centre sur la cellule, sans marque ; puis la fiche", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const state = { ...createPlayer(7, 0, 1000), tier: 6 };
    let sheet = 0;
    openAttack(state, () => {
      sheet += 1;
    });
    expect(hasFreshFocus()).toBe(true);
    expect(takeFreshFocus()).toEqual(playerCell(state));
    expect(focusedSpot()).toBeNull();
    expect(sheet).toBe(1);
    expect(pendingGestures(shelf)).toEqual({ attackBand: 1 });
  });

  it("au palier 5, sans océan : la fiche seule, et aucune demande en attente", () => {
    const state = { ...createPlayer(7, 0, 1000), tier: 5 };
    let sheet = 0;
    openAttack(state, () => {
      sheet += 1;
    });
    expect(sheet).toBe(1);
    expect(hasFreshFocus()).toBe(false);
  });

  it("le filet de l'écran : épais pour une attaque annoncée, fin pour le Léviathan ou un coup reçu", () => {
    expect(screenAlarm(true, false, false)).toBe("thick");
    expect(screenAlarm(true, true, true)).toBe("thick");
    expect(screenAlarm(false, true, false)).toBe("thin");
    expect(screenAlarm(false, false, true)).toBe("thin");
    expect(screenAlarm(false, false, false)).toBeNull();
  });
});
