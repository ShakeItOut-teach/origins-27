import { beforeEach, describe, expect, it } from "vitest";
import { takeCrashes } from "./crash";
import { createPart, failedAction, orNothing } from "./lazyPart";

/**
 * Un morceau du jeu chargé à la demande peut ne pas arriver (réseau coupé, version remplacée
 * en ligne). Le joueur voit qu'on attend, puis le morceau ; s'il ne vient pas, il le sait et
 * peut réessayer : jamais de page blanche (règle F-05).
 */
describe("un morceau chargé à la demande", () => {
  beforeEach(() => {
    takeCrashes();
  });

  it("attend d'abord, puis montre le morceau arrivé", async () => {
    const part = createPart(() => Promise.resolve("carte"));
    expect(part.read()).toEqual({ status: "waiting" });
    await part.start();
    expect(part.read()).toEqual({ status: "ready", value: "carte" });
  });

  it("qui ne se télécharge pas : le joueur le sait, et le code est noté", async () => {
    const part = createPart(() => Promise.reject(new Error("réseau coupé")));
    await part.start();
    expect(part.read()).toEqual({ status: "failed", tries: 1 });
    expect(takeCrashes()).toEqual(["morceau_absent"]);
  });

  it("qui a échoué se réessaie, et l'attente se voit de nouveau", async () => {
    let tries = 0;
    const part = createPart(() => {
      tries += 1;
      return tries === 1 ? Promise.reject(new Error("réseau coupé")) : Promise.resolve("carte");
    });
    await part.start();
    const again = part.start();
    expect(part.read()).toEqual({ status: "waiting" });
    await again;
    expect(part.read()).toEqual({ status: "ready", value: "carte" });
  });

  it("n'est chargé qu'une fois, même demandé deux fois", async () => {
    let loads = 0;
    const part = createPart(() => {
      loads += 1;
      return Promise.resolve("carte");
    });
    await Promise.all([part.start(), part.start()]);
    await part.start();
    expect(loads).toBe(1);
  });

  it("prévient ceux qui l'écoutent, et plus ceux qui sont partis", async () => {
    const part = createPart(() => Promise.resolve("carte"));
    const heard: string[] = [];
    const stop = part.subscribe(() => heard.push(part.read().status));
    await part.start();
    stop();
    expect(heard).toEqual(["ready"]);
  });
});

describe("ce que propose un morceau qui ne vient pas", () => {
  it("d'abord réessayer", () => {
    expect(failedAction(1)).toBe("retry");
  });

  it("après deux pannes, recharger la page : le navigateur a pu retenir la panne", () => {
    expect(failedAction(2)).toBe("reload");
    expect(failedAction(5)).toBe("reload");
  });
});

describe("un morceau qui, s'il ne vient pas, ne rend rien", () => {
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
