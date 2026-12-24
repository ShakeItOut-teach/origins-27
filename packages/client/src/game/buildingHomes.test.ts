import { createPlayer, maxLevelOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import {
  arrivalHere,
  arrivalVerb,
  buildingPage,
  followArrival,
  organelleWaiting,
  touchBuilding,
} from "./buildingHomes";
import type { Arrival } from "./buildingHomes";
import { countGesturesOn, pendingGestures } from "./gestures";
import type { Place } from "./tabs";

afterEach(() => {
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

/** Un joueur du palier 12, ce bâtiment au niveau donné (3 par défaut). */
function player(id: OrganelleId, level = 3): PlayerState {
  const base = createPlayer(7, 0, 1000, { worldSeed: 3, slot: 4 });
  return { ...base, tier: 12, organelles: { ...base.organelles, [id]: level } };
}

const allied = { tier: 12, inAlliance: true };
const page = (id: OrganelleId, context = allied, level = 3) => buildingPage(id, level, context);

describe("toucher un bâtiment mène à sa page (ADR 0125)", () => {
  it("chaque bâtiment bâti mène à sa première page ouverte", () => {
    expect(page("plasmid")).toEqual({ tab: "evolve", rubric: "cell" });
    expect(page("reticulum")).toEqual({ tab: "evolve", rubric: "troops" });
    expect(page("symbiosome")).toEqual({ tab: "cell", rubric: "chests" });
    expect(page("junctions")).toEqual({ tab: "alliance", rubric: "news" });
    expect(page("wall")).toEqual({ tab: "stories", rubric: "defense" });
    expect(page("vacuole")).toEqual({ tab: "cell", rubric: "stock" });
  });

  it("aucun bâtiment n'ouvre l'onglet Carte (ADR 0172)", () => {
    for (const id of ORGANELLE_IDS) expect(page(id)?.tab, id).not.toBe("map");
  });

  it("les Cils, l'appareil de Golgi, le Lysosome et les Récepteurs ouvrent leur propre fiche", () => {
    for (const id of ["cilia", "golgi", "lysosome", "receptor"] as const) {
      const opened: OrganelleId[] = [];
      const ways = {
        go: () => {
          throw new Error("la fiche seule s'ouvre");
        },
        open: (one: OrganelleId) => opened.push(one),
      };
      expect(touchBuilding(player(id), id, ways), id).toBeNull();
      expect(opened).toEqual([id]);
    }
  });

  it("le Noyau, la Mitochondrie, le Ribosome et le Centrosome n'ont que leur fiche", () => {
    for (const id of ["nucleus", "mitochondrion", "ribosome", "nursery"] as const) {
      expect(page(id), id).toBeNull();
    }
  });

  it("une page que le palier n'a pas ouverte n'existe pas : la suivante, ou la fiche", () => {
    // Au palier 4, le Plasmide existe, mais pas encore les évolutions : ses gènes.
    expect(page("plasmid", { tier: 4, inAlliance: false })).toEqual({
      tab: "evolve",
      rubric: "genes",
    });
    // Sans alliance, les rubriques de l'alliance n'existent pas.
    expect(page("junctions", { tier: 12, inAlliance: false })).toBeNull();
    for (const id of ORGANELLE_IDS.filter((one) => one !== "symbiosome")) {
      expect(page(id, { tier: 0, inAlliance: false }), id).toBeNull();
    }
  });

  it("le Symbiosome, maison des héros, mène à eux dès le premier palier, à son niveau de naissance", () => {
    const first = { tier: 0, inAlliance: false };
    expect(page("symbiosome", first, 1)).toEqual({ tab: "cell", rubric: "chests" });
  });

  it("un bâtiment pas encore bâti ouvre sa fiche, pour qu'on le bâtisse", () => {
    for (const id of ORGANELLE_IDS) expect(page(id, allied, 0), id).toBeNull();
  });

  it("mène à la page, n'ouvre pas la fiche, et compte `buildingToHome`", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const went: Place[] = [];
    const opened: OrganelleId[] = [];
    const arrival = touchBuilding(player("wall"), "wall", {
      go: (tab, rubric) => went.push({ tab, rubric }),
      open: (id) => opened.push(id),
    });
    expect(went).toEqual([{ tab: "stories", rubric: "defense" }]);
    expect(opened).toEqual([]);
    expect(arrival).toEqual({ id: "wall", place: { tab: "stories", rubric: "defense" } });
    expect(pendingGestures(shelf)).toEqual({ buildingToHome: 1 });
  });

  it("un bâtiment sans page ouvre sa fiche, sans rien compter de plus", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const went: Place[] = [];
    const opened: OrganelleId[] = [];
    const ways = {
      go: (tab: Place["tab"], rubric: NonNullable<Place["rubric"]>) => went.push({ tab, rubric }),
      open: (id: OrganelleId) => opened.push(id),
    };
    expect(touchBuilding(player("mitochondrion"), "mitochondrion", ways)).toBeNull();
    expect(touchBuilding(player("wall", 0), "wall", ways)).toBeNull();
    expect(went).toEqual([]);
    expect(opened).toEqual(["mitochondrion", "wall"]);
    expect(pendingGestures(shelf)).toEqual({});
  });
});

describe("la pastille d'un organite (ADR 0172)", () => {
  const chests = { count: 3, tone: "reward" } as const;
  const stock = { count: 1, tone: "alert" } as const;
  const defense = { count: 1, tone: "alert" } as const;

  it("le Symbiosome porte celle des coffres, la Vacuole celle du stock", () => {
    expect(organelleWaiting("symbiosome", { chests, stock })).toBe(chests);
    expect(organelleWaiting("vacuole", { chests, stock })).toBe(stock);
  });

  it("plus de coffre, plus de pastille", () => {
    expect(organelleWaiting("symbiosome", { stock })).toBeUndefined();
    expect(organelleWaiting("symbiosome")).toBeUndefined();
  });

  it("un organite dont la page a son bouton dans un onglet n'en porte pas", () => {
    for (const id of ORGANELLE_IDS.filter((one) => one !== "symbiosome" && one !== "vacuole")) {
      expect(organelleWaiting(id, { chests, stock, defense, genes: chests }), id).toBeUndefined();
    }
  });
});

describe("le bandeau d'arrivée (ADR 0125)", () => {
  const arrival: Arrival = { id: "wall", place: { tab: "stories", rubric: "defense" } };

  it("n'est là que sur la page où le bâtiment a mené", () => {
    expect(arrivalHere(arrival, { tab: "stories", rubric: "defense" })).toBe(arrival);
    expect(arrivalHere(arrival, { tab: "stories", rubric: "reports" })).toBeNull();
    expect(arrivalHere(arrival, { tab: "cell", rubric: null })).toBeNull();
    expect(arrivalHere(null, { tab: "stories", rubric: "defense" })).toBeNull();
  });

  it("touché, il ouvre la fiche du bâtiment et compte `arrivalBand`", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const opened: OrganelleId[] = [];
    followArrival("golgi", (id) => opened.push(id));
    expect(opened).toEqual(["golgi"]);
    expect(pendingGestures(shelf)).toEqual({ arrivalBand: 1 });
  });

  it("dit « Améliorer » ; au plus haut niveau, seulement « Ouvrir »", () => {
    const golgi = player("golgi");
    expect(arrivalVerb(golgi, "golgi")).toBe("action.upgrade");
    const top = player("golgi", maxLevelOf(golgi, "golgi"));
    expect(arrivalVerb(top, "golgi")).toBe("building.arrivalOpen");
  });

  it("avant le palier du bouton Améliorer, le bandeau du Symbiosome dit seulement « Ouvrir »", () => {
    const at = (tier: number) => ({ ...createPlayer(7, 0, 1000), tier });
    expect(arrivalVerb(at(1), "symbiosome")).toBe("building.arrivalOpen");
    expect(arrivalVerb(at(2), "symbiosome")).toBe("action.upgrade");
  });
});
