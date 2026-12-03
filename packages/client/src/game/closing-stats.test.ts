// La mesure de la clôture de la saison sur l'écran du gardien (R-139, tâche A4) : relue champ
// par champ, rien n'est cru sur parole.
import { describe, expect, it } from "vitest";
import { readClosing } from "./closing-stats";
import { readStats } from "./community";

describe("la mesure de la clôture", () => {
  it("relit les chiffres du serveur", () => {
    expect(
      readClosing({
        aFiger: 12,
        figees: "480",
        deCote: 2,
        mondes: 1,
        mondesComptes: 0,
        podiumPret: false,
        rangs: 0,
      }),
    ).toEqual({
      toFreeze: 12,
      frozen: 480,
      setAside: 2,
      worlds: 1,
      countedWorlds: 0,
      podiumReady: false,
      ranks: 0,
    });
  });

  it("une réponse absente ou tordue ne casse rien", () => {
    expect(readClosing(null)).toBeNull();
    expect(readClosing([1, 2])).toBeNull();
    expect(readClosing({ podiumPret: "oui", figees: "beaucoup" })).toMatchObject({
      podiumReady: false,
      frozen: 0,
    });
  });

  it("arrive avec les autres statistiques, sous la clé « cloture »", () => {
    expect(
      readStats({ stats: { cloture: { podiumPret: true, rangs: 3 } } })?.closing,
    ).toMatchObject({ podiumReady: true, ranks: 3 });
    expect(readStats({ stats: {} })?.closing).toBeNull();
  });
});
