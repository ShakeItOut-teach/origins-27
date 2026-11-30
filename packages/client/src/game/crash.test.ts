import { beforeEach, describe, expect, it } from "vitest";
import { recordCrash, takeCrashes } from "./crash";

/** Une erreur d'affichage est notée par un code stable, jamais par son message (règle C-05). */
describe("le journal des erreurs d'affichage", () => {
  beforeEach(() => {
    takeCrashes();
  });

  it("garde les codes dans l'ordre, et se vide quand on le relève", () => {
    recordCrash("rendu_casse");
    recordCrash("pixi_init");
    expect(takeCrashes()).toEqual(["rendu_casse", "pixi_init"]);
    expect(takeCrashes()).toEqual([]);
  });

  it("ne grossit pas sans fin : il garde les vingt derniers", () => {
    for (let index = 0; index < 25; index++) recordCrash("dessin_casse");
    recordCrash("webgl_perdu");
    const kept = takeCrashes();
    expect(kept).toHaveLength(20);
    expect(kept.at(-1)).toBe("webgl_perdu");
  });
});
