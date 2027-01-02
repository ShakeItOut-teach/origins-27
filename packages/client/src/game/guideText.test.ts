import { createPlayer } from "@o27/core";
import { HERO_IDS, ORGANELLE_IDS, RESOURCE_IDS, TROOP_IDS } from "@o27/data";
import type { TextKey } from "@o27/data";
import { enGuidePage, enGuideTerms, frGuidePage, frGuideTerms } from "@o27/data/guide";
import type { GuideTextKey } from "@o27/data/guide";
import { afterEach, describe, expect, it } from "vitest";
import { guidePicture } from "../ui/GuideLine";
import type { GuideHole } from "./guideAim";
import { GUIDE_STEPS } from "./guideSteps";
import { guideParts, guideText } from "./guideText";
import { PICTURE_PX, guideLines } from "./guideWidth.fixture";
import { centrosomeText } from "./centrosomeText";
import { heroName } from "./heroView";
import { declared } from "./sheetRules";
import { readSheet } from "./tokenSheet.fixture";
import { setScience, translate } from "./text";
import type { Lang } from "./text";

const KEYS = (Object.keys(frGuidePage) as GuideTextKey[]).filter(
  (key) => !key.startsWith("guide.word."),
);
const LANGS = ["fr", "en"] as const;
const WORDS = [true, false];
const WINDOW: readonly GuideTextKey[] = ["guide.end", "guide.place", "guide.placeFirst"];
const SOUND_BUTTON = 8 + 44 + 4;
const ROOM_AT_360 = 360 - 12 - 32 - 8 - SOUND_BUTTON;
const ROOM_AT_320 = 320 - 12 - SOUND_BUTTON;
const TAB = /tab-(\w+)/g;
const RUBRIC = /rubric-(\w+)/g;
const NIGHT: GuideTextKey = "guide.night";

const longest = (lang: Lang) =>
  [...HERO_IDS].sort((one, two) => heroName(lang, two).length - heroName(lang, one).length)[0] ??
  "heros-ammonite";

const fillFor = (lang: Lang, key: GuideTextKey): Readonly<Record<string, GuideHole>> => ({
  n: 2_500,
  total: 500,
  name: "Spécimen 214",
  d: 27,
  t: { ms: key === NIGHT ? 30_600_000 : 24_000 },
  prey: "soft",
  hero: { hero: longest(lang) },
});

const bare = (lang: Lang, key: GuideTextKey): string =>
  guideParts(guideText(lang, key, fillFor(lang, key)))
    .map((part) => part.text)
    .join("");

afterEach(() => {
  setScience(true);
});

function each(check: (lang: Lang, key: GuideTextKey, real: boolean) => void): void {
  for (const real of WORDS) {
    setScience(real);
    for (const lang of LANGS) for (const key of KEYS) check(lang, key, real);
  }
}

describe("les phrases du guide (ADR 0279, 0283)", () => {
  it("les deux langues disent les mêmes choses, avec les mêmes trous et les mêmes images", () => {
    expect(Object.keys(enGuidePage).sort()).toEqual(Object.keys(frGuidePage).sort());
    const marks = (text: string) =>
      [...text.matchAll(/\{[^}]+\}|\|[^\]]+\]/g)].map(([mark]) => mark).sort();
    for (const key of Object.keys(frGuidePage) as GuideTextKey[])
      expect([key, marks(enGuidePage[key])]).toEqual([key, marks(frGuidePage[key])]);
  });

  it("devant les cellules filles, chaque phrase dit le geste et le mot écrit sur l'onglet (ADR 0288)", () => {
    const tabs = {
      "guide.defense": "centro.role.shell",
      "guide.carry": "centro.role.file",
      "guide.attack": "stat.attack",
    } as const;
    for (const key of ["guide.defense", "guide.carry", "guide.attack"] as const) {
      expect(bare("fr", key)).toContain(`Touchez «\u00A0${centrosomeText("fr", tabs[key])}\u00A0»`);
      expect(bare("en", key)).toContain(`Tap “${centrosomeText("en", tabs[key])}”`);
    }
  });

  it("qui demande un onglet ou une rubrique dit le mot exact écrit dessus (ADR 0289)", () => {
    const tier5 = { ...createPlayer(7, 0, 1_000, { worldSeed: 27, slot: 4 }), tier: 5 };
    const look = { state: tier5, seen: new Set<string>(), scene: false, late: false };
    const asked: string[] = [];
    let place = "cell";
    for (const step of GUIDE_STEPS) {
      const aims = step.aims(look);
      const named = (kind: string) =>
        aims.flatMap(({ at }) => [...(at ?? "").matchAll(kind === "tab" ? TAB : RUBRIC)]);
      const [tab] = named("tab").map(([, id]) => id ?? "");
      if (tab === undefined) continue;
      const words = [
        ...(tab === place && tab === "cell" ? [] : [`tab.${tab}`]),
        ...named("rubric").map(([, id]) => `rub.${id ?? ""}`),
      ] as TextKey[];
      place = tab;
      if (words.length > 0) asked.push(step.id);
      for (const word of words)
        for (const lang of LANGS)
          for (const { say } of aims)
            expect([step.id, guideText(lang, say, fillFor(lang, say))]).toEqual([
              step.id,
              expect.stringContaining(`[${translate(lang, word)}|`),
            ]);
    }
    const moves = ["send", "marches", "harvest-report", "symbiosome-start", "hunt", "hunt-report"];
    expect(asked).toEqual([...moves, "raid", "quest"]);
  });

  it("sans point d'exclamation, sans félicitations, et aucun trou laissé vide", () => {
    each((lang, key) => {
      expect(bare(lang, key)).not.toMatch(/[!{}*[\]|]|élicitation|ongratulation/);
    });
  });

  it("deux lignes au plus à 360 px de large, même avec le plus long nom de héros", () => {
    each((lang, key, real) => {
      if (WINDOW.includes(key)) return;
      const lines = guideLines(guideText(lang, key, fillFor(lang, key)), ROOM_AT_360);
      expect([lang, real, key, lines <= 2]).toEqual([lang, real, key, true]);
    });
  });

  it("deux lignes au plus, avec 2 % de marge pour la police de l'appareil", () => {
    each((lang, key, real) => {
      if (WINDOW.includes(key)) return;
      const lines = guideLines(guideText(lang, key, fillFor(lang, key)), ROOM_AT_360 * 0.98);
      expect([lang, real, key, lines <= 2]).toEqual([lang, real, key, true]);
    });
  });

  it("l'image tient entre ses parenthèses, à la largeur que compte la mesure", () => {
    const css = readSheet("../ui/Guide.css");
    expect(declared(css, ".guide-sign > *", "width")).toBe(`${String(PICTURE_PX)}px`);
    expect(declared(css, ".guide-sign > *", "margin")).toBe("-6px 0");
  });

  it("deux lignes au plus à 320 px aussi : la petite cellule de la bande y laisse sa place", () => {
    expect(ROOM_AT_320).toBe(ROOM_AT_360);
    const css = readSheet("../ui/Guide.css");
    expect(css).toMatch(/max-width: 359px\) \{\s*\.guide-figure \{\s*display: none;/);
  });

  it("la mesure des lignes refuse bien une phrase trop longue", () => {
    const old =
      "Ammonite est déjà à vous. Grâce à ces essences, vous le renforcerez avec des étoiles neuves.";
    expect(guideLines(old, ROOM_AT_360)).toBeGreaterThan(2);
  });
});

describe("un nom, son image (ADR 0283)", () => {
  it("tout ce qui est en gras a son image, sauf un héros, et chaque image existe", () => {
    each((lang, key) => {
      for (const { text, strong, sign } of guideParts(guideText(lang, key, fillFor(lang, key)))) {
        if (!strong) continue;
        const isHero = text === heroName(lang, longest(lang));
        expect([key, text, sign !== null || isHero]).toEqual([key, text, true]);
        if (sign !== null) expect([key, sign, guidePicture(sign)]).not.toContain(null);
      }
    });
  });

  it("aucun nom de bâtiment, de ressource, de troupe ou d'onglet ne reste sans image", () => {
    const other = {
      fr: ["accélérateur", "coffre", "essence", "proie"],
      en: ["speed-up", "chest", "essence", "prey"],
    };
    const spared: readonly GuideTextKey[] = ["guide.tip.weak"];
    each((lang, key) => {
      if (spared.includes(key)) return;
      const names = [
        ...ORGANELLE_IDS.map((id) => translate(lang, `organelle.${id}.name`)),
        ...RESOURCE_IDS.map((id) => translate(lang, `resource.${id}`)),
        ...TROOP_IDS.map((id) => translate(lang, `troop.${id}.name`)),
        ...other[lang],
      ].map((name) => name.toLowerCase());
      const plain = guideParts(guideText(lang, key, fillFor(lang, key)))
        .filter((part) => !part.strong)
        .map((part) => part.text.toLowerCase())
        .join(" ");
      expect([key, names.filter((name) => plain.includes(name))]).toEqual([key, []]);
    });
  });

  it("l'article suit le nom, en mots simples comme en vrais termes", () => {
    const said = (key: GuideTextKey, real: boolean): string => {
      setScience(real);
      return bare("fr", key);
    };
    const mito = (real: boolean) => said("guide.mito", real);
    expect(mito(true)).toBe("Produisez l’ATP en construisant la Mitochondrie.");
    expect(mito(false)).toBe("Produisez le sucre en construisant la Centrale.");
    expect(said("guide.ribo", true)).toContain("des lipides en bâtissant le Réticulum lisse");
    expect(said("guide.ribo", false)).toContain("des briques en bâtissant la Fabrique");
    expect(said("guide.nursery", true)).toContain("le Centrosome");
    expect(said("guide.nursery", false)).toContain("la Pouponnière");
  });

  it("chaque cellule fille porte son nom du jeu (G-34)", () => {
    const named = {
      "guide.attack": "hunter",
      "guide.defense": "armored",
      "guide.carry": "swift",
      "guide.train": "hunter",
    } as const;
    for (const real of WORDS) {
      setScience(real);
      for (const lang of LANGS) {
        for (const key of [
          "guide.attack",
          "guide.defense",
          "guide.carry",
          "guide.train",
        ] as const) {
          const name = translate(lang, `troop.${named[key]}.name`);
          const plural = key === "guide.train" ? "s" : "";
          expect([lang, real, bare(lang, key)]).toEqual([
            lang,
            real,
            expect.stringContaining(` ${name}${plural}`),
          ]);
        }
        expect(bare(lang, "guide.carry")).not.toMatch(/butin|loot|rapporte|bring/);
        expect(bare(lang, "guide.carry")).toContain({ fr: "ce qui fuit", en: "what flees" }[lang]);
      }
    }
  });

  it("la nuit ne protège qu'une fois son heure choisie", () => {
    each((lang, key) => {
      if (key !== NIGHT) return;
      const said = { fr: /protège .+, une fois l’heure choisie\.$/, en: /once you choose/ };
      expect(bare(lang, key)).toMatch(said[lang]);
    });
  });

  it("les vrais termes ne remplacent que des mots du guide", () => {
    for (const terms of [frGuideTerms, enGuideTerms])
      for (const key of Object.keys(terms)) expect(key).toMatch(/^guide\.word\./);
  });
});
