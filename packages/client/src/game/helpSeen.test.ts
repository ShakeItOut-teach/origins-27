import { describe, expect, it } from "vitest";
import { HELP_SEEN_KEY, markHelpSeen, readHelpSeen, unseenLeft } from "./helpSeen";
import type { HelpSeen } from "./helpSeen";

/** Un stockage en mémoire, comme `localStorage`. */
function shelf(start: Record<string, string> = {}) {
  const items = new Map(Object.entries(start));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const nothing: HelpSeen = { season: null, ids: new Set() };

describe("la marque de la bouée, vue (ADR 0137)", () => {
  it("ouvrir l'aide retient les tutos montrés, et la pastille ne les compte plus", () => {
    const storage = shelf();
    const seen = markHelpSeen(storage, nothing, { season: null, shown: ["Harvest", "Build"] });
    expect(unseenLeft(["Harvest", "Build"], seen, null)).toEqual([]);
    expect(readHelpSeen(storage, null).ids).toEqual(new Set(["Build", "Harvest"]));
  });

  it("un tuto qui s'ouvre ensuite la fait revenir, pour lui seul", () => {
    const seen = markHelpSeen(shelf(), nothing, { season: null, shown: ["Harvest"] });
    expect(unseenLeft(["Harvest", "Mutate"], seen, null)).toEqual(["Mutate"]);
  });

  it("ce qui était vu le reste à la visite suivante, en s'ajoutant", () => {
    const storage = shelf();
    const first = markHelpSeen(storage, nothing, { season: 3, shown: ["Harvest"] });
    markHelpSeen(storage, first, { season: 3, shown: ["Build"] });
    expect(readHelpSeen(storage, 3).ids).toEqual(new Set(["Build", "Harvest"]));
  });

  it("une nouvelle saison repart de zéro", () => {
    const storage = shelf();
    const old = markHelpSeen(storage, nothing, { season: 1, shown: ["Harvest"] });
    expect(readHelpSeen(storage, 2).ids.size).toBe(0);
    expect(unseenLeft(["Harvest"], old, 2)).toEqual(["Harvest"]);
    const fresh = markHelpSeen(storage, old, { season: 2, shown: ["Build"] });
    expect(fresh.ids).toEqual(new Set(["Build"]));
  });

  it("une valeur abîmée ou un tuto inconnu ne cassent rien", () => {
    expect(readHelpSeen(shelf({ [HELP_SEEN_KEY]: "{pas du json" }), null).ids.size).toBe(0);
    expect(readHelpSeen(shelf({ [HELP_SEEN_KEY]: "[1,2]" }), null).ids.size).toBe(0);
    const odd = shelf({
      [HELP_SEEN_KEY]: JSON.stringify({ season: null, ids: ["Harvest", "Rien"] }),
    });
    expect(readHelpSeen(odd, null).ids).toEqual(new Set(["Harvest"]));
  });

  it("un appareil qui refuse d'écrire efface quand même la pastille pour la visite", () => {
    const refuses = {
      getItem: () => {
        throw new Error("bloqué");
      },
      setItem: () => {
        throw new Error("plein");
      },
    };
    expect(readHelpSeen(refuses, null).ids.size).toBe(0);
    const seen = markHelpSeen(refuses, nothing, { season: null, shown: ["Harvest"] });
    expect(unseenLeft(["Harvest"], seen, null)).toEqual([]);
  });
});
