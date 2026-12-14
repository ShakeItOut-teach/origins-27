import { afterEach, describe, expect, it } from "vitest";
import { missingText } from "./organelle-needs";
import { setScience } from "./text";

afterEach(() => {
  setScience(true);
});

describe("le refus qui dit le chemin (ADR 0104)", () => {
  it("nomme chaque bâtiment qui manque, avec son niveau, dans les mots du joueur", () => {
    setScience(false);
    expect(missingText("fr", [{ organelle: "symbiosome", level: 1 }])).toBe(
      "Il vous manque : Symbiosome 1",
    );
    const two = [
      { organelle: "wall", level: 8 },
      { organelle: "lysosome", level: 7 },
    ] as const;
    expect(missingText("fr", two)).toBe("Il vous manque : Paroi 8, Estomac 7");
    expect(missingText("en", [{ organelle: "plasmid", level: 2 }])).toBe(
      "You are missing: Plasmid 2",
    );
    // Avec les vrais termes de la biologie.
    setScience(true);
    expect(missingText("fr", two)).toBe("Il vous manque : Paroi 8, Lysosome 7");
    expect(missingText("fr", [{ organelle: "reticulum", level: 1 }])).toBe(
      "Il vous manque : Réticulum rugueux 1",
    );
  });

  it("ne dit rien quand rien ne manque", () => {
    expect(missingText("fr", [])).toBeNull();
  });
});
