import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FAQS,
  MAX_RELEASED_TIER,
  TUTORIALS,
  chapterDay,
  faqTier,
  tutorialChapter,
} from "@o27/data";
import { faqGesture, headerShowsPower, helpChapters, helpFaqs } from "./help";
import { helpLeft, helpWaiting } from "./helpSeen";
import type { HelpSeen } from "./helpSeen";
import { startTutorial } from "./tutorial";
import type { TutorialMemory } from "./tutorial";
import { openSession } from "./tutorialRun";

const none: TutorialMemory = { done: new Set(), skipped: new Set() };
const unseen: HelpSeen = { season: null, ids: new Set() };

describe("les questions du « ? »", () => {
  it("une question s'ouvre à son palier, pas avant", () => {
    expect(helpFaqs(0).map((faq) => faq.id)).toEqual(["Words", "Season"]);
    expect(helpFaqs(0).every((faq) => faqTier(faq) === 0)).toBe(true);
    expect(helpFaqs(1).map((faq) => faq.id)).not.toContain("Full");
    expect(helpFaqs(2).map((faq) => faq.id)).toContain("Full");
    expect(helpFaqs(MAX_RELEASED_TIER)).toEqual(FAQS);
  });

  it("ouvrir une question se compte à son nom", () => {
    const words = FAQS.find((faq) => faq.id === "Words");
    expect(words === undefined ? null : faqGesture(words)).toBe("faqWords");
  });
});

describe("les tutos du « ? », chapitre par chapitre", () => {
  it("tous les chapitres sont là, dans l'ordre ; ceux à venir ne disent que leur date", () => {
    const list = helpChapters(1, none);
    const all = [...new Set(TUTORIALS.map(tutorialChapter))];
    expect(list.map((entry) => entry.chapter)).toEqual(all);
    for (const entry of list) {
      if (entry.chapter <= 1) expect(entry.open).toBe(true);
      else
        expect(entry).toEqual({
          chapter: entry.chapter,
          open: false,
          day: chapterDay(entry.chapter),
        });
    }
  });

  it("un chapitre ouvert dit ses tutos, faits ou non, et combien il en reste", () => {
    const memory: TutorialMemory = {
      done: new Set(["Harvest", "Heroes"]),
      skipped: new Set(["Build"]),
    };
    const [first, second] = helpChapters(1, memory);
    expect(first).toEqual({
      chapter: 0,
      open: true,
      tutorials: [
        { id: "Heroes", done: true },
        { id: "Harvest", done: true },
      ],
      left: 0,
    });
    expect(second?.open && second.tutorials.find((entry) => entry.id === "Build")).toEqual({
      id: "Build",
      done: false,
    });
    expect(second?.open && second.left).toBe(second?.open ? second.tutorials.length : -1);
  });

  it("le nombre sur le « ? » : les tutos ouverts pas faits, passés compris, sauf celui en cours", () => {
    const opened = TUTORIALS.filter((tutorial) => tutorialChapter(tutorial) <= 1).length;
    expect(helpWaiting(1, openSession(none, 0), unseen)).toEqual({ count: opened, tone: "alert" });
    const building = { ...openSession(none, 0), running: startTutorial("Build", 0) };
    expect(helpWaiting(1, building, unseen).count).toBe(opened - 1);
    const memory: TutorialMemory = { done: new Set(["Harvest"]), skipped: new Set(["Build"]) };
    expect(helpWaiting(1, openSession(memory, 0), unseen).count).toBe(opened - 1);
    const everything: TutorialMemory = {
      done: new Set(TUTORIALS.map((tutorial) => tutorial.id)),
      skipped: new Set(),
    };
    expect(helpWaiting(MAX_RELEASED_TIER, openSession(everything, 0), unseen).count).toBe(0);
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

describe("la puissance dans l'en-tête suit la largeur de l'écran", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("à 600 px et plus, oui ; au téléphone ou sans navigateur, non", () => {
    expect(headerShowsPower()).toBe(false);
    const asked: string[] = [];
    for (const matches of [true, false]) {
      vi.stubGlobal("matchMedia", (query: string) => {
        asked.push(query);
        return { matches };
      });
      expect(headerShowsPower()).toBe(matches);
    }
    expect(asked).toEqual(["(min-width: 600px)", "(min-width: 600px)"]);
  });
});
