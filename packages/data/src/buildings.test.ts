import { describe, expect, it } from "vitest";
import {
  BALANCE,
  BalanceSchema,
  elementTier,
  LEXICON,
  ORDER_HOMES,
  ORGANELLE_IDS,
  RETIRED_ORGANELLES,
  UNLOCKS,
  en,
  fr,
} from ".";
import { enUpdates, frUpdates } from "./updates";
import type { OrderType } from ".";
import { enScience, frScience } from "./i18n/science";

/** Le palier où un ordre s'ouvre, d'après la table de déblocage. */
function tierOf(order: OrderType): number {
  return UNLOCKS.find((unlock) => unlock.orders.includes(order))?.tier ?? Number.NaN;
}

describe("les douze bâtiments (ADR 0104, 0197 et 0201)", () => {
  it("quatre bâtiments s'ajoutent aux huit organites d'origine, à leur palier d'ouverture", () => {
    expect(ORGANELLE_IDS.filter((id) => !RETIRED_ORGANELLES.includes(id))).toHaveLength(12);
    expect(BALANCE.organelles.spliceosome.tier).toBe(elementTier("rank2Troops"));
    expect(BALANCE.organelles.plasmid.tier).toBe(4);
    expect(BALANCE.organelles.reticulum.tier).toBe(elementTier("rank2Troops"));
    expect(BALANCE.organelles.symbiosome.tier).toBe(elementTier("heroes"));
  });

  it("chacun monte comme les autres : niveau d'origine 5, puis les rangs supérieurs", () => {
    for (const id of ["plasmid", "reticulum", "symbiosome"] as const) {
      expect(BALANCE.organelles[id].maxLevel).toBe(5);
      expect(BALANCE.organelles[id].buildCost.bricks).toBeGreaterThan(0);
    }
    expect(BALANCE.higherRanks.maxLevel).toBeGreaterThan(5);
  });

  it("le Noyau commande sans statistique ; le Réticulum accélère les recherches", () => {
    expect(BALANCE.organelles.nucleus.effect).toEqual({ kind: "command" });
    expect(BALANCE.organelles.reticulum.effect.kind).toBe("research");
    // Un seul bâtiment exprime les évolutions, un seul accélère la recherche.
    const kinds = ORGANELLE_IDS.map((id) => BALANCE.organelles[id].effect.kind);
    expect(kinds.filter((kind) => kind === "research")).toHaveLength(1);
    expect(kinds.filter((kind) => kind === "genome")).toHaveLength(1);
    expect(kinds.filter((kind) => kind === "heroHouse")).toHaveLength(1);
  });

  it("la note du Réticulum dit qu'il accélère les recherches (C-15)", () => {
    expect(BALANCE.organelles.reticulum.effect.kind).toBe("research");
    expect(frUpdates["update.reticulumArrives"]).toMatch(/accélère les recherches/);
    expect(enUpdates["update.reticulumArrives"]).toMatch(/speeds up research/);
    expect(frUpdates["update.reticulumArrives"]).not.toMatch(/militaire/);
    expect(enUpdates["update.reticulumArrives"]).not.toMatch(/military/);
    expect(frUpdates["update.reticulumArrives"]).toContain(
      "accède aux cellules filles plus puissantes",
    );
    expect(enUpdates["update.reticulumArrives"]).toContain(
      "gives access to more powerful daughter cells",
    );
  });

  it.each([
    [
      "nucleus",
      "Fixe le niveau maximum des autres bâtiments.",
      "Sets the highest level of the other organelles.",
    ],
    ["plasmid", "Ouvre vos gènes et vos évolutions.", "Opens your genes and your evolutions."],
    [
      "reticulum",
      "Accède aux cellules filles plus puissantes.",
      "Gives access to more powerful daughter cells.",
    ],
    [
      "symbiosome",
      "Abrite vos héros et renforce vos attaques.",
      "Houses your heroes and makes your attacks stronger.",
    ],
    ["junctions", "Renforce l’aide de vos alliés.", "Makes your allies’ help stronger."],
    [
      "spliceosome",
      "Transforme vos cellules filles en plus puissantes.",
      "Turns your daughter cells into more powerful ones.",
    ],
    ["nursery", "Fait naître vos cellules filles.", "Grows your daughter cells."],
    ["receptor", "Améliore la qualité des espionnages.", "Improves the quality of your spying."],
  ] as const)(
    "la fiche de « %s » tient en une phrase, la même dans les deux jeux de mots",
    (id, french, english) => {
      const role = `organelle.${id}.role` as const;
      expect(fr[role]).toBe(french);
      expect(en[role]).toBe(english);
      expect(role in frScience || role in enScience).toBe(false);
    },
  );

  it("ce que chaque bâtiment abrite : six ordres, et jamais avant le palier du bâtiment", () => {
    expect(ORDER_HOMES).toEqual({
      buyMutation: "plasmid",
      research: "plasmid",
      drill: "reticulum",
      // La recherche des rangs de cellules filles (lot 3).
      researchRank: "reticulum",
      transformTroop: "spliceosome",
      openHeroChest: "symbiosome",
    });
    for (const [order, organelle] of Object.entries(ORDER_HOMES)) {
      const type = order as OrderType;
      // Le bâtiment se construit au plus tard au palier qui ouvre l'ordre : l'ordre reste jouable.
      expect(BALANCE.organelles[organelle].tier, order).toBeLessThanOrEqual(tierOf(type));
    }
    // La première ligne des gènes mène le tutoriel au palier 3 : l'ordre ne demande rien ; le
    // moteur demande le Plasmide aux lignes suivantes (ADR 0112).
    expect(ORDER_HOMES.chooseGenes).toBeUndefined();
  });

  it("l'aide des alliés reste sous le temps entier d'un chantier, « Entraide vive » au maximum", () => {
    const { help, tech, techs } = BALANCE.alliance;
    expect(help.buildPercent + techs.helping.perLevel * tech.maxLevel).toBe(30);
    const accepted = (perLevel: number): boolean =>
      BalanceSchema.safeParse({
        ...BALANCE,
        alliance: {
          ...BALANCE.alliance,
          techs: { ...techs, helping: { ...techs.helping, perLevel } },
        },
      }).success;
    expect(accepted(2)).toBe(true);
    expect(accepted(15)).toBe(true);
    expect(accepted(16)).toBe(false);
  });

  it("le premier rang du Noyau a son prix et sa durée, puis l'ordinaire revient à un rang donné (ADR 0140)", () => {
    const first = BALANCE.nucleusRule.firstRank;
    expect(first).toEqual({ sugar: 120, bricks: 40, seconds: 90 });
    expect(BALANCE.nucleusRule.regularFromRank).toBe(5);
    const accepted = (rule: object): boolean =>
      BalanceSchema.safeParse({ ...BALANCE, nucleusRule: { ...BALANCE.nucleusRule, ...rule } })
        .success;
    // Un prix ou une durée nuls, fractionnaires ou absents, ou un retour à l'ordinaire dès le
    // rang 2 : refusés.
    expect(accepted({ firstRank: { ...first, sugar: 0 } })).toBe(false);
    expect(accepted({ firstRank: { ...first, bricks: 0.5 } })).toBe(false);
    expect(accepted({ firstRank: { ...first, seconds: 0 } })).toBe(false);
    expect(accepted({ firstRank: { sugar: 120, bricks: 40 } })).toBe(false);
    expect(accepted({ regularFromRank: 2 })).toBe(false);
    expect(accepted({ regularFromRank: 11 })).toBe(false);
    expect(accepted({})).toBe(true);
  });

  it("chaque bâtiment a son nom et son rôle ; ceux dont le nom savant change, leur mot du lexique", () => {
    for (const id of ["plasmid", "reticulum", "symbiosome"] as const) {
      expect(fr[`organelle.${id}.name`].length).toBeGreaterThan(0);
      expect(en[`organelle.${id}.role`].length).toBeGreaterThan(0);
    }
    expect(LEXICON.some(([name]) => name === "organelle.reticulum.name")).toBe(true);
    for (const id of ["plasmid", "symbiosome", "junctions", "spliceosome"] as const) {
      expect(LEXICON.some(([name]) => name === `organelle.${id}.name`)).toBe(false);
    }
    expect(fr["organelle.reticulum.name"]).toBe("Réticulum");
    expect(fr["organelle.plasmid.name"]).toBe("Plasmide");
    expect(fr["organelle.symbiosome.name"]).toBe("Symbiosome");
    expect(fr["refusal.missing"]).toContain("{list}");
    expect(en["refusal.missingItem"]).toContain("{o}");
  });

  it("chaque explication du lexique est montrée par le lexique : aucun texte mort (règle C-04)", () => {
    const sheet = new Set(["lexicon.title", "lexicon.intro", "lexicon.science", "lexicon.simple"]);
    const shown = new Set<string>(LEXICON.map(([, meaning]) => meaning));
    for (const texts of [fr, en]) {
      const unshown = Object.keys(texts).filter(
        (key) => key.startsWith("lexicon.") && !sheet.has(key) && !shown.has(key),
      );
      expect(unshown).toEqual([]);
    }
  });
});
