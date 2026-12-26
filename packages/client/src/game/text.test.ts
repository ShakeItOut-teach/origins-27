import { LEXICON, en, enScience, fr, frScience } from "@o27/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MICRO } from "@o27/core";
import {
  countOf,
  fillText,
  formatCount,
  formatDuration,
  levelOutOf,
  localeOf,
  formatTimer,
  formatOrdinal,
  formatShort,
  formatSigned,
  formatTenths,
  isScience,
  saveScience,
  savedScience,
  setScience,
  translate,
} from "./text";

describe("un texte à trous nommés", () => {
  it("remplit les trous nommés, même répétés", () => {
    expect(fillText("{n}/{m} · {n}", { n: 2, m: 10 })).toBe("2/10 · 2");
  });
});

describe("un dixième de pour cent", () => {
  it("le dixième garde son formateur d'un appel à l'autre", () => {
    const local = vi.spyOn(Number.prototype, "toLocaleString");
    const made = vi.spyOn(Intl, "NumberFormat");
    const texts = [formatTenths(1080, "fr"), formatTenths(1000, "en"), formatTenths(-1225, "fr")];
    expect(local).not.toHaveBeenCalled();
    expect(made).not.toHaveBeenCalled();
    local.mockRestore();
    made.mockRestore();
    expect(texts).toEqual(["10,8", "10.0", "12,2"]);
  });
});

describe("un compte sur un total", () => {
  it("un compte sur un total écrit ses milliers à la façon de la langue", () => {
    for (const lang of ["fr", "en"] as const)
      expect(countOf(lang, 1200, 1600)).toBe(
        `${formatCount(1200, lang)}\u00a0/\u00a0${formatCount(1600, lang)}`,
      );
    expect(countOf("en", 1200, 1600)).toBe("1,200\u00a0/\u00a01,600");
    expect(countOf("fr", 3, 20)).toBe("3\u00a0/\u00a020");
  });
});

describe("la locale et le niveau, pris aux textes", () => {
  it("une langue du jeu donne sa locale", () => {
    expect(localeOf("fr")).toBe("fr-FR");
    expect(localeOf("en")).toBe("en-GB");
  });

  it("un niveau sur le plus haut, en pilule", () => {
    expect(levelOutOf("fr", 3, 20)).toBe(fillText(translate("fr", "tree.level"), { n: 3, m: 20 }));
    expect(levelOutOf("en", 3, 20)).toContain("3");
  });
});

describe("vrais termes ou mots simples", () => {
  afterEach(() => {
    setScience(true);
  });

  it("par défaut, le jeu emploie les vrais termes de la biologie", () => {
    expect(isScience()).toBe(true);
    expect(translate("fr", "resource.sugar")).toBe("ATP");
    expect(translate("fr", "organelle.mitochondrion.name")).toBe("Mitochondrie");
    expect(translate("en", "resource.bricks")).toBe("Lipids");
  });

  it("le joueur peut revenir aux mots simples, et y rester", () => {
    setScience(false);
    expect(translate("fr", "resource.sugar")).toBe("Sucre");
    expect(translate("en", "organelle.mitochondrion.name")).toBe("Power plant");
    // Un texte sans vrai terme est le même dans les deux réglages.
    expect(translate("fr", "action.close")).toBe(translate("fr", "action.close", true));

    const kept = new Map<string, string>();
    const storage = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => {
        kept.set(key, value);
      },
    };
    expect(savedScience(storage)).toBeNull();
    saveScience(storage, false);
    expect(savedScience(storage)).toBe(false);
    saveScience(storage, true);
    expect(savedScience(storage)).toBe(true);
  });

  it("chaque vrai terme existe dans les deux langues et diffère du mot simple", () => {
    expect(Object.keys(enScience).sort()).toEqual(Object.keys(frScience).sort());
    for (const [word, meaning] of LEXICON) {
      expect(frScience[word]).not.toBe(fr[word]);
      expect(enScience[word]).not.toBe(en[word]);
      expect(fr[meaning].length).toBeGreaterThan(10);
      expect(en[meaning].length).toBeGreaterThan(10);
      // Le lexique montre les deux mots côte à côte, quel que soit le réglage.
      expect(translate("fr", word, true)).toBe(frScience[word]);
      expect(translate("fr", word, false)).toBe(fr[word]);
    }
  });
});

describe("une durée de minuteur", () => {
  const MIN = 60_000;
  it("sous une heure, en minutes et secondes", () => {
    expect(formatDuration(45_000, "fr")).toBe("45 s");
    expect(formatDuration(90_000, "fr")).toBe("1 min 30");
    expect(formatDuration(59 * MIN, "fr")).toBe("59 min");
  });

  it("au-delà d'une heure, en heures et minutes, jamais « 1211 min 49 »", () => {
    expect(formatDuration(1211 * MIN + 49_000, "fr")).toBe("20 h 12");
    expect(formatDuration(60 * MIN, "fr")).toBe("1 h");
    expect(formatDuration(61 * MIN, "fr")).toBe("1 h 01");
    expect(formatDuration(60 * MIN - 500, "fr")).toBe("1 h");
    expect(formatDuration(50 * 60 * MIN, "fr")).toBe("50 h");
  });

  it("l'unité des heures vient des textes de chaque langue", () => {
    for (const lang of ["fr", "en"] as const) {
      expect(formatDuration(1211 * MIN + 49_000, lang)).toBe(
        `20 ${translate(lang, "unit.hours")} 12`,
      );
    }
  });
});

describe("un minuteur posé sur la lame, qui tient sous son organite (règle F-10 d'interface.md)", () => {
  const MIN = 60_000;
  it("une seule unité, arrondie au-dessus, six signes au plus : « 45 s », « 12 min », « 5 h », « 3 j »", () => {
    expect(formatTimer(45_000, "fr")).toBe("45 s");
    expect(formatTimer(11 * MIN + 57_000, "fr")).toBe("12 min");
    expect(formatTimer(59 * MIN + 30_000, "fr")).toBe("1 h");
    expect(formatTimer(4 * 60 * MIN + MIN, "fr")).toBe("5 h");
    expect(formatTimer(47 * 60 * MIN, "fr")).toBe("47 h");
    expect(formatTimer(49 * 60 * MIN, "en")).toBe(`3 ${translate("en", "unit.days")}`);
    expect(formatTimer(-5, "fr")).toBe("0 s");
    // Chaque unité vient des textes de la langue (F-07).
    expect(formatTimer(45_000, "en")).toBe(`45 ${translate("en", "unit.seconds")}`);
    expect(formatTimer(11 * MIN, "en")).toBe(`11 ${translate("en", "unit.minutes")}`);
    for (const ms of [1_000, 59_000, 59 * MIN, 47 * 60 * MIN, 99 * 24 * 60 * MIN]) {
      expect(formatTimer(ms, "fr").length).toBeLessThanOrEqual(6);
    }
  });
});

describe("un rang d'arrivée, à la façon de la langue", () => {
  const places = [1, 2, 3, 11, 12, 13, 21, 22, 31, 101];

  it("en français : « 1ʳᵉ » (la place, la lignée), puis « 2ᵉ », « 31ᵉ », en lettres supérieures", () => {
    expect(places.map((place) => formatOrdinal(place, "fr"))).toEqual([
      "1\u02B3\u1D49",
      "2\u1D49",
      "3\u1D49",
      "11\u1D49",
      "12\u1D49",
      "13\u1D49",
      "21\u1D49",
      "22\u1D49",
      "31\u1D49",
      "101\u1D49",
    ]);
  });

  it("en anglais : 1st, 2nd, 3rd, puis 11th, 12th, 13th, et de nouveau 21st, 22nd", () => {
    expect(places.map((place) => formatOrdinal(place, "en"))).toEqual([
      "1st",
      "2nd",
      "3rd",
      "11th",
      "12th",
      "13th",
      "21st",
      "22nd",
      "31st",
      "101st",
    ]);
  });
});

describe("une quantité signée", () => {
  it("un gain porte « + », une perte « − », moins d'une unité ne porte rien", () => {
    expect(formatSigned(12 * MICRO, "fr")).toBe("+12");
    expect(formatSigned(-3 * MICRO, "en")).toBe("−3");
    expect(formatSigned(MICRO - 1, "fr")).toBe("0");
    expect(formatSigned(-(MICRO - 1), "fr")).toBe("0");
    expect(formatSigned(0, "fr")).toBe("0");
  });
});

describe("une quantité en bref, pour le plafond d'un compteur", () => {
  const M = 1_000_000;
  it("reste entière jusqu'à 9 999, puis passe aux milliers et aux millions", () => {
    expect(formatShort(9_999 * M, "fr")).toBe((9999).toLocaleString("fr-FR"));
    expect(formatShort(30_000 * M, "fr")).toBe("30k");
    expect(formatShort(12_560 * M, "fr")).toBe("12,5k");
    expect(formatShort(12_560 * M, "en")).toBe("12.5k");
    expect(formatShort(106_058 * M, "fr")).toBe("106k");
    expect(formatShort(1_290_000 * M, "fr")).toBe("1,2M");
  });
});
