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
import type { TutorialMemory } from "./tutorial";

const none: TutorialMemory = { done: new Set(), skipped: new Set() };

describe("les questions du « ? »", () => {
  it("une question s'ouvre à son palier, pas avant", () => {
    expect(helpFaqs(0).map((faq) => faq.id)).toEqual([
      "Words",
      "Season",
      "Offline",
      "Off",
      "Boosts",
    ]);
    expect(helpFaqs(0).every((faq) => faqTier(faq) === 0)).toBe(true);
    expect(helpFaqs(0).map((faq) => faq.id)).not.toContain("Full");
    expect(helpFaqs(1).map((faq) => faq.id)).toContain("Full");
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
      done: new Set(["Harvest", "Build"]),
      skipped: new Set(["Bricks"]),
    };
    const [first, second] = helpChapters(1, memory);
    expect(first).toEqual({
      chapter: 0,
      open: true,
      tutorials: [
        { id: "Harvest", done: true },
        { id: "Build", done: true },
        { id: "Bricks", done: false },
      ],
      left: 1,
    });
    expect(second?.open && second.tutorials.find((entry) => entry.id === "Nucleus")).toEqual({
      id: "Nucleus",
      done: false,
    });
    expect(second?.open && second.left).toBe(second?.open ? second.tutorials.length : -1);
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
