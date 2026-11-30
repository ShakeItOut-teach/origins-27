import { beforeEach, describe, expect, it } from "vitest";
import { takeCrashes } from "./crash";
import { createPart, failedAction, retryWhenOnline } from "./lazyPart";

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

describe("un morceau qui n'est pas venu, quand le réseau revient", () => {
  it("est redemandé tout seul", async () => {
    let tries = 0;
    const part = createPart(() => {
      tries += 1;
      return tries === 1 ? Promise.reject(new Error("réseau coupé")) : Promise.resolve("carte");
    });
    const network = new EventTarget();
    const stop = retryWhenOnline(part, network);
    await part.start();
    expect(part.read()).toEqual({ status: "failed", tries: 1 });
    // Sans rappeler `start` : seul le retour du réseau peut relancer le chargement.
    network.dispatchEvent(new Event("online"));
    expect(tries).toBe(2);
    expect(part.read()).toEqual({ status: "waiting" });
    // Un chargement est déjà en cours : `start` ne le relance pas, il attend seulement sa fin.
    await part.start();
    expect(tries).toBe(2);
    expect(part.read()).toEqual({ status: "ready", value: "carte" });
    stop();
  });

  it("n'est pas redemandé s'il est arrivé, ni après qu'on a cessé d'écouter", async () => {
    let loads = 0;
    const part = createPart(() => {
      loads += 1;
      return Promise.reject(new Error("réseau coupé"));
    });
    const network = new EventTarget();
    const stop = retryWhenOnline(part, network);
    await part.start();
    stop();
    network.dispatchEvent(new Event("online"));
    expect(loads).toBe(1);

    const arrived = createPart(() => {
      loads += 1;
      return Promise.resolve("carte");
    });
    retryWhenOnline(arrived, network);
    await arrived.start();
    network.dispatchEvent(new Event("online"));
    expect(loads).toBe(2);
  });
});
