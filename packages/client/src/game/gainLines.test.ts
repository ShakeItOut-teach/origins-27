import { DAY_MS, MICRO, createPlayer, maxLevelOf, organelleGains, productionRate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { MAX_RELEASED_TIER, ORGANELLE_IDS, STAT_NAME_KEYS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { describe, expect, it } from "vitest";
import { gainLines } from "./gainLines";
import type { GainLine } from "./gainLines";
import { STAT_ICONS } from "./statFacts";
import { setScience, translate } from "./text";
import type { Lang } from "./text";
import { elementTier, isOrganelleOpen } from "./unlock";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 11 * DAY_MS;

function player(tier: number, organelles: Partial<Record<OrganelleId, number>> = {}): PlayerState {
  const base = createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 });
  return { ...base, tier, organelles: { ...base.organelles, nucleus: 6, ...organelles } };
}

const read = (line: GainLine): string =>
  line.value.parts
    .flatMap((part) => [
      ...(part.icon === undefined ? [] : [">"]),
      ...(part.text === undefined ? [] : [part.text]),
      ...(part.level === undefined ? [] : [`[${String(part.level)}]`]),
    ])
    .join(" ")
    .replace(/[\u00A0\u202F]/g, " ");

const shown = (state: PlayerState, id: OrganelleId, lang: Lang = "fr"): string[] =>
  gainLines(state, id, lang).map((line) => `${line.text} ${read(line)}`);

const ids = (state: PlayerState, id: OrganelleId): string[] =>
  gainLines(state, id, "fr").map((line) => line.id);

describe("ce que donne un organite, derrière son « ? »", () => {
  it("la valeur actuelle, puis celle du niveau suivant", () => {
    expect(shown(player(9, { nursery: 3 }), "nursery")).toEqual([
      "Vitesse des naissances +50 % > +75 %",
    ]);
    expect(shown(player(9, { junctions: 3 }), "junctions")).toEqual([
      "Dons par jour 22 > 23",
      "Temps gagné par l’aide d’un allié 22 % > 23 %",
    ]);
    expect(shown(player(9, { receptor: 2 }), "receptor")).toEqual([
      "Niveau des rapports d’espionnage [2] > [3]",
      "Nombre maximum de sondes 4 > 6",
    ]);
    expect(shown(player(9, { plasmid: 4 }), "plasmid")).toEqual([
      "Prix des gènes −9 % > −12 %",
      "Niveau maximum des évolutions [4] > [5]",
    ]);
    expect(shown(player(9), "nucleus")).toEqual([
      "Niveau maximum des organites, sauf la Vacuole [6] > [7]",
      "Niveau maximum de la Vacuole [7] > [8]",
      "Bonus sur tout ce que fait la cellule +10 % > +12 %",
    ]);
  });

  it("la production se lit par minute, avant l'entretien des cellules filles", () => {
    const state = player(9, { mitochondrion: 5 });
    const perMinute = Math.round((productionRate(state, "sugar") * 60_000) / MICRO);
    expect(shown(state, "mitochondrion")[0]).toMatch(
      new RegExp(`^Production d’ATP \\+${String(perMinute)}/min > \\+\\d+/min$`),
    );
  });

  it("au plus haut niveau, la valeur actuelle seule, sans flèche", () => {
    const state = player(9, { nursery: maxLevelOf(player(9), "nursery") });
    expect(shown(state, "nursery")).toEqual(["Vitesse des naissances +475 %"]);
    expect(gainLines(state, "nursery", "fr").some((line) => line.grows)).toBe(false);
  });

  it("aucun gain ne se perd dans l'arrondi : ce qui monte montre deux valeurs", () => {
    const top = { ...player(9), apex: { endsAt: NOW, place: 1 } };
    for (const id of ORGANELLE_IDS) {
      for (let level = 0; level <= maxLevelOf(top, id); level++) {
        const state = { ...top, organelles: { ...top.organelles, nucleus: 20, [id]: level } };
        for (const line of gainLines(state, id, "fr")) {
          expect(read(line).includes(">"), `${id} ${String(level)} ${read(line)}`).toBe(line.grows);
        }
      }
    }
  });

  it("les trajets écrivent une décimale quand le pour cent entier ne bouge pas", () => {
    const base = player(9, { nucleus: 19, cilia: 15 });
    const owned = { "heros-ichtyosaure": { level: 1, stars: 0, experience: 0 } };
    const state: PlayerState = {
      ...base,
      heroes: { ...base.heroes, owned, defense: "heros-ichtyosaure" },
    };
    expect(shown(state, "cilia")).toEqual(["Durée des trajets dans l’océan −74,5 % > −75,5 %"]);
    expect(shown(state, "cilia", "en")).toEqual(["Travel time in the ocean −74.5% > −75.5%"]);
  });

  it("une réserve qui grandit de peu montre deux valeurs, même passé 100 000", () => {
    const early = createPlayer(7, SEASON, SEASON + 9 * DAY_MS, { worldSeed: 27, slot: 4 });
    const organelles = { ...early.organelles, nucleus: 8, mitochondrion: 8, vacuole: 2 };
    const line = gainLines({ ...early, tier: 9, organelles }, "vacuole", "fr")[0];
    expect(line?.id).toBe("storage-sugar");
    expect(line === undefined ? "" : read(line)).toMatch(/^1\d\d \d{3} > 1\d\d \d{3}$/);
  });

  it("chaque réserve se nomme sans majuscule au milieu, sauf l'ATP (G-36)", () => {
    const names = (lang: Lang, science: boolean): string[] => {
      setScience(science);
      const lines = gainLines(player(9, { vacuole: 3 }), "vacuole", lang);
      setScience(true);
      return lines.map((line) => line.text);
    };
    expect(names("fr", true)).toEqual([
      "Réserve d’ATP",
      "Réserve de lipides",
      "Réserve de protéines",
    ]);
    for (const lang of ["fr", "en"] as const) {
      for (const science of [true, false]) {
        const all = names(lang, science);
        expect(all).toHaveLength(3);
        for (const name of all) expect(name.replace("ATP", "").slice(1)).not.toMatch(/\p{Lu}/u);
      }
    }
  });

  it("à bâtir, la production part de zéro, sans signe", () => {
    const line = gainLines(player(9, { ribosome: 0 }), "ribosome", "fr")[0];
    expect(line === undefined ? "" : read(line)).toMatch(/^0 > \+\d+\/min$/);
    expect(line?.value.label).not.toContain("0,0");
  });

  it("à voix haute, les deux valeurs, sans flèche muette", () => {
    const say = (id: OrganelleId, lang: Lang): string | undefined =>
      gainLines(player(9, { nursery: 3 }), id, lang)[0]?.value.label.replace(/\u00A0/g, " ");
    expect(say("nursery", "fr")).toBe("+50 %, puis +75 %");
    expect(say("nursery", "en")).toBe("+50%, then +75%");
    expect(say("nucleus", "fr")).toBe("6, puis 7");
  });

  it("en anglais aussi", () => {
    expect(shown(player(9, { junctions: 3 }), "junctions", "en")).toEqual([
      "Donations per day 22 > 23",
      "Time saved by an ally’s help 22% > 23%",
    ]);
  });
});

describe("les icônes d'une ligne de gain", () => {
  const all = ORGANELLE_IDS.flatMap((id) =>
    gainLines(player(MAX_RELEASED_TIER, { [id]: 3 }), id, "fr"),
  );
  const iconsOf = (id: string): readonly string[] | undefined =>
    all.find((line) => line.id === id)?.icons;

  it("un effet de statistique porte les icônes et le nom qu'il a partout (G-04)", () => {
    const line = gainLines(player(9, { cilia: 2 }), "cilia", "fr")[0];
    expect(line?.id).toBe("travelTime");
    expect(line?.icons).toEqual(STAT_ICONS.travelTime);
    expect(line?.text).toBe(translate("fr", STAT_NAME_KEYS.travelTime));
    expect(iconsOf("birthSpeed")).toEqual(STAT_ICONS.trainTime);
  });

  it("deux effets n'ont jamais les mêmes icônes (G-04)", () => {
    const signs = all
      .filter((line) => line.icons.length > 0 && !/^(production|storage)-/.test(line.id))
      .map((line) => line.icons.join(" "));
    expect(signs.length).toBeGreaterThan(5);
    expect(new Set(signs).size, signs.join(", ")).toBe(signs.length);
  });
});

describe("rien de ce qui n'est pas débloqué (F-03)", () => {
  it("chaque effet attend sa mécanique", () => {
    expect(ids(player(elementTier("map") - 1, { cilia: 2 }), "cilia")).toEqual([]);
    expect(ids(player(elementTier("map"), { cilia: 2 }), "cilia")).toEqual(["travelTime"]);
    expect(ids(player(elementTier("troops") - 1, { symbiosome: 2 }), "symbiosome")).toEqual([]);
    expect(ids(player(elementTier("troops"), { symbiosome: 2 }), "symbiosome")).toEqual([
      "heroAttack",
    ]);
    expect(ids(player(elementTier("evolutions") - 1, { plasmid: 2 }), "plasmid")).toEqual([
      "genePrice",
    ]);
    const stores = (tier: number): string[] => ids(player(tier, { vacuole: 0 }), "vacuole");
    expect(stores(1)).toEqual(["storage-sugar"]);
    expect(stores(elementTier("bricksCounter"))).toEqual(["storage-sugar", "storage-bricks"]);
    expect(stores(elementTier("hunt"))).toHaveLength(3);
  });

  it("avant le premier niveau à monter, un premier chantier ne promet pas le niveau 2", () => {
    const state: PlayerState = {
      ...player(elementTier("upgradeButton") - 1, { mitochondrion: 0 }),
      construction: { organelle: "mitochondrion", toLevel: 1, endsAt: NOW + 1000, helped: false },
    };
    expect(gainLines(state, "mitochondrion", "fr")).toEqual([]);
  });

  it("avant le premier niveau à monter, un organite bâti ne promet pas de niveau suivant", () => {
    const before = elementTier("upgradeButton") - 1;
    expect(gainLines(player(before, { mitochondrion: 1 }), "mitochondrion", "fr")).toEqual([]);
    expect(ids(player(before, { mitochondrion: 0 }), "mitochondrion")).toEqual([
      "production-sugar",
    ]);
  });

  it("au dernier palier, aucun effet du moteur n'est oublié", () => {
    for (const id of ORGANELLE_IDS.filter((one) => isOrganelleOpen(one, MAX_RELEASED_TIER))) {
      const state = player(MAX_RELEASED_TIER, { [id]: 3 });
      expect(gainLines(state, id, "fr"), id).toHaveLength(organelleGains(state, id).length);
      expect(organelleGains(state, id).length, id).toBeGreaterThan(0);
    }
  });
});
