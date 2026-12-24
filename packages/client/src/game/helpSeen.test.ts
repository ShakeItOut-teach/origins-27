import { describe, expect, it } from "vitest";
import { MAX_RELEASED_TIER, TUTORIALS, tutorialChapter } from "@o27/data";
import {
  HELP_SEEN_KEY,
  helpLeft,
  helpWaiting,
  markHelpSeen,
  readHelpSeen,
  unseenLeft,
} from "./helpSeen";
import type { HelpSeen } from "./helpSeen";
import { startTutorial } from "./tutorial";
import type { TutorialMemory } from "./tutorial";
import { openSession } from "./tutorialRun";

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
const none: TutorialMemory = { done: new Set(), skipped: new Set() };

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

  it("le nombre sur le « ? » : les tutos ouverts pas faits, passés compris, sauf celui en cours", () => {
    const opened = TUTORIALS.filter((tutorial) => tutorialChapter(tutorial) <= 1).length;
    expect(helpWaiting(1, openSession(none, 0), nothing)).toEqual({ count: opened, tone: "alert" });
    const building = { ...openSession(none, 0), running: startTutorial("Build", 0) };
    expect(helpWaiting(1, building, nothing).count).toBe(opened - 1);
    const memory: TutorialMemory = { done: new Set(["Harvest"]), skipped: new Set(["Build"]) };
    expect(helpWaiting(1, openSession(memory, 0), nothing).count).toBe(opened - 1);
    const everything: TutorialMemory = {
      done: new Set(TUTORIALS.map((tutorial) => tutorial.id)),
      skipped: new Set(),
    };
    expect(helpWaiting(MAX_RELEASED_TIER, openSession(everything, 0), nothing).count).toBe(0);
  });

  it("l'aide ouverte, la pastille s'efface ; elle revient pour un tuto qu'elle n'a pas montré", () => {
    const session = openSession(none, 0);
    const shown: HelpSeen = { season: null, ids: new Set(helpLeft(1, session)) };
    expect(helpWaiting(1, session, shown).count).toBe(0);
    const later = TUTORIALS.filter((tutorial) => tutorialChapter(tutorial) === 2).length;
    expect(later).toBeGreaterThan(0);
    expect(helpWaiting(2, session, shown).count).toBe(later);
    const lastSeason: HelpSeen = { season: 1, ids: shown.ids };
    expect(helpWaiting(1, session, lastSeason).count).toBe(helpLeft(1, session).length);
  });
});
