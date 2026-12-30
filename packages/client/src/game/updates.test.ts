import { advance, closedRanks, contestEndsAt, createPlayer, levelDuration } from "@o27/core";
import { BALANCE, HEROES, MAX_RELEASED_TIER, PORTRAIT, TUTORIAL_VALUES } from "@o27/data";
import { RHYTHM } from "@o27/data/rhythm";
import { UPDATES } from "@o27/data/updates";
import type { UpdateId } from "@o27/data/updates";
import { afterEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "./gestures";
import { portraitChoices } from "./portraitChoice";
import { researchParts } from "./research";
import { ARRANGE_OPENS_WITH } from "./slideLook";
import { rubricsOf } from "./tabs";
import { isVisible } from "./unlock";
import { formatCount, translate } from "./text";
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
  TIERS.filter((tier) =>
    updateDays("fr", { tier, troopRank: 2 }).some((day) => day.ids.includes(id)),
  );

const notesOf = (date: string, tier: number): readonly UpdateId[] =>
  updateDays("fr", { tier, troopRank: 2 }).find((day) => day.date === date)?.ids ?? [];

afterEach(() => {
  countGesturesOn(null);
});

describe("la page « Nouveautés »", () => {
  it("un jour s'écrit en toutes lettres, dans la langue du joueur", () => {
    expect(updateDayLabel("2026-12-14", "fr")).toBe("14 décembre 2026");
    expect(updateDayLabel("2026-12-14", "en")).toBe("14 December 2026");
  });

  it("tout débloqué : un groupe par jour, le plus récent d'abord, et aucune note perdue", () => {
    const days = updateDays("fr", { tier: MAX_RELEASED_TIER, troopRank: 2 });
    expect(new Set(days.map((day) => day.date)).size).toBe(days.length);
    expect(days.flatMap((day) => day.ids)).toEqual(UPDATES.map((note) => note.id));
  });

  it("à chaque palier, seulement les notes de ce qui est débloqué (règle F-03)", () => {
    for (let tier = 0; tier <= MAX_RELEASED_TIER; tier += 1) {
      const shown = updateDays("fr", { tier, troopRank: 2 }).flatMap((day) => day.ids);
      const expected = UPDATES.filter((note) => isVisible(note.shows, tier)).map((note) => note.id);
      expect(shown).toEqual(expected);
    }
    expect(updateDays("fr", { tier: 0, troopRank: 1 }).flatMap((day) => day.ids)).not.toContain(
      "birthQueue",
    );
    expect(updateDays("fr", { tier: 0, troopRank: 1 }).flatMap((day) => day.ids)).toContain(
      "stillMotion",
    );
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
    expect(updateText("en", "reticulumArrives", true)).toContain("Rough reticulum");
    expect(updateText("fr", "plasmidArrives", false)).toContain("Plasmide");
    for (const note of UPDATES) {
      expect(updateText("fr", note.id, true), note.id).not.toContain("{");
      expect(updateText("en", note.id, false), note.id).not.toContain("{");
    }
  });

  it("une note ne remet pas l'énergie en forme à chaque lecture (F-16, ADR 0272)", () => {
    const local = vi.spyOn(Number.prototype, "toLocaleString");
    const made = vi.spyOn(Intl, "NumberFormat");
    const texts = [updateText("fr", "lightHunts"), updateText("en", "lightHunts")];
    expect(local).not.toHaveBeenCalled();
    expect(made).not.toHaveBeenCalled();
    local.mockRestore();
    made.mockRestore();
    expect(texts[0]).toContain("0,5");
    expect(texts[1]).toContain("0.5");
  });

  it("la note des hauts niveaux dit ce que fait le moteur (ADR 0250)", () => {
    const minute = 60_000;
    const formerPercent = 126;
    const born = createPlayer(7, 0, 0);
    const former = Math.floor((levelDuration(born, "nucleus", 12) * formerPercent) / 100);
    expect(levelDuration(born, "mitochondrion", 13)).toBe(510 * minute);
    expect(levelDuration(born, "nucleus", 13)).toBeGreaterThan(former);

    const endsAt = born.now + 7 * minute;
    const working = {
      ...born,
      organelles: { ...born.organelles, nucleus: 12, mitochondrion: 12 },
      construction: {
        organelle: "mitochondrion" as const,
        toLevel: 13,
        endsAt,
        durationMs: 510 * minute,
        helped: false,
      },
      buildQueue: [{ organelle: "nucleus" as const, toLevel: 13, paid: { sugar: 1, bricks: 2 } }],
    };
    expect(advance(working, endsAt - 1).state.construction?.endsAt).toBe(endsAt);
    const next = advance(working, endsAt).state;
    expect(next.construction).toMatchObject({
      organelle: "nucleus",
      endsAt: endsAt + levelDuration(working, "nucleus", 13),
    });
    expect(next.resources.sugar).toBeGreaterThanOrEqual(working.resources.sugar);

    expect(updateText("fr", "higherLevels")).toContain("peut prendre plus de temps");
    expect(updateText("fr", "higherLevels")).toContain("Un chantier en file garde son prix, mais");
    expect(updateText("en", "higherLevels")).toContain("can take more time");
    expect(updateText("en", "higherLevels")).toContain("A queued worksite keeps its price, but");
  });

  it("les nombres d'une note sont ceux des réglages, dans les deux langues (B-24)", () => {
    const { timesHuman, timesLeviathan } = HEROES.experience;
    const revenge = String(TUTORIAL_VALUES.revengeHours);
    const share = `1/${String(HEROES.devourLevelDivisor)}`;
    for (const [id, french, english] of [
      [
        "privacyPage",
        `garde ${String(RHYTHM.keepDays)} jours un résumé`,
        `rhythm for ${String(RHYTHM.keepDays)} days, without accusing`,
      ],
      [
        "threeMarches",
        `${String(BALANCE.sorties.places)} marches`,
        `${String(BALANCE.sorties.places)} marches`,
      ],
      ["raidRevenge", `pendant ${revenge}\u00A0h après`, `for ${revenge}\u00A0h after`],
      ["heroHumans", `${String(timesHuman)} fois`, `${String(timesHuman)} times`],
      ["heroGiant", `${String(timesLeviathan)} fois`, `${String(timesLeviathan)} times`],
      [
        "hourWaits",
        `${String(BALANCE.energy.firstRefillWithinSeconds / 3600)} heures après votre première visite`,
        `${String(BALANCE.energy.firstRefillWithinSeconds / 3600)} hours after your first visit`,
      ],
      [
        "leagueHours",
        `${String(BALANCE.leagueReward.productionHours)} heures de production`,
        `${String(BALANCE.leagueReward.productionHours)} hours of production`,
      ],
      ["contestHours", "de 2 à 8 heures de production", "2 to 8 hours of production"],
      ["contestHours", "Les 50 premiers du concours", "The top 50 of the contest"],
      ["contestHours", "les 9 premiers en gagnent", "the top 9 win some"],
      ["contestHours", "10 au premier", "10 for first place"],
      [
        "higherLevels",
        "coûte un peu plus à partir du niveau 6,",
        "costs a little more from level 6 on",
      ],
      ["higherLevels", "plus de temps à partir du niveau 13.", "more time from level 13 on"],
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
    expect(notesOf("2026-12-24", 0)).toEqual(["chestParty"]);
    expect(notesOf("2026-12-24", 1)).toEqual(["chestParty", "earlyQueue"]);
  });

  it("la mise à jour du 26 décembre ne montre à une partie neuve que ce qu'elle a déjà (F-03)", () => {
    const born = ["ownPortrait", "accountTabs", "wideWater", "chestList", "goldDot"];
    expect(notesOf("2026-12-26", 0)).toEqual(born);
    expect(notesOf("2026-12-26", 1).filter((id) => !born.includes(id))).toEqual(["queueRow"]);
  });

  it("la mise à jour du 26 décembre annonce aussi les héros, dès la première chasse (F-03)", () => {
    const first = [
      ["friendsTab", "friends"],
      ["spliceosomeArrives", "rank2Troops"],
      ["alliedHelp", "alliances"],
      ["heroPurse", "heroGrowth"],
      ["heroStrip", "hunt"],
    ] as const;
    const ids: readonly UpdateId[] = first.map(([id]) => id);
    for (const tier of TIERS)
      expect(
        notesOf("2026-12-26", tier).filter((id) => ids.includes(id)),
        `palier ${String(tier)}`,
      ).toEqual(first.filter(([, shows]) => isVisible(shows, tier)).map(([id]) => id));
    expect(notesOf("2026-12-26", MAX_RELEASED_TIER).slice(0, first.length)).toEqual(ids);
  });

  it("la mise à jour du 28 décembre annonce la partie gardée, dès la partie neuve (F-03)", () => {
    for (const tier of TIERS)
      expect(notesOf("2026-12-28", tier), `palier ${String(tier)}`).toContain("keptGame");
  });

  it("la mise à jour du 28 décembre annonce le guide plus visible, dès la partie neuve", () => {
    for (const tier of TIERS)
      expect(notesOf("2026-12-28", tier), `palier ${String(tier)}`).toContain("brightGuide");
  });

  it("la page de confidentialité qui change se dit à tous, par le nom de son bouton (ADR 0257)", () => {
    expect(notesOf("2026-12-29", 0)[0]).toBe("privacyPage");
    expect(tiersShowing("privacyPage")).toEqual(TIERS);
    for (const [lang, harmless] of [
      ["fr", "sans accuser ni punir personne."],
      ["en", "without accusing or punishing anyone."],
    ] as const) {
      expect(updateText(lang, "privacyPage")).toContain(translate(lang, "menu.legal"));
      expect(updateText(lang, "privacyPage")).toContain(harmless);
    }
    expect(updateText("fr", "privacyPage")).toContain(
      `dans «\u00A0${translate("fr", "account.title")}\u00A0», onglet ${translate("fr", "account.settings")},`,
    );
    expect(updateText("en", "privacyPage")).toContain(
      `in “${translate("en", "account.title")}”, ${translate("en", "account.settings")} tab,`,
    );
  });

  it("la note des trois jours dit l'heure où finit vraiment le concours en cours (ADR 0271)", () => {
    const ongoing = { seasonStart: Date.UTC(2026, 11, 22, 15, 54) };
    const ends = new Intl.DateTimeFormat("fr-FR", {
      ...{ day: "numeric", month: "long", hour: "numeric", minute: "numeric" },
      timeZone: "Europe/Paris",
    }).formatToParts(contestEndsAt(ongoing, 1));
    const part = (type: string) => ends.find((entry) => entry.type === type)?.value ?? "";
    expect(updateText("fr", "threeDays")).toContain(
      `le ${part("day")}er ${part("month")} à ${part("hour")}\u00A0h\u00A0${part("minute")}, heure de Paris`,
    );
    expect(updateText("fr", "threeDays")).toContain(
      `durent maintenant ${String(TUTORIAL_VALUES.contestDays)} jours`,
    );
    expect(tiersShowing("threeDays")).toEqual(TIERS.filter((tier) => isVisible("contest", tier)));
  });

  it("la note du meilleur tueur dit quand il commence et finit, et combien de tueries comptent (ADR 0271)", () => {
    const ongoing = { seasonStart: Date.UTC(2026, 11, 22, 15, 54) };
    const paris = (week: number) =>
      new Intl.DateTimeFormat("fr-FR", {
        ...{ day: "numeric", hour: "numeric", minute: "numeric" },
        timeZone: "Europe/Paris",
      }).formatToParts(contestEndsAt(ongoing, week));
    const part = (week: number, type: string) =>
      paris(week).find((entry) => entry.type === type)?.value ?? "";
    for (const week of [3, 4])
      expect([part(week, "hour"), part(week, "minute")]).toEqual(["16", "54"]);
    const days = [part(3, "day"), part(4, "day")];
    const wins = String(BALANCE.contest.slain.bestWins);
    expect(updateText("fr", "bestSlayer")).toContain(
      `du ${days.join(" au ")} janvier, à 16\u00A0h\u00A054`,
    );
    expect(updateText("fr", "bestSlayer")).toContain(`dans vos ${wins} plus grosses tueries`);
    expect(updateText("en", "bestSlayer")).toContain(`from ${days.join(" to ")} January, at 16:54`);
    expect(updateText("en", "bestSlayer")).toContain(`in your ${wins} best victories`);
    expect(updateText("fr", "bestSlayer")).toContain("Pendant ces jours-là, le «");
    expect(updateText("en", "bestSlayer")).toContain("During those days, the “?”");
    expect(tiersShowing("bestSlayer")).toEqual(TIERS.filter((tier) => isVisible("contest", tier)));
  });

  it("la note du niveau 5 dit le prix de la table, à qui voit cette recherche et à personne d'autre (F-03, ADR 0274)", () => {
    const top = BALANCE.troopRanks.at(-1);
    const proteins = top?.cost.proteins ?? 0;
    expect(updateText("fr", "dearerRank")).toContain(
      `de niveau ${String(top?.rank)} demande maintenant plus de protéines\u00A0: ${formatCount(proteins, "fr")}.`,
    );
    expect(updateText("en", "dearerRank")).toContain(
      `level ${String(top?.rank)} daughter cells now takes more proteins: ${formatCount(proteins, "en")}.`,
    );
    const seen = TIERS.filter((tier) =>
      closedRanks({ ...createPlayer(7, 0, 0), tier }).some(({ rank }) => rank === top?.rank),
    );
    expect(seen).not.toEqual([]);
    expect(tiersShowing("dearerRank")).toEqual(seen);
  });

  it("la rangée des héros attend la première chasse (F-03, ADR 0208)", () => {
    expect(tiersShowing("heroStrip")).toEqual(TIERS.filter((tier) => isVisible("hunt", tier)));
  });

  it("ce qui donne des points s'annonce avec les classements, pas avant (F-03)", () => {
    expect(tiersShowing("pointsTold")).toEqual(
      TIERS.filter((tier) => rubricsOf("season", { tier, inAlliance: false }).includes("power")),
    );
  });

  it("la fiche d'un rival attend les classements, le contour de défense attend la Cuirasse (F-03)", () => {
    expect(tiersShowing("rivalSheet")).toEqual(
      TIERS.filter((tier) => rubricsOf("season", { tier, inAlliance: false }).includes("power")),
    );
    const born = createPlayer(1, 0, 0);
    expect(tiersShowing("cuirassOutline")).toEqual(
      TIERS.filter((tier) =>
        portraitChoices({ ...born, tier }, "outline").some(({ id }) => id === "cuirass"),
      ),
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

  it("la fin de l'apprivoisement ne se dit qu'au palier où il s'ouvrait (F-03, ADR 0170)", () => {
    expect(tiersShowing("wildPredators")[0]).toBe(8);
  });

  it("au palier 0, aucune note ne nomme un organite", () => {
    const shown = (tier: number) =>
      updateDays("fr", { tier, troopRank: 2 }).flatMap((day) => day.ids);
    const named = UPDATES.filter((note) => note.organelle !== undefined).map((note) => note.id);
    expect(shown(0).filter((id) => named.includes(id))).toEqual([]);
    expect(shown(2)).toContain("heroHome");
  });

  it("au palier du Plasmide, aucune note ne nomme un organite plus haut (règle n° 1)", () => {
    const shown = (tier: number, troopRank = 1) =>
      updateDays("fr", { tier, troopRank })
        .flatMap((day) => day.ids)
        .map((id) => updateText("fr", id, false))
        .join(" ");
    expect(shown(3)).not.toMatch(/Plasmide|Réticulum|Spliceosome/);
    expect(shown(4)).toContain("Plasmide");
    expect(shown(4)).toContain("Réticulum");
    expect(shown(4)).not.toContain("Spliceosome");
    expect(shown(4, 2)).toContain("Spliceosome");
  });

  it("le Spliceosome ne s'annonce qu'une fois la première recherche de cellules filles finie (F-03, ADR 0197)", () => {
    const told = (tier: number, troopRank: number) =>
      updateDays("fr", { tier, troopRank }).flatMap((day) => day.ids);
    for (const tier of [4, MAX_RELEASED_TIER]) {
      expect(told(tier, 1)).not.toContain("spliceosomeArrives");
      expect(told(tier, 2)).toContain("spliceosomeArrives");
    }
    expect(told(3, 1)).not.toContain("spliceosomeArrives");
  });

  it("lot 3 : la rotation du Noyau à qui peut le monter, les rangs à qui a leur palier, pas avant", () => {
    const ids = (tier: number) =>
      updateDays("fr", { tier, troopRank: 2 }).flatMap((day) => day.ids);
    expect(ids(1)).not.toContain("nucleusRotation");
    expect(ids(2)).toContain("nucleusRotation");
    expect(ids(3)).not.toContain("rankResearch");
    expect(ids(4)).toContain("rankResearch");
    expect(updateText("fr", "nucleusRotation", false)).toMatch(/^Noyau\u00A0: /);
    expect(updateText("fr", "rankResearch", false)).toContain("au Réticulum,");
  });

  it("la quête menée à son coffre s'annonce le 28 décembre, dès les quêtes du jour et pas avant", () => {
    for (const tier of TIERS)
      expect(notesOf("2026-12-28", tier).includes("questTrip"), String(tier)).toBe(
        isVisible("dailyQuests", tier),
      );
    expect(tiersShowing("questTrip")).not.toEqual([]);
  });
});
