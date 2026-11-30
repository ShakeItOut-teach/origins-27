import { describe, expect, it } from "vitest";
import { orNothing } from "./lazyPart";

/**
 * Un morceau du jeu chargé à la demande peut ne pas arriver (réseau coupé, version remplacée
 * en ligne). Son échec ne doit jamais remonter jusqu'au rendu : React démonterait tout, et
 * le joueur verrait une page blanche (règle F-05).
 */
describe("un morceau chargé à la demande", () => {
  it("qui ne se télécharge pas rend « rien », sans erreur", async () => {
    const load = orNothing(() => Promise.reject(new Error("réseau coupé")), "rien");
    await expect(load()).resolves.toBe("rien");
  });

  it("qui arrive est rendu tel quel", async () => {
    const load = orNothing(() => Promise.resolve("fiche"), "rien");
    await expect(load()).resolves.toBe("fiche");
  });

  it("qui a échoué une fois est redemandé la fois suivante", async () => {
    let tries = 0;
    const load = orNothing(() => {
      tries += 1;
      return tries === 1 ? Promise.reject(new Error("réseau coupé")) : Promise.resolve("fiche");
    }, "rien");
    expect(await load()).toBe("rien");
    expect(await load()).toBe("fiche");
  });
});
