import { PLAYER_NAME, en, fr } from "@o27/data";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createPlayer, speciesOf } from "./index";
import { nameForm, nameProblem, nameShape, tidyName } from "./player-name";

const ZERO_WIDTH = "\u200B";
const SOFT_HYPHEN = "\u00AD";
const RIGHT_TO_LEFT = "\u202E";
const COMBINING = "\u0338";

describe("le nom choisi : ce qui est écrit", () => {
  it.each([
    ["  Mirtal  ", "Mirtal"],
    ["Mir   tal", "Mir tal"],
    ["Mir\u00A0\u2003tal", "Mir tal"],
    ["Mir\ntal", "Mir tal"],
    ["L'eau", "L\u2019eau"],
    ["L\u02BCeau", "L\u2019eau"],
    ["Bleu\u2011nuit", "Bleu-nuit"],
    ["Bleu\u2014nuit", "Bleu-nuit"],
    ["Ele\u0301a", "El\u00E9a"],
  ])("%j devient %j", (typed, tidy) => {
    expect(tidyName(typed)).toBe(tidy);
  });

  it("ranger un nom déjà rangé ne change rien, et deux écritures du même nom ont la même forme", () => {
    fc.assert(
      fc.property(fc.string({ unit: "binary", maxLength: 30 }), (typed) => {
        const tidy = tidyName(typed);
        expect(tidyName(tidy)).toBe(tidy);
        expect(nameForm(tidy)).toBe(nameForm(typed));
      }),
    );
  });
});

describe("le nom choisi : la forme de comparaison", () => {
  it.each([
    ["M1rtal", "Mirtal"],
    ["MIRTAL", "Mirtal"],
    ["Mîrtâl", "Mirtal"],
    ["Mir tal", "Mirtal"],
    ["Mir-t'al", "Mirtal"],
    ["MirtaI", "Mirtal"],
    ["Mirta1", "Mirtal"],
    ["Mırtal", "Mirtal"],
    ["N0v4", "Nova"],
    ["5t3lla", "Stella"],
    ["Cœur", "Coeur"],
    ["Ægir", "Aegir"],
    ["Straße", "Strasse"],
    ["Søren", "Soren"],
    ["Łukasz", "Lukasz"],
  ])("%s se compare comme %s", (one, other) => {
    expect(nameForm(one)).toBe(nameForm(other));
  });

  it.each([
    ["Anna", "Ana"],
    ["Mirtal", "Mirta"],
    ["Nova 2", "Nova"],
    ["Nova 2", "Nova 6"],
  ])("%s et %s restent deux noms", (one, other) => {
    expect(nameForm(one)).not.toBe(nameForm(other));
  });
});

describe("le nom choisi : ce qui est permis", () => {
  it.each([
    "Mirtal",
    "Éloïse",
    "Jean-Luc",
    "L'Ancien",
    "Nova 27",
    "Zoé",
    "Thierry D'Or",
    "Nguyễn",
    "Badminton",
    "Supporter 12",
    "Moderato",
    "Komodo",
    "Stafford",
    "Constance",
    "Origin",
    "LeSupporter",
    "BadMinton",
    "Vlad Minuit",
    "Nomad Mine",
    "Jad Minos",
    "Staf",
    "Modou",
    "Falstaff",
    "Toxica",
    "abcdefghijklmnop",
  ])("%s", (name) => {
    expect(nameProblem(name)).toBeNull();
  });

  it.each([
    ["", "short"],
    ["Al", "short"],
    ["  Al  ", "short"],
    ["abcdefghijklmnopq", "long"],
    ["1234", "letters"],
    ["A12", "letters"],
    ["- - -", "letters"],
    ["Mir_tal", "characters"],
    ["Mir@tal", "characters"],
    ["Mir.tal", "characters"],
    ["Mirtal\u{1F600}", "characters"],
    ["\u041C\u0438\u0440\u0442\u0430\u043B", "characters"],
    ["Mirt\u0430l", "characters"],
    ["\u039Dova", "characters"],
    ["\uFF2D\uFF49\uFF52\uFF54\uFF41\uFF4C", "characters"],
    ["\u{1D40C}irtal", "characters"],
    [`Mir${ZERO_WIDTH}tal`, "characters"],
    [`Mir${SOFT_HYPHEN}tal`, "characters"],
    [`${RIGHT_TO_LEFT}Mirtal`, "characters"],
    [`Mir${COMBINING}tal`, "characters"],
    [`a${"\u0301\u0302\u0303".repeat(4)}bc`, "characters"],
  ])("%j est refusé : %s", (name, problem) => {
    expect(nameProblem(name)).toBe(problem);
  });

  it.each([
    "Origins",
    "ORIGINS 27",
    "0r1g1ns",
    "Gardien",
    "Le Gardien",
    "G.a.r".replaceAll(".", "-") + "-dien",
    "xXgardienXx",
    "Guardian",
    "Admin",
    "Adm1n Nova",
    "Modérateur",
    "Moderator",
    "Support",
    "Modo",
    "Staff Nova",
    "Badminton Admin",
    "Support Eric",
    "SupportEric",
    "Bob Admin Tony",
    "BobAdminTony",
    "Modo27",
    "MoDo",
    "StaFF Nova",
    "mODO 27",
    "sTAFF",
    "StafF27",
    "xXMoDoXx",
    "LeModo",
    "ModoNova",
    "Staff27",
    "Suppport",
    "Gaardien",
    "Ad Min",
    "Le Gar-dien",
    "legar-dien",
    "Superad-min",
  ])("%s est réservé à l'équipe du jeu", (name) => {
    expect(nameProblem(name)).toBe("reserved");
  });

  it("la forme se juge sans les noms réservés ni ceux du jeu, que seul le contrôle entier regarde", () => {
    expect([nameShape("Gardien").problem, nameProblem("Gardien")]).toEqual([null, "reserved"]);
    expect([nameShape("Photomonas").problem, nameProblem("Photomonas")]).toEqual([null, "latin"]);
    expect(nameShape("")).toEqual({ length: 0, problem: "short" });
    expect(nameShape("  Mir   tal! ")).toEqual({ length: 8, problem: "characters" });
  });

  it("les bornes viennent des réglages", () => {
    const { minLength, maxLength } = PLAYER_NAME;
    expect(nameProblem("a".repeat(minLength))).toBeNull();
    expect(nameProblem("a".repeat(maxLength))).toBeNull();
    expect(nameProblem("a".repeat(minLength - 1))).toBe("short");
    expect(nameProblem("a".repeat(maxLength + 1))).toBe("long");
  });
});

describe("le nom choisi : les noms du jeu", () => {
  it.each([fr, en].map((texts) => texts["organism.name"]))(
    "aucun organisme simulé ne peut être imité : %s",
    (told) => {
      for (const n of [1, 27, 214, 500, 1042])
        expect(nameProblem(told.replace("{n}", String(n))), String(n)).toBe("latin");
    },
  );

  it.each([
    ...["Specimen", "spécimen", "SPÉCIMENS", "Spécimen 12", "Specimen12", "12 Specimen"],
    ...["Spec1men 3", "5pec1men", "Sp3cim3n", "Speclmen 7", "Specirnen 4", "Spe-ci-men 9"],
    ...["Sþécimen 214", "Spécæmen 214", "Spéœimen 214", "Spécimrn 214"],
    ...["S p e c i m e n", "Speecimenn 8", "Specymen 2", "Spesimen 5", "Spécimin 6"],
    ...["Le Spécimen", "MonSpecimen", "Mon Spécinen 214"],
    ...["Spécemen 214", "Spécinen 214", "Spécimem 214", "Spécmen 214", "Specimn 214"],
    ...["Spezimen 214", "Speciman 214", "Sepcimen 214", "Specinnen 214"],
    ...["Spécirnn 214", "Spécirnrn 214", "Spécirnnn 214", "Spéciernn 214"],
    ...["Cornspecirnn 214", "Bornspecirnn 21"],
  ])("« %s » ressemble à un organisme simulé : refusé", (name) => {
    expect(nameProblem(name)).toBe("latin");
  });

  it.each([
    ...["Spectre", "Spécial 12", "Epice", "Simen", "Piment 3", "Voralla", "Line", "Ornella"],
    ...["Specky Miner", "Specky Mine", "Spec I Mine", "Les Pekimin"],
  ])("« %s » n'y ressemble pas : accepté", (name) => {
    expect(nameProblem(name)).toBeNull();
  });

  it("aucun genre d'espèce non plus, seul ou suivi d'autre chose", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const player = { ...createPlayer(seed, 0, 0, { worldSeed: 1, slot: 0 }), zone: seed % 5 };
      const genus = speciesOf(player).name.split(" ")[0] ?? "";
      expect(nameProblem(genus), genus).toBe("latin");
      expect(nameProblem(`${genus} 2`), genus).toBe("latin");
    }
  });

  it("déguisé, un nom du jeu reste refusé", () => {
    expect(nameProblem("Ph0t0-monas")).toBe("latin");
  });
});
