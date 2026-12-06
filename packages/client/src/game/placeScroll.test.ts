import { describe, expect, it } from "vitest";
import { leavePlace, placeKey, spotAt } from "./placeScroll";
import type { Spots } from "./placeScroll";

/**
 * Où l'on en était dans chaque page (ADR 0066) : chaque page rouvre à la hauteur où on l'avait
 * laissée ; la cellule rouvre toujours en haut.
 */
describe("le nom d'une page", () => {
  it("dit l'onglet et la rubrique ; deux rubriques d'un même onglet sont deux pages", () => {
    expect(placeKey({ tab: "evolve", rubric: "troops" })).toBe("evolve/troops");
    expect(placeKey({ tab: "evolve", rubric: "genes" })).not.toBe(
      placeKey({ tab: "evolve", rubric: "troops" }),
    );
    expect(placeKey({ tab: "cell", rubric: null })).toBe("cell/");
  });
});

describe("retenir où l'on en était", () => {
  const none: Spots = new Map();

  it("une page jamais lue s'ouvre en haut", () => {
    expect(spotAt(none, "evolve/troops")).toBe(0);
  });

  it("une page quittée rouvre à la hauteur où on l'avait laissée", () => {
    const kept = leavePlace(none, "evolve/troops", 640);
    expect(spotAt(kept, "evolve/troops")).toBe(640);
    expect(spotAt(kept, "evolve/genes")).toBe(0);
  });

  it("chaque page garde sa hauteur, la dernière lecture l'emporte", () => {
    const first = leavePlace(none, "evolve/troops", 640);
    const both = leavePlace(first, "quests/daily", 300);
    const again = leavePlace(both, "evolve/troops", 120);
    expect(spotAt(again, "evolve/troops")).toBe(120);
    expect(spotAt(again, "quests/daily")).toBe(300);
  });

  it("la cellule rouvre toujours en haut : elle n'est jamais cachée", () => {
    const kept = leavePlace(none, "cell/", 500);
    expect(kept).toBe(none);
    expect(spotAt(new Map([["cell/", 500]]), "cell/")).toBe(0);
  });

  it("une hauteur abîmée (négative, à virgule) est remise d'aplomb", () => {
    expect(spotAt(leavePlace(none, "rivals/rivals", -40), "rivals/rivals")).toBe(0);
    expect(spotAt(leavePlace(none, "rivals/rivals", 212.6), "rivals/rivals")).toBe(213);
  });

  it("garder une hauteur ne touche pas au souvenir d'avant", () => {
    const before = leavePlace(none, "evolve/troops", 640);
    leavePlace(before, "evolve/troops", 10);
    expect(spotAt(before, "evolve/troops")).toBe(640);
  });
});
