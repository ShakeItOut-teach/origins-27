import { describe, expect, it } from "vitest";
import {
  BALANCE,
  BalanceSchema,
  elementTier,
  LEXICON,
  ORDER_HOMES,
  ORGANELLE_IDS,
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

describe("les quatorze bâtiments (ADR 0104)", () => {
  it("quatre bâtiments s'ajoutent aux dix organites, à leur palier d'ouverture", () => {
    expect(ORGANELLE_IDS).toHaveLength(14);
    expect(BALANCE.organelles.plasmid.tier).toBe(4);
    expect(BALANCE.organelles.reticulum.tier).toBe(8);
    expect(BALANCE.organelles.symbiosome.tier).toBe(elementTier("heroes"));
    expect(BALANCE.organelles.junctions.tier).toBe(9);
  });

  it("chacun monte comme les autres : niveau d'origine 5, puis les rangs supérieurs", () => {
    for (const id of ["plasmid", "reticulum", "symbiosome", "junctions"] as const) {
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
    expect(kinds.filter((kind) => kind === "embassy")).toHaveLength(1);
  });

  it("les textes du Réticulum disent ce que fait son effet : il accélère les évolutions (C-15)", () => {
    // L'effet « research » raccourcit les évolutions et la recherche des rangs (lot 3) ; la
    // recherche militaire est immédiate, il l'ouvre seulement.
    expect(BALANCE.organelles.reticulum.effect.kind).toBe("research");
    for (const text of [fr["organelle.reticulum.role"], frUpdates["update.reticulumArrives"]]) {
      expect(text).toMatch(/accélère les évolutions/);
    }
    for (const text of [en["organelle.reticulum.role"], enUpdates["update.reticulumArrives"]]) {
      expect(text).toMatch(/evolutions faster|speeds up evolutions/);
    }
  });

  it("la fiche du Noyau dit ce qu'il fait vraiment : sa rotation et un peu à tout (lot 3, C-15)", () => {
    // Chaque niveau au-delà du premier ajoute à toutes les statistiques (nucleusPercent) ; pour
    // monter au niveau n, la ligne n de la rotation demande ses organites au niveau n − 1.
    expect(BALANCE.organelles.nucleus.effect.kind).toBe("command");
    expect(BALANCE.nucleusRule.statPercentPerLevel).toBeGreaterThan(0);
    expect(BALANCE.nucleusRotation.ranks.length).toBeGreaterThan(1);
    expect(new Set(BALANCE.nucleusRotation.ranks.map((row) => row.join())).size).toBeGreaterThan(1);
    expect(fr["organelle.nucleus.role"]).toMatch(/d’autres organites à son niveau, qui changent/);
    expect(fr["organelle.nucleus.role"]).toMatch(/ajoute un peu à tout/);
    expect(en["organelle.nucleus.role"]).toMatch(/other organelles at its level, which change/);
    expect(en["organelle.nucleus.role"]).toMatch(/adds a little to everything/);
  });

  it("sa fiche dit qu'il abrite aussi la recherche des niveaux des cellules filles (lot 3, C-15)", () => {
    expect(fr["organelle.reticulum.role"]).toMatch(/niveaux des cellules filles/);
    expect(en["organelle.reticulum.role"]).toMatch(/daughter cell level research/);
  });

  it("la fiche des Récepteurs tient en une phrase, dans les deux jeux de mots", () => {
    const role = "organelle.receptor.role";
    expect(fr[role]).toBe("Améliore la qualité des espionnages.");
    expect(en[role]).toBe("Improves the quality of your spying.");
    expect(role in frScience || role in enScience).toBe(false);
  });

  it("ce que chaque bâtiment abrite : cinq ordres, et jamais avant le palier du bâtiment", () => {
    expect(ORDER_HOMES).toEqual({
      buyMutation: "plasmid",
      research: "plasmid",
      joinAlliance: "junctions",
      drill: "reticulum",
      // La recherche des rangs de cellules filles (lot 3).
      researchRank: "reticulum",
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

  it("l'aide des Jonctions reste sous le temps entier d'un chantier, même au plus haut rang", () => {
    const effect = BALANCE.organelles.junctions.effect;
    if (effect.kind !== "embassy") throw new Error("Jonctions : effet attendu « embassy »");
    const top = BALANCE.alliance.help.buildPercent;
    expect(top + effect.helpPercentPerLevel * (BALANCE.higherRanks.maxLevel - 1)).toBeLessThan(100);
    const junctions = {
      ...BALANCE.organelles.junctions,
      effect: { ...effect, helpPercentPerLevel: 10 },
    };
    const broken = { ...BALANCE, organelles: { ...BALANCE.organelles, junctions } };
    expect(BalanceSchema.safeParse(broken).success).toBe(false);
    // Le même équilibrage, aide raisonnable : accepté.
    expect(BalanceSchema.safeParse(BALANCE).success).toBe(true);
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

  it("le Symbiosome dit la limite de la part des héros", () => {
    expect(fr["organelle.symbiosome.role"]).toContain("leur part la plus haute dans l’armée");
    expect(en["organelle.symbiosome.role"]).toContain("their highest share of the army");
    for (const texts of [fr, en]) expect(texts["organelle.symbiosome.role"]).not.toMatch(/\d/);
  });

  it("chaque bâtiment a son nom et son rôle ; ceux dont le nom savant change, leur mot du lexique", () => {
    for (const id of ["plasmid", "reticulum", "symbiosome", "junctions"] as const) {
      expect(fr[`organelle.${id}.name`].length).toBeGreaterThan(0);
      expect(en[`organelle.${id}.role`].length).toBeGreaterThan(0);
    }
    // Le lexique met un vrai terme à côté du mot simple : le Réticulum et les Jonctions en ont un.
    for (const id of ["reticulum", "junctions"] as const) {
      expect(LEXICON.some(([name]) => name === `organelle.${id}.name`)).toBe(true);
    }
    // Le Plasmide et le Symbiosome gardent le même nom dans les deux vocabulaires : pas de mot.
    for (const id of ["plasmid", "symbiosome"] as const) {
      expect(LEXICON.some(([name]) => name === `organelle.${id}.name`)).toBe(false);
    }
    expect(fr["organelle.reticulum.name"]).toBe("Réticulum");
    expect(fr["organelle.plasmid.name"]).toBe("Plasmide");
    expect(fr["organelle.symbiosome.name"]).toBe("Symbiosome");
    expect(fr["organelle.junctions.name"]).toBe("Jonctions");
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
