import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TUTORIALS, tutorialChapter } from "@o27/data";
import type { Gesture, TutorialId } from "@o27/data";
import { HELP_SEEN_KEY } from "./helpSeen";
import { startTutorial } from "./tutorial";
import { openSession } from "./tutorialRun";
import type { TutorialSession } from "./tutorialRun";
import { useHelpBadge } from "./useHelpBadge";

/** Un appareil en mémoire ; `refuse` : il n'écrit rien (navigation privée, stockage plein). */
function device(start: Record<string, string> = {}, refuse = false) {
  const items = new Map(Object.entries(start));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (refuse) throw new Error("plein");
      items.set(key, value);
    },
  };
}

const fresh = openSession({ done: new Set<TutorialId>(), skipped: new Set<TutorialId>() }, 0);
const opened = TUTORIALS.filter((tutorial) => tutorialChapter(tutorial) <= 1).length;

/** La bouée dans un rendu : son compte, puis son compte une fois l'aide ouverte. */
function bouee(session: TutorialSession = fresh, tier = 1) {
  const counts: number[] = [];
  const notes: Gesture[] = [];
  const Probe = () => {
    const { waiting, open } = useHelpBadge(tier, session, (gesture) => notes.push(gesture));
    counts.push(waiting.count);
    if (counts.length === 1) open();
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return { before: counts[0], after: counts.at(-1), notes };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("la pastille de la bouée, vue (ADR 0137, règles C-17 et F-19)", () => {
  it("elle compte les tutos ; l'aide ouverte, elle s'efface, l'appareil le retient, et c'est compté", () => {
    const shelf = device();
    vi.stubGlobal("window", { localStorage: shelf });
    const { before, after, notes } = bouee();
    expect(before).toBe(opened);
    expect(after).toBe(0);
    expect(notes).toEqual(["helpOnBadge"]);
    const kept = JSON.parse(shelf.items.get(HELP_SEEN_KEY) ?? "null") as { ids: string[] };
    expect(kept.ids).toHaveLength(opened);
    expect(bouee().before).toBe(0);
  });

  it("sans pastille, ouvrir l'aide n'est pas compté sur elle", () => {
    vi.stubGlobal("window", { localStorage: device() });
    bouee();
    expect(bouee().notes).toEqual([]);
  });

  it("le tuto en cours devient vu : passé ensuite, il ne rallume pas la pastille", () => {
    vi.stubGlobal("window", { localStorage: device() });
    const building = { ...fresh, running: startTutorial("Build", 0) };
    expect(bouee(building).after).toBe(0);
    const skipped = openSession({ done: new Set<TutorialId>(), skipped: new Set(["Build"]) }, 0);
    expect(bouee(skipped).before).toBe(0);
  });

  it("sans appareil, ou un appareil qui refuse d'écrire : elle s'efface le temps de la visite", () => {
    vi.stubGlobal("window", undefined);
    expect(bouee()).toMatchObject({ before: opened, after: 0 });
    const refusing = device({}, true);
    vi.stubGlobal("window", { localStorage: refusing });
    expect(bouee()).toMatchObject({ before: opened, after: 0 });
    expect(refusing.items.size).toBe(0);
  });

  it("une clé absente ou abîmée ne casse rien : la pastille compte tout", () => {
    vi.stubGlobal("window", { localStorage: device({ [HELP_SEEN_KEY]: "{abîmé" }) });
    expect(bouee().before).toBe(opened);
  });
});
