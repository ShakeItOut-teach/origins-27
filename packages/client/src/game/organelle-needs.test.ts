import type { OrganelleId } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import { followNeed, missingParts, missingText } from "./organelle-needs";
import { setScience } from "./text";

afterEach(() => {
  setScience(true);
  countGesturesOn(null);
});

/** Un rangement en mémoire, pour lire les gestes comptés. */
function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

describe("le refus qui dit le chemin (ADR 0104)", () => {
  it("nomme chaque bâtiment qui manque, avec son niveau, dans les mots du joueur", () => {
    setScience(false);
    expect(missingText("fr", [{ organelle: "symbiosome", level: 1 }])).toBe(
      "Il vous manque\u00A0: Symbiosome 1",
    );
    const two = [
      { organelle: "wall", level: 8 },
      { organelle: "lysosome", level: 7 },
    ] as const;
    expect(missingText("fr", two)).toBe("Il vous manque\u00A0: Paroi 8, Estomac 7");
    expect(missingText("en", [{ organelle: "plasmid", level: 2 }])).toBe(
      "You are missing: Plasmid 2",
    );
    // Avec les vrais termes de la biologie.
    setScience(true);
    expect(missingText("fr", two)).toBe("Il vous manque\u00A0: Paroi 8, Lysosome 7");
    expect(missingText("fr", [{ organelle: "reticulum", level: 1 }])).toBe(
      "Il vous manque\u00A0: Réticulum rugueux 1",
    );
  });

  it("ne dit rien quand rien ne manque", () => {
    expect(missingText("fr", [])).toBeNull();
  });
});

describe("le refus en morceaux, chaque bâtiment un lien (ADR 0104)", () => {
  it("garde la phrase entière : le début, les bâtiments, la virgule, la fin", () => {
    setScience(false);
    const parts = missingParts("fr", [
      { organelle: "wall", level: 8 },
      { organelle: "lysosome", level: 7 },
    ]);
    expect(parts).toEqual({
      before: "Il vous manque\u00A0: ",
      items: [
        { organelle: "wall", text: "Paroi 8" },
        { organelle: "lysosome", text: "Estomac 7" },
      ],
      join: ", ",
      after: "",
      more: null,
    });
    const english = missingParts("en", [{ organelle: "junctions", level: 1 }]);
    expect(english?.before).toBe("You are missing: ");
    expect(english?.items[0]?.text).toBe("Junctions 1");
  });

  it("ne dit rien quand rien ne manque", () => {
    expect(missingParts("fr", [])).toBeNull();
  });

  it("une liste trop longue pour la place : les premiers, puis combien d'autres", () => {
    setScience(false);
    const four = [
      { organelle: "wall", level: 20 },
      { organelle: "lysosome", level: 20 },
      { organelle: "golgi", level: 20 },
      { organelle: "cilia", level: 20 },
    ] as const;
    const parts = missingParts("fr", four, 2);
    expect(parts?.items.map((item) => item.organelle)).toEqual(["wall", "lysosome"]);
    expect(parts?.more).toBe("et 2 autres");
    expect(missingParts("fr", four, 3)?.more).toBe("et un autre");
    expect(missingParts("en", four, 2)?.more).toBe("and 2 more");
    expect(missingParts("en", four, 3)?.more).toBe("and one more");
    // Tout tient : personne de caché, rien à ajouter.
    expect(missingParts("fr", four, 4)?.more).toBeNull();
    expect(missingParts("fr", four)?.more).toBeNull();
  });
});

describe("un bâtiment du refus touché est compté (règle C-17)", () => {
  it("ferme ce qui est ouvert, puis ouvre la fiche, et compte `missingBuildingLink`", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const steps: string[] = [];
    const open = (id: OrganelleId) => steps.push(`open:${id}`);
    followNeed("plasmid", open, () => steps.push("leave"));
    followNeed("wall", open);
    expect(steps).toEqual(["leave", "open:plasmid", "open:wall"]);
    expect(pendingGestures(shelf)).toEqual({ missingBuildingLink: 2 });
  });
});
