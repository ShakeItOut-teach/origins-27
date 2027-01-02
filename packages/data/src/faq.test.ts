import { describe, expect, it } from "vitest";
import {
  BALANCE,
  FAQS,
  FAQ_IDS,
  GESTURES,
  HELP_GESTURES,
  MAX_RELEASED_TIER,
  ORGANELLE_IDS,
  RESOURCE_IDS,
  TUTORIAL_VALUES,
  UNLOCKS,
  chapterDay,
  en,
  faqTier,
  fr,
} from "./index";

import { enUpdates, frUpdates } from "./updates";

const french: Readonly<Record<string, string>> = fr;
const english: Readonly<Record<string, string>> = en;
const texts = [french, english];
const words = (text: string): number => text.split(/\s+/).filter(Boolean).length;
const both = (lang: Readonly<Record<string, string>>, id: string): string =>
  `${lang[`faq.${id}.q`] ?? ""} ${lang[`faq.${id}.a`] ?? ""}`;

describe("les questions fréquentes", () => {
  it("chaque question est dans la liste, une fois, dans son ordre", () => {
    expect(FAQS.map((faq) => faq.id)).toEqual([...FAQ_IDS]);
  });

  it("chaque question s'ouvre avec ce dont elle parle, lu dans la table de déblocage (B-23)", () => {
    for (const faq of FAQS) {
      const unlock = UNLOCKS.find((entry) => faq.ui !== null && entry.ui.includes(faq.ui));
      expect(faqTier(faq), faq.id).toBe(faq.ui === null ? 0 : unlock?.tier);
    }
  });

  it("une réponse qui conseille d’améliorer ne s’ouvre pas avant l’amélioration (F-03)", () => {
    const upgrade = UNLOCKS.find((entry) => entry.orders.includes("upgrade"))?.tier ?? -1;
    for (const faq of FAQS.filter((entry) => entry.id === "Full" || entry.id === "Faster")) {
      expect(faqTier(faq), faq.id).toBeGreaterThanOrEqual(upgrade);
    }
  });

  it("les questions s'ouvrent à des paliers livrés, dans l'ordre des paliers", () => {
    const tiers = FAQS.map(faqTier);
    expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
    for (const tier of tiers) expect(tier).toBeLessThanOrEqual(MAX_RELEASED_TIER);
    expect(tiers[0]).toBe(0);
  });

  it("chaque question a sa réponse, courte, en français et en anglais", () => {
    for (const id of FAQ_IDS) {
      for (const lang of texts) {
        const question = lang[`faq.${id}.q`] ?? "";
        const answer = lang[`faq.${id}.a`] ?? "";
        expect(words(question), `${id} : question`).toBeGreaterThan(0);
        expect(words(question), `${id} : question en une ligne`).toBeLessThanOrEqual(10);
        expect(words(answer), `${id} : réponse`).toBeGreaterThan(0);
        expect(words(answer), `${id} : réponse courte`).toBeLessThanOrEqual(25);
      }
    }
  });

  it("la récompense de ligue dit que le dernier minuit ne donne rien", () => {
    for (const key of ["faq.Rank.a", "tuto.Rank.know"]) {
      expect(french[key], key).toContain("sauf le dernier");
      expect(english[key], key).toContain("but the last");
    }
  });

  it("tous les concours paient : ni l'aide ni le tuto ne mettent le dernier à part (ADR 0271)", () => {
    for (const key of ["faq.Contest.a", "tuto.Contest.know"]) {
      expect(french[key], key).not.toMatch(/dernier|semaine/i);
      expect(english[key], key).not.toMatch(/last|week/i);
    }
    expect(french["tuto.Contest.know"]).toContain("{contestDays}");
    expect(TUTORIAL_VALUES.contestDays).toBe(3);
  });

  it("la page, l'aide et le tuto du concours disent qu'il faut au moins un point (ADR 0271)", () => {
    for (const key of ["contest.places", "faq.Contest.a", "tuto.Contest.know"]) {
      expect(french[key], key).toContain("Avec au moins un point");
      expect(english[key], key).toContain("With at least one point");
    }
  });

  it("l'aide du concours dit combien de places gagnent", () => {
    expect(TUTORIAL_VALUES.contestTop).toBe(BALANCE.contest.top);
    for (const lang of texts) expect(lang["faq.Contest.a"]).toContain("{contestTop}");
  });

  it("la réponse sur les attaques dit où choisir l'heure de sa nuit", () => {
    for (const lang of texts) expect(lang["faq.Attacked.a"]).toContain(lang["organelle.wall.name"]);
  });

  it("la réponse sur la vengeance compte le repos de la place, puis la rancune", () => {
    const { raid, grudgeHours } = BALANCE.rivals;
    expect(TUTORIAL_VALUES.revengeHours).toBe(raid.restHours + grudgeHours);
    for (const lang of texts) expect(lang["faq.Revenge.a"]).toContain("{h:revengeHours}");
  });

  it("les trous des réponses existent : organites, ressources, chiffres de l'équilibrage", () => {
    for (const id of FAQ_IDS) {
      for (const lang of texts) {
        for (const [, kind, name] of both(lang, id).matchAll(/\{(?:(o|r|h):)?(\w+)\}/g)) {
          if (kind === "o") expect(ORGANELLE_IDS, `${id} : ${String(name)}`).toContain(name);
          else if (kind === "r") expect(RESOURCE_IDS, `${id} : ${String(name)}`).toContain(name);
          else expect(TUTORIAL_VALUES[name ?? ""], `${id} : ${String(name)}`).toBeTypeOf("number");
        }
      }
    }
  });

  it("le français et l'anglais ont les mêmes trous (règle B-24)", () => {
    const holes = (text: string | undefined): string[] =>
      [...(text ?? "").matchAll(/\{[^}]*\}/g)].map(([hole]) => hole).sort();
    for (const id of FAQ_IDS) {
      for (const part of ["q", "a"]) {
        const key = `faq.${id}.${part}`;
        expect(holes(english[key]), key).toEqual(holes(french[key]));
      }
    }
  });

  it("aucun chiffre écrit en dur : il passe par un trou (règle B-24)", () => {
    for (const id of FAQ_IDS) {
      for (const lang of texts) {
        const bare = both(lang, id)
          .replace(/\{[^}]*\}/g, "")
          .replace(/1 toutes|1 every/g, "");
        expect(bare, id).not.toMatch(/\d/);
        expect(bare, id).not.toMatch(
          /\b(zéro|zero|un seul|deux|trois|quatre|cinq|dix|double|triple|moitié|two|three|four|five|ten|twice|half|un jour|a day)\b/i,
        );
      }
    }
  });

  it("la réponse sur l'énergie dit la saison et d'où part le délai", () => {
    expect(french["faq.Energy.a"]).toMatch(/par saison.*vos \{energyFirstHours\} premières heures/);
    expect(english["faq.Energy.a"]).toMatch(/each season.*your first \{energyFirstHours\} hours/);
    expect(Number.isInteger(TUTORIAL_VALUES.energyFirstHours)).toBe(true);
  });

  it("la réponse sur « Finir » dit le jour où le reste sert", () => {
    expect(TUTORIAL_VALUES.boostDay).toBe(chapterDay(BALANCE.boost.tier));
    for (const lang of texts) expect(lang["faq.Boosts.a"]).toContain("{boostDay}");
    expect(french["faq.Boosts.a"]).not.toContain("plus tard");
    expect(english["faq.Boosts.a"]).not.toContain("later");
  });

  it("l'heure offerte est dite donnée au départ, jamais par un coffre (ADR 0279)", () => {
    const told = [
      [fr["legend.boostStart"], en["legend.boostStart"]],
      [fr["faq.Boosts.a"], en["faq.Boosts.a"]],
      [frUpdates["update.offeredHour"], enUpdates["update.offeredHour"]],
    ];
    for (const [inFrench, inEnglish] of told) {
      expect(inFrench).toContain("offertes au départ");
      expect(inFrench).not.toContain("premier coffre");
      expect(inEnglish).toContain("given at the start");
      expect(inEnglish).not.toContain("first chest");
    }
  });

  it("la récolte automatique : la première heure, l'absence, et comment la relancer", () => {
    expect(french["faq.Auto.a"]).toMatch(
      /première heure.*\{h:autoAwayHours\} sans vous\. Rappelée/,
    );
    expect(english["faq.Auto.a"]).toMatch(/first hour.*\{h:autoAwayHours\} without you\. Recalled/);
  });

  it("la page « Aide » a ses textes, en français et en anglais", () => {
    for (const key of Object.keys(french).filter((entry) => entry.startsWith("help."))) {
      expect(english[key], key).toBeTruthy();
    }
    expect(french["help.title"]).toBeTruthy();
  });

  it("chaque geste de la page « Aide » est compté, et son nom tient dans la base", () => {
    for (const gesture of HELP_GESTURES) {
      expect(GESTURES, gesture).toContain(gesture);
      expect(gesture).toMatch(/^[a-zA-Z]{1,24}$/);
    }
    expect(new Set(GESTURES).size).toBe(GESTURES.length);
  });
});
