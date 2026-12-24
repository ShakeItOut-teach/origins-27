import { describe, expect, it } from "vitest";
import { closesRail, hidesReading, hidesTarget, staysOpen, toggleRail, wakeRail } from "./infoRail";

describe("le contenu d'un repère ne cache pas ce que montre un tuto", () => {
  const pop = { top: 100, left: 60, width: 280, height: 120 };

  it("un élément sous le contenu le fait s'effacer", () => {
    expect(hidesReading(pop, { top: 150, left: 100, width: 80, height: 44 })).toBe(true);
    expect(hidesReading(pop, { top: 0, left: 0, width: 400, height: 800 })).toBe(true);
  });

  it("un élément à côté, au-dessus ou en dessous ne le gêne pas", () => {
    expect(hidesReading(pop, { top: 300, left: 60, width: 280, height: 44 })).toBe(false);
    expect(hidesReading(pop, { top: 100, left: 0, width: 50, height: 44 })).toBe(false);
    expect(hidesReading(pop, { top: 40, left: 60, width: 280, height: 60 })).toBe(false);
  });

  it("se toucher par un bord ne compte pas", () => {
    expect(hidesReading(pop, { top: 220, left: 60, width: 10, height: 10 })).toBe(false);
    expect(hidesReading(pop, { top: 100, left: 340, width: 10, height: 10 })).toBe(false);
  });
});

describe("le contenu s'efface quand il cache l'élément montré, pas quand il le porte", () => {
  const pop = { top: 100, left: 60, width: 280, height: 120 };

  it("un élément de la page sous le contenu : il s'efface", () => {
    expect(hidesTarget(pop, { top: 200, left: 100, width: 80, height: 80, inRail: false })).toBe(
      true,
    );
  });

  it("une rubrique tout entière sous le contenu, son milieu dedans : il s'efface (ADR 0092)", () => {
    expect(hidesTarget(pop, { top: 104, left: 242, width: 58, height: 52, inRail: false })).toBe(
      true,
    );
  });

  it("le bouton de la crise, rangé dans « Alertes » ouvert : le contenu reste", () => {
    expect(hidesTarget(pop, { top: 96, left: 56, width: 288, height: 60, inRail: true })).toBe(
      false,
    );
  });

  it("un élément à côté : rien à effacer", () => {
    expect(hidesTarget(pop, { top: 300, left: 60, width: 80, height: 40, inRail: false })).toBe(
      false,
    );
  });
});

describe("un repère qui s'ouvre de lui-même", () => {
  const none = new Map<string, string>();

  it("un nouvel objectif de tuto ouvre son repère", () => {
    const woken = wakeRail(none, [{ id: "alerts" }, { id: "tuto", wake: "Build:0" }], null);
    expect(woken.open).toBe("tuto");
    expect(woken.seen.get("tuto")).toBe("Build:0");
  });

  it("le même objectif ne le rouvre pas une fois refermé", () => {
    const seen = new Map([["tuto", "Build:0"]]);
    expect(wakeRail(seen, [{ id: "tuto", wake: "Build:0" }], null).open).toBeNull();
    expect(wakeRail(seen, [{ id: "tuto", wake: "Build:1" }], null).open).toBe("tuto");
  });

  it("il ne ferme jamais le repère que le joueur lit", () => {
    const items = [{ id: "alerts" }, { id: "tuto", wake: "Crisis:0" }];
    const woken = wakeRail(none, items, "alerts");
    expect(woken.open).toBe("alerts");
    // L'objectif est noté : refermer les alertes ne rouvre pas le tuto pour la même étape.
    expect(wakeRail(woken.seen, items, null).open).toBeNull();
  });

  it("un repère qui disparaît se ferme, et se réveille de nouveau s'il revient", () => {
    const seen = new Map([["tuto", "Build:0"]]);
    const gone = wakeRail(seen, [{ id: "events" }], "tuto");
    expect(gone.open).toBeNull();
    expect(gone.seen.has("tuto")).toBe(false);
    expect(wakeRail(gone.seen, [{ id: "tuto", wake: "Build:0" }], null).open).toBe("tuto");
  });
});

describe("toucher un repère", () => {
  it("l'ouvre, et ferme celui qui était ouvert", () => {
    expect(toggleRail(null, "alerts")).toEqual({ open: "alerts", opened: true });
    expect(toggleRail("tuto", "alerts")).toEqual({ open: "alerts", opened: true });
  });

  it("le referme s'il était ouvert", () => {
    expect(toggleRail("alerts", "alerts")).toEqual({ open: null, opened: false });
  });
});

describe("un repère ouvert qui cacherait l'élément montré", () => {
  it("ouvert de lui-même, il se referme : le cadre et le guide suffisent, l'icône reste", () => {
    expect(staysOpen("wake", true)).toBe(false);
    expect(staysOpen("wake", false)).toBe(true);
  });

  it("ouvert d'un toucher, il reste : « Passer » est toujours à portée", () => {
    expect(staysOpen("touch", true)).toBe(true);
    expect(staysOpen("touch", false)).toBe(true);
  });
});

describe("ce qui referme la bulle d'un repère", () => {
  it("un toucher hors des repères, pas dedans", () => {
    expect(closesRail({ kind: "pointer", inside: false })).toBe(true);
    expect(closesRail({ kind: "pointer", inside: true })).toBe(false);
  });

  it("Échap, pas une autre touche", () => {
    expect(closesRail({ kind: "key", key: "Escape" })).toBe(true);
    expect(closesRail({ kind: "key", key: "Enter" })).toBe(false);
  });
});

describe("un repère ouvert de lui-même ne cache pas une consigne à lire (ADR 0162)", () => {
  const pop = { top: 100, left: 620, width: 340, height: 100 };

  it("il se referme s'il recouvre la consigne, même loin de l'élément montré", () => {
    expect(hidesReading(pop, { top: 109, left: 410, width: 420, height: 63 })).toBe(true);
    expect(hidesReading(pop, { top: 300, left: 410, width: 420, height: 63 })).toBe(false);
  });

  it("aucune consigne dans la page : rien ne change", () => {
    expect(hidesReading(pop, null)).toBe(false);
  });
});
