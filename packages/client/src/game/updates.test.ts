import { BALANCE, HEROES, MAX_RELEASED_TIER, PORTRAIT } from "@o27/data";
import { UPDATES } from "@o27/data/updates";
import type { UpdateId } from "@o27/data/updates";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import { researchParts } from "./research";
import { ARRANGE_OPENS_WITH } from "./slideLook";
import { rubricsOf } from "./tabs";
import { isOrderOpen, isVisible } from "./unlock";
import { openUpdates, updateDayLabel, updateDays, updateText } from "./updates";

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const TIERS = Array.from({ length: MAX_RELEASED_TIER + 1 }, (_, tier) => tier);

const tiersShowing = (id: UpdateId): number[] =>
  TIERS.filter((tier) => updateDays("fr", tier).some((day) => day.ids.includes(id)));

afterEach(() => {
  countGesturesOn(null);
});

describe("la page « Nouveautés »", () => {
  it("un jour s'écrit en toutes lettres, dans la langue du joueur", () => {
    expect(updateDayLabel("2026-12-14", "fr")).toBe("14 décembre 2026");
    expect(updateDayLabel("2026-12-14", "en")).toBe("14 December 2026");
  });

  it("tout débloqué : un groupe par jour, le plus récent d'abord, et aucune note perdue", () => {
    const days = updateDays("fr", MAX_RELEASED_TIER);
    expect(new Set(days.map((day) => day.date)).size).toBe(days.length);
    expect(days.flatMap((day) => day.ids)).toEqual(UPDATES.map((note) => note.id));
  });

  it("à chaque palier, seulement les notes de ce qui est débloqué (règle F-03)", () => {
    for (let tier = 0; tier <= MAX_RELEASED_TIER; tier += 1) {
      const shown = updateDays("fr", tier).flatMap((day) => day.ids);
      const expected = UPDATES.filter((note) => isVisible(note.shows, tier)).map((note) => note.id);
      expect(shown).toEqual(expected);
    }
    expect(updateDays("fr", 0).flatMap((day) => day.ids)).not.toContain("birthQueue");
    expect(updateDays("fr", 0).flatMap((day) => day.ids)).toContain("stillMotion");
  });
  it("l'entrée du menu ouvre la page et compte son ouverture (règle C-17)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const opened: string[] = [];
    openUpdates((panel) => opened.push(panel));
    expect(opened).toEqual(["updates"]);
    expect(pendingGestures(shelf)).toEqual({ updatesOpen: 1 });
  });

  it("une note qui présente un organite le nomme par sa clé, dans le mode de mots du joueur (G-34)", () => {
    expect(updateText("fr", "reticulumArrives", true)).toContain("Réticulum rugueux");
    expect(updateText("fr", "reticulumArrives", false)).toContain("Réticulum.");
    expect(updateText("en", "junctionsArrives", true)).toContain("Gap junctions");
    expect(updateText("fr", "plasmidArrives", false)).toContain("Plasmide");
    for (const note of UPDATES) {
      expect(updateText("fr", note.id, true), note.id).not.toContain("{");
      expect(updateText("en", note.id, false), note.id).not.toContain("{");
    }
  });

  it("les nombres d'une note sont ceux des réglages, dans les deux langues (B-24)", () => {
    const { timesHuman, timesLeviathan } = HEROES.experience;
    const share = `1/${String(HEROES.devourLevelDivisor)}`;
    for (const [id, french, english] of [
      [
        "threeMarches",
        `${String(BALANCE.sorties.places)} marches`,
        `${String(BALANCE.sorties.places)} marches`,
      ],
      ["heroHumans", `${String(timesHuman)} fois`, `${String(timesHuman)} times`],
      ["heroGiant", `${String(timesLeviathan)} fois`, `${String(timesLeviathan)} times`],
      ["heroMeal", `${share} de son niveau`, `${share} of its level`],
      [
        "cuirassOutline",
        `repoussez ${String(PORTRAIT.cuirassRepelled)} attaques`,
        `repel ${String(PORTRAIT.cuirassRepelled)} attacks`,
      ],
    ] as const) {
      expect(updateText("fr", id), id).toContain(french);
      expect(updateText("en", id), id).toContain(english);
    }
  });

  it("le prix des évolutions nomme les ressources dans le mode de mots du joueur (G-34)", () => {
    expect(updateText("fr", "evolutionPrice", true)).toMatch(/ATP.*lipides/);
    expect(updateText("en", "evolutionPrice", true)).toMatch(/ATP.*lipids/);
    for (const lang of ["fr", "en"] as const)
      expect(updateText(lang, "evolutionPrice", true)).not.toMatch(/sucre|brique|sugar|brick/i);
    expect(updateText("fr", "evolutionPrice", false)).toMatch(/sucre.*briques/);
    expect(updateText("en", "evolutionPrice", false)).toMatch(/sugar.*bricks/);
  });

  it("une partie neuve ne lit de la grande mise à jour que les coffres, puis la file des chantiers (F-03)", () => {
    const newest = (tier: number) =>
      updateDays("fr", tier).find((day) => day.date === "2026-12-24")?.ids ?? [];
    expect(newest(0)).toEqual(["chestParty"]);
    expect(newest(1)).toEqual(["chestParty", "earlyQueue"]);
  });

  it("la mise à jour du 26 décembre ne montre à une partie neuve que ce qu'elle a déjà (F-03)", () => {
    const newest = (tier: number) =>
      updateDays("fr", tier).find((day) => day.date === "2026-12-26")?.ids ?? [];
    const born = ["ownPortrait", "accountTabs", "wideWater", "chestList", "goldDot"];
    expect(newest(0)).toEqual(born);
    expect(newest(1).filter((id) => !born.includes(id))).toEqual(["queueRow"]);
  });

  it("les notes de l'océan, des classements et de la défense attendent chacune leur palier (F-03)", () => {
    const from = (order: Parameters<typeof isOrderOpen>[0]) =>
      TIERS.filter((tier) => isOrderOpen(order, tier));
    for (const id of ["rivalPortraits", "trueHome", "exposedCell"] as const)
      expect(tiersShowing(id), id).toEqual(from("moveCell"));
    expect(tiersShowing("rivalSheet")).toEqual(TIERS.filter((tier) => isVisible("ranking", tier)));
    expect(tiersShowing("cuirassOutline")).toEqual(
      TIERS.filter((tier) => isVisible("defense", tier)),
    );
  });

  it("la pose libre est annoncée quand les organites se déplacent (F-03, ADR 0182)", () => {
    expect(tiersShowing("freePlaces")).toEqual(
      TIERS.filter((tier) => isVisible(ARRANGE_OPENS_WITH, tier)),
    );
  });

  it("les notes des gènes suivent la rubrique Gènes (F-03, ADR 0112)", () => {
    const open = TIERS.filter((tier) => researchParts(tier).includes("genes"));
    expect(tiersShowing("genesGrid")).toEqual(open);
    expect(tiersShowing("genesPage")).toEqual(open);
  });

  it("le rapport de combat est annoncé quand l'onglet Récits existe (F-03)", () => {
    const open = TIERS.filter((tier) =>
      rubricsOf("stories", { tier, inAlliance: false }).includes("reports"),
    );
    expect(tiersShowing("battleReport")).toEqual(open);
    expect(tiersShowing("huntHero")).toEqual(open);
  });

  it("les combats du retour ne s'annoncent qu'avec l'attaque (F-03)", () => {
    const open = TIERS.filter((tier) => isOrderOpen("sendRaid", tier));
    expect(tiersShowing("returnFights")).toEqual(open);
  });

  it("la fin de l'apprivoisement ne se dit qu'au palier où il s'ouvrait (F-03, ADR 0170)", () => {
    expect(tiersShowing("wildPredators")[0]).toBe(8);
  });

  it("au palier 0, aucune note ne nomme un organite", () => {
    const shown = (tier: number) => updateDays("fr", tier).flatMap((day) => day.ids);
    const named = UPDATES.filter((note) => note.organelle !== undefined).map((note) => note.id);
    expect(shown(0).filter((id) => named.includes(id))).toEqual([]);
    expect(shown(2)).toContain("heroHome");
  });

  it("au palier du Plasmide, aucune note ne nomme un organite plus haut (règle n° 1)", () => {
    const shown = (tier: number) =>
      updateDays("fr", tier)
        .flatMap((day) => day.ids)
        .map((id) => updateText("fr", id, false))
        .join(" ");
    expect(shown(3)).not.toMatch(/Plasmide|Réticulum|Jonctions/);
    expect(shown(4)).toContain("Plasmide");
    expect(shown(4)).toContain("Réticulum");
    expect(shown(4)).not.toContain("Jonctions");
  });

  it("lot 3 : la rotation du Noyau à qui peut le monter, les rangs à qui a leur palier, pas avant", () => {
    const ids = (tier: number) => updateDays("fr", tier).flatMap((day) => day.ids);
    expect(ids(1)).not.toContain("nucleusRotation");
    expect(ids(2)).toContain("nucleusRotation");
    expect(ids(3)).not.toContain("rankResearch");
    expect(ids(4)).toContain("rankResearch");
    expect(updateText("fr", "nucleusRotation", false)).toMatch(/^Noyau\u00A0: /);
    expect(updateText("fr", "rankResearch", false)).toContain("au Réticulum,");
  });
});
