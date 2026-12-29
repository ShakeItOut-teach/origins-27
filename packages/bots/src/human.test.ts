import {
  APEX_ORGANELLES,
  createPlayer,
  evolutionBonus,
  inFirstHour,
  nightEnd,
  nucleusHeroChests,
} from "@o27/core";
import type { Heroes, PlayerState } from "@o27/core";
import { BALANCE, EVOLUTION_IDS, HEROES, HERO_IDS, OrderSchema, SEASON_DAYS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { allMaxed, reserveWatch } from "./equilibre";
import { ALL_TASKS_PER_DAY, farmerSchedule, seasonHeroes } from "./hero-chances";
import { payableStars } from "./heroes";
import { toppedEvolutions } from "./day-report";
import { simulateHuman } from "./human";
import { HUMAN_ABSENT, HUMAN_LATE, HUMAN_TEN_A_DAY, discoveryDay, sessionsOn } from "./profiles";

vi.setConfig({ testTimeout: 60_000 });

const SEASON_START = 1_800_000_000_000;
const DAY = 86_400_000;
const HOUR = 3_600_000;
const MINUTE = 60_000;

function amberForStars(hero: HeroId, stars: number): number {
  const { amberPerStar } = HEROES.rarities[HEROES.heroes[hero].rarity];
  return (amberPerStar * stars * (stars + 1)) / 2;
}

function starsOf(heroes: Heroes) {
  let amberEarned = heroes.amber;
  let possible = 0;
  let full = 0;
  for (const hero of HERO_IDS) {
    const stars = heroes.owned[hero]?.stars ?? 0;
    const top = payableStars(heroes, hero);
    amberEarned += amberForStars(hero, stars);
    possible += top;
    if (top === HEROES.maxStars) full += 1;
  }
  return { amberEarned, possible, full };
}

describe("les évolutions comptées au maximum par les jalons du robot", () => {
  it("une réduction au plancher compte, une évolution sous le maximum non", () => {
    const base = createPlayer(7, 1_800_000_000_000, 1_800_000_000_000, { worldSeed: 27, slot: 4 });
    const floor = BALANCE.research.reductionFloorPercent;
    // Le premier niveau où Division de guerre touche le plancher de sa courbe, avant le niveau 20.
    const floored = Array.from({ length: BALANCE.research.maxLevel }, (_, i) => i + 1).find(
      (level) => evolutionBonus("frenzy", level) <= floor,
    );
    expect(floored).toBeLessThan(BALANCE.research.maxLevel);
    const state = {
      ...base,
      evolutions: {
        ...base.evolutions,
        frenzy: floored ?? 0,
        shell: BALANCE.research.maxLevel - 1,
      },
    };
    expect(toppedEvolutions(state)).toEqual(["frenzy"]);
  });
});

describe("la nuit du robot (ADR 0240)", () => {
  const DAYS = 6;
  const visits: number[] = [];
  const evenings: PlayerState[] = [];
  simulateHuman({
    ...HUMAN_TEN_A_DAY,
    days: DAYS,
    seed: 7,
    worldSeed: 27,
    slot: 4,
    observe: {
      order(_order, _result, before) {
        visits.push(before.now);
      },
      dayEnd(state) {
        evenings.push(state);
      },
    },
  });
  const lastNight = evenings[DAYS - 1];
  const bedtime = SEASON_START + (DAYS - 1) * DAY + 23 * HOUR;
  const quarters = Array.from({ length: 32 }, (_, i) => bedtime + i * 15 * MINUTE);

  it("il ne vient jamais entre 23 h et 7 h de son heure", () => {
    const hours = visits.map((at) => ((at - SEASON_START) % DAY) / HOUR);
    expect(Math.min(...hours)).toBeGreaterThanOrEqual(7);
    expect(Math.max(...hours)).toBeLessThan(23);
  });

  it("la nuit du robot couvre son sommeil", () => {
    if (lastNight === undefined) throw new Error("dernier soir attendu");
    const exposed = quarters.filter((at) => nightEnd(lastNight, at) <= at);
    expect(exposed.map((at) => ((at - SEASON_START) % DAY) / HOUR)).toEqual([]);
  });
});

describe("une saison au rythme humain (dix connexions par jour)", () => {
  const refusedBySchema: string[] = [];
  let finalLevels: number[] = [];
  /** Sa place sur la terre ferme ; 0 tant qu'il n'y a pas pris pied. */
  let apexPlace = 0;
  let heroesAtEnd: readonly (string | null)[] = [null, null];
  let leaderLevel = 0;
  let heroStars = { amberEarned: 0, possible: 0, full: 0 };
  /** Les coffres de héros gagnés sur la saison, d'arrivée compris. */
  let heroChestsEarned = 0;
  let leagueHeroChests = 0;
  /** Le niveau du Noyau à la fin de chaque jour (le jour 0 : 1, à la naissance). */
  const nucleusByDay: number[] = [1];
  const report = simulateHuman({
    ...HUMAN_TEN_A_DAY,
    seed: 7,
    worldSeed: 27,
    slot: 4,
    observe: {
      order(order, result) {
        if (!OrderSchema.safeParse(order).success) refusedBySchema.push(JSON.stringify(order));
        for (const event of result.ok ? result.events : [])
          if (event.type === "rewardOpened") leagueHeroChests += event.loot.heroChests ?? 0;
      },
      dayEnd(state) {
        finalLevels = EVOLUTION_IDS.map((id) => state.evolutions[id]);
        apexPlace = state.apex?.place ?? 0;
        heroesAtEnd = [state.heroes.offense, state.heroes.defense];
        leaderLevel = state.heroes.offense
          ? (state.heroes.owned[state.heroes.offense]?.level ?? 0)
          : 0;
        heroStars = starsOf(state.heroes);
        heroChestsEarned = state.heroes.opened + state.heroes.chests;
        nucleusByDay.push(state.organelles.nucleus);
      },
    },
  });
  // La réserve pleine se mesure dans le monde médian des neuf mesurés (graine 3, monde 33), joué
  // ici, au niveau du `describe` comme les autres saisons : hors de la limite de temps d'un test.
  const watch = reserveWatch();
  simulateHuman({
    ...HUMAN_TEN_A_DAY,
    seed: 3,
    worldSeed: 33,
    slot: 12,
    observe: { order: watch.order },
  });
  const at = (day: number) => {
    const found = report.days.find((entry) => entry.day === day);
    if (found === undefined) throw new Error("jour attendu");
    return found;
  };

  it("rejouée avec la même graine, elle donne le même récit", () => {
    // On rejoue les cinq premiers jours seulement (moins d'une seconde, contre une saison entière
    // auparavant, qui dépassait la minute sur une machine chargée) : le premier jour de découverte
    // et les ouvertures datées des jours 3 à 5. La saison entière rejouée est déjà comparée plus
    // bas, jour par jour jusqu'au jour 24, par le profil « absent ».
    const again = simulateHuman({ ...HUMAN_TEN_A_DAY, days: 5, seed: 7, worldSeed: 27, slot: 4 });
    expect(again.days).toHaveLength(5);
    expect(again.days).toEqual(report.days.slice(0, 5));
  });

  it("le joueur suit le calendrier : chaque ouverture datée arrive à son jour", () => {
    expect(report.days).toHaveLength(27);
    expect(at(3).tier).toBeGreaterThanOrEqual(6);
    expect(at(4).tier).toBeGreaterThanOrEqual(7);
    expect(at(5).tier).toBeGreaterThanOrEqual(8);
    expect(at(9).tier).toBeGreaterThanOrEqual(9);
    expect(report.milestones["zone éclairée atteinte"]).toBeLessThanOrEqual(19);
  });

  it("le serveur accepterait chacun de ses ordres", () => {
    expect(refusedBySchema).toEqual([]);
  });

  it("il est rarement à court au point de ne rien pouvoir lancer, et presque jamais sans rien à bâtir", () => {
    // Les accélérateurs des coffres (ADR 0139, de 1 h à 10 h selon le rang) finissent les chantiers
    // plus vite que la récolte ne les paie : 3 connexions à court sur 270 avant, 33 après (graine
    // 7 ; 48 avec la graine 1). Depuis l'ADR 0145, les recherches à vingt niveaux sont le grand
    // poste de dépense voulu par le propriétaire (« ça fera utiliser des ressources ») : il y a
    // presque toujours un niveau de plus à payer, et 54 connexions sur 270 le trouvent à court
    // (25 à 54 dans neuf mondes), le plus souvent pour une évolution, avec un chantier en cours.
    // Jusqu'à 60 sur 270 : « 1.2.3.4.5.6. ok pour tes recommandations. » (propriétaire,
    // 21/12/2026, question 1 « Ressources épuisées », ADR 0145).
    const poor = report.days.reduce((sum, day) => sum + day.sessionsTooPoor, 0);
    expect(poor).toBeLessThanOrEqual(60);
    // Dix connexions par jour : il reste presque toujours un chantier à lancer, tant que tout
    // n'est pas au rang 20. Une fois tout bâti, la fin de saison prend le relais (ADR 0109).
    const building = report.days.filter((day) => day.organellesMaxed < APEX_ORGANELLES.length);
    const idle = building.reduce((sum, day) => sum + day.sessionsWithNothingToBuild, 0);
    expect(idle).toBeLessThanOrEqual(25);
  });

  it("il a tous ses organites au rang 20 au jour 23, à un jour près (ADR 0141, ADR 0145)", () => {
    // Jour 26 avec l'ADR 0108 ; jour 19 après la fusion des coffres (ADR 0139) et de l'ADR 0141 ;
    // jour 22 (graine 7) avec les recherches à vingt niveaux qui absorbent ce que donnent les coffres
    // (ADR 0145 ; 22 à 24 dans neuf mondes). Le propriétaire, le 19/12/2026 : « Je veux que le jeu
    // finisse en 27 jours et las 23. »
    const done = allMaxed(report);
    expect(done).toBeGreaterThanOrEqual(22);
    expect(done).toBeLessThanOrEqual(24);
  });

  it("il prend pied sur la terre ferme avant la fin, dans les places hautes (ADR 0108, 12A)", () => {
    // Tout au rang 20 au jour 22, sortie des eaux en 24 heures : l'APEX au jour 23 (ADR 0145).
    expect(report.milestones["sortie des eaux"]).toBeLessThanOrEqual(27);
    // Les organismes simulés ne sortent pas avant les meilleurs joueurs : il garde un vrai coffre.
    expect(apexPlace).toBeGreaterThanOrEqual(1);
    expect(apexPlace).toBeLessThanOrEqual(50);
  });

  it("il n'est pas premier d'office : il tient le haut du classement, et rarement la tête", () => {
    const ranked = report.days.filter((day) => day.day >= 9);
    // Dans les 15 % les plus puissants (la ligue des Chasseurs ou mieux) presque chaque jour…
    const high = ranked.filter((day) => day.rank >= 1 && day.rank <= 75).length;
    expect(high).toBeGreaterThanOrEqual(ranked.length - 3);
    // … mais premier quelques jours au plus : les plus ambitieux de l'océan vont plus vite.
    expect(ranked.filter((day) => day.rank === 1).length).toBeLessThanOrEqual(4);
  });

  it("il exprime les quinze évolutions, la moins avancée d'abord (sans tirage, RJ-03)", () => {
    // Dans le monde 27, le tirage de saison endormait Nage rapide, Sobriété et Enzymes.
    expect(Math.min(...finalLevels)).toBeGreaterThan(0);
    expect(Math.max(...finalLevels) - Math.min(...finalLevels)).toBeLessThanOrEqual(1);
  });

  it("à partir du jour 10, sa réserve n'est presque jamais pleine quand il se connecte (ADR 0080)", () => {
    // Avant RA-03 : pleine à 177 connexions sur 180 ; après : 1 sur 180. Mesurée sur une seule
    // graine, cette part passait d'un côté à l'autre du seuil à la moindre retouche (18, puis 26
    // sur 180 dans le monde 27 après la courbe des évolutions, 0 à 47 selon le monde). Elle se
    // mesure ici dans le monde médian des neuf mondes mesurés (graine 3, monde 33 : 5 sur 180), et
    // la médiane des huit mondes de `packages/bots/mondes` est vérifiée en CI, avec le même
    // seuil (ADR 0145).
    const openedFull = watch.opened;
    expect(openedFull.length).toBeGreaterThan(150);
    const full = openedFull.filter(Boolean).length;
    expect(full * 100).toBeLessThanOrEqual(openedFull.length * 10);
  });

  it("il finit la saison avec un héros monté par ses combats, loin du plus haut niveau (ADR 0173)", () => {
    expect(heroesAtEnd.every((hero) => hero !== null)).toBe(true);
    expect(leaderLevel).toBeGreaterThan(3);
    expect(leaderLevel).toBeLessThan(HEROES.maxLevel / 2);
  });

  it("une saison ne paie jamais cinq étoiles à tous les héros, ni en essences ni en ambre (ADR 0173)", () => {
    expect(heroStars.possible).toBeGreaterThan(HEROES.maxStars);
    expect(heroStars.possible).toBeLessThanOrEqual(38);
    expect(heroStars.full).toBeLessThan(HERO_IDS.length / 2);
    const all = HERO_IDS.reduce((sum, hero) => sum + amberForStars(hero, HEROES.maxStars), 0);
    expect(heroStars.amberEarned).toBeGreaterThan(amberForStars("heros-limule", HEROES.maxStars));
    expect(heroStars.amberEarned).toBeLessThan(all / 4);
  });

  it("il gagne les coffres du Noyau et plusieurs Légendaires garantis (ADR 0139)", () => {
    // Mesuré le 19/12/2026 : 311 coffres sur la saison (109 avant les coffres du Noyau), dont 200
    // pour les 20 niveaux que gagne son Noyau (du 1 au 21 de la terre ferme). Le garanti vient
    // tous les 50 coffres ordinaires.
    const nucleus = nucleusHeroChests(BALANCE.higherRanks.maxLevel);
    expect(heroChestsEarned).toBeGreaterThan(HEROES.arrivalChests + nucleus);
    const farmer = HEROES.arrivalChests + HUMAN_TEN_A_DAY.days * ALL_TASKS_PER_DAY + nucleus;
    expect(leagueHeroChests).toBeGreaterThan(0);
    const firstEveryNight = 23 * 5;
    expect(heroChestsEarned - leagueHeroChests).toBeLessThan(farmer);
    expect(heroChestsEarned).toBeLessThan(farmer + firstEveryNight);
    expect(heroChestsEarned).toBeGreaterThan(
      HEROES.arrivalChests + 5 * HEROES.legendaryGuaranteed.every,
    );
  });

  it("il ne meurt pas de faim et garde une armée", () => {
    for (const day of report.days) expect(day.starved).toBe(0);
    // Une chasse ratée peut coûter cher un jour donné : on regarde la dernière semaine.
    const lastWeek = report.days.slice(-7);
    const troops = lastWeek.reduce((sum, day) => sum + day.troops, 0) / lastWeek.length;
    expect(troops).toBeGreaterThan(50);
  });

  describe("le joueur qui fait tout : ses tâches chaque jour et les coffres du Noyau (ADR 0139)", () => {
    // Le Noyau au rythme de cette saison (monde 27, place 4, graine 7), sans la rejouer.
    const rhythm = farmerSchedule(
      (day) => nucleusByDay[Math.min(day, nucleusByDay.length - 1)] ?? 1,
    );
    const season = seasonHeroes(400, rhythm);
    const ordinary = season.chests - HEROES.arrivalChests;
    const guaranteed = Math.floor(ordinary / HEROES.legendaryGuaranteed.every);

    it("il ouvre 10 coffres d'arrivée, 6 par jour et 10 par niveau du Noyau : 372 sur la saison", () => {
      expect(ALL_TASKS_PER_DAY).toBe(6);
      expect(nucleusByDay.at(-1)).toBe(21);
      expect(season.chests).toBe(
        HEROES.arrivalChests +
          SEASON_DAYS * ALL_TASKS_PER_DAY +
          nucleusHeroChests(BALANCE.higherRanks.maxLevel),
      );
      expect(season.chests).toBe(372);
    });

    it("premier chaque nuit en plus : 487 coffres, neuf garantis, et les essences seules ne suffisent toujours pas (ADR 0250)", () => {
      const top = seasonHeroes(400, {
        ...rhythm,
        chestsBy: (day) => rhythm.chestsBy(day) + 5 * Math.min(23, Math.max(0, day - 4)),
      });
      expect(top.chests).toBe(487);
      expect(top.guaranteedLegendaries + top.guaranteedMythics).toBe(9);
      expect(top.legendaryByEssences).toBeLessThanOrEqual(5);
      expect(top.mythicByEssences).toBe(0);
    });

    it("premier aussi aux trois concours qui servent : 517 coffres, dix garantis (ADR 0259)", () => {
      const { days, topChests } = BALANCE.contest;
      const contests = (day: number) => Math.min(3, Math.floor((day - 1) / days));
      const top = seasonHeroes(400, {
        ...rhythm,
        chestsBy: (day) =>
          rhythm.chestsBy(day) +
          5 * Math.min(23, Math.max(0, day - 4)) +
          (topChests[0] ?? 0) * contests(day),
      });
      expect(top.chests).toBe(517);
      expect(top.guaranteedLegendaries + top.guaranteedMythics).toBe(10);
      expect(top.legendaryByEssences).toBeLessThanOrEqual(5);
      expect(top.mythicByEssences).toBe(0);
    });

    it("un Légendaire ou un Mythique tous les 50 coffres : sept garantis dans la saison", () => {
      // « légendaire assuré au 50 ème », « Tous les 50 » (propriétaire, 19/12/2026).
      expect(guaranteed).toBe(7);
      expect(season.guaranteedLegendaries + season.guaranteedMythics).toBe(guaranteed);
      expect(season.guaranteedMythics).toBeGreaterThan(1);
      expect(season.guaranteedMythics).toBeLessThan(2);
      expect(season.legendaries + season.mythics).toBeGreaterThanOrEqual(guaranteed);
    });

    it("le premier vient dès le jour 1 (les cinq premiers niveaux du Noyau), le premier Mythique vers le jour 7", () => {
      // Mesuré le 19/12/2026 : le Noyau passe du niveau 1 au 6 le premier jour, soit 50 coffres
      // de plus ; le 50e coffre ordinaire s'ouvre le soir même. À revoir si le propriétaire veut
      // garder le Légendaire pour plus tard (ADR 0139, risques).
      expect(season.firstTopDay).toBe(1);
      expect(season.firstMythicDay).toBeGreaterThanOrEqual(4);
      expect(season.firstMythicDay).toBeLessThanOrEqual(10);
    });

    it("les essences seules ne forment presque jamais un Légendaire dans la saison, jamais un Mythique", () => {
      // Mesuré : 0,8 % des joueurs ; le Légendaire le plus avancé finit vers 56 cellules sur 100,
      // le Mythique vers 70 sur 500.
      expect(season.legendaryByEssences).toBeLessThanOrEqual(5);
      expect(season.legendaryByEssencesDay).toBeNull();
      expect(season.mythicByEssences).toBe(0);
      expect(season.mythicByEssencesDay).toBeNull();
      expect(season.legendaryCellsAtEnd).toBeGreaterThan(30);
      expect(season.legendaryCellsAtEnd).toBeLessThan(HEROES.rarities.legendary.cells);
      expect(season.mythicCellsAtEnd).toBeGreaterThan(30);
      expect(season.mythicCellsAtEnd).toBeLessThan(HEROES.rarities.mythic.cells / 2);
    });
  });
});

describe("un joueur qui ne vient plus les trois derniers jours (le profil « absent », R-139)", () => {
  const DAY_MS = 86_400_000;
  const START = 1_800_000_000_000;
  const late: number[] = [];
  const absent = simulateHuman({
    ...HUMAN_ABSENT,
    seed: 7,
    worldSeed: 27,
    slot: 4,
    observe: {
      order(_order, _result, before) {
        if (before.now >= START + 24 * DAY_MS) late.push(before.now);
      },
    },
  });
  const assiduous = simulateHuman({ ...HUMAN_TEN_A_DAY, seed: 7, worldSeed: 27, slot: 4 });

  it("il ne se connecte plus après le jour 24, et la saison va quand même jusqu'au jour 27", () => {
    expect(HUMAN_ABSENT.lastDay).toBe(24);
    expect(late).toEqual([]);
    expect(absent.days).toHaveLength(27);
  });

  it("jusqu'au jour 24, il a joué exactement comme le joueur assidu", () => {
    expect(absent.days.slice(0, 24)).toEqual(assiduous.days.slice(0, 24));
  });

  it("sa partie figée à la fermeture garde la puissance et le rang de la fin du jour 27", () => {
    const last = absent.days[26];
    expect(last?.day).toBe(27);
    expect(absent.closing).toEqual({ power: last?.power, rank: last?.rank });
    const day24 = absent.days[23];
    expect(absent.closing.power).toBeLessThan(day24?.power ?? 0);
    expect(absent.closing.power).toBeLessThan(assiduous.closing.power);
    const assiduousLast = assiduous.days[26];
    expect(assiduous.closing).toEqual({ power: assiduousLast?.power, rank: assiduousLast?.rank });
  });
});

describe("celui qui pille passe devant celui qui ne fait que récolter (ADR 0080)", () => {
  const world = { seed: 7, worldSeed: 27, slot: 4 };
  let raiderPlace = 0;
  const raider = simulateHuman({
    ...HUMAN_TEN_A_DAY,
    ...world,
    raidsPerDay: 6,
    observe: {
      dayEnd(state) {
        raiderPlace = state.apex?.place ?? 0;
      },
    },
  });
  const farmer = simulateHuman({ ...HUMAN_TEN_A_DAY, ...world, raidsPerDay: 0 });

  it("à présence égale, six pillages par jour finissent au moins au même rang qu'aucun", () => {
    expect(raider.closing.rank).toBeLessThanOrEqual(farmer.closing.rank);
  });

  it("le récolteur a tout au rang 20 au jour 25 au plus tôt, après le grand pilleur (ADR 0145)", () => {
    // Le récolteur n'y arrivait jamais ; avec les coffres et les recherches, au jour 25 au plus
    // tôt et après le pilleur (vérifié ; jours 25 à 27 mesurés, sa fin avant la fermeture n'est
    // pas vérifiée) : « 1.2.3.4.5.6. ok pour tes recommandations. »
    // (propriétaire, 21/12/2026, question 2 « Joueur qui ne pille jamais », ADR 0145).
    const farmed = allMaxed(farmer) ?? SEASON_DAYS + 1;
    expect(farmed).toBeGreaterThanOrEqual(25);
    expect(farmed).toBeGreaterThan(allMaxed(raider) ?? SEASON_DAYS);
  });

  it("le grand pilleur prend pied au jour 23 au plus tôt (12A, ADR 0242)", () => {
    expect(raider.milestones["sortie des eaux"]).toBeGreaterThanOrEqual(23);
    expect(raiderPlace).toBeGreaterThanOrEqual(1);
  });
});

describe("le joueur qui vient quatre fois par jour (ADR 0141)", () => {
  const four = simulateHuman({
    days: 27,
    sessionsPerDay: 4,
    sessionMinutes: 5,
    raidsPerDay: 1,
    seed: 7,
    worldSeed: 27,
    slot: 4,
  });

  it("il a tout au rang 20 aux jours 19 à 23 et sort des eaux avant la fermeture (ADR 0141, ADR 0145)", () => {
    // Jours 24 à 26 avec l'ADR 0141 seul. Les coffres (ADR 0139) lui donnent autant d'accélérateurs
    // et de ressources qu'au joueur assidu : jour 21 après la fusion, 20 à 21 dans neuf mondes
    // avec les recherches à vingt niveaux, qu'il paie moins souvent (ADR 0145). Il finit donc
    // avant le joueur assidu, ce que le propriétaire accepte (ADR 0145).
    const done = allMaxed(four);
    // Dès le jour 19 : « Oui j'accepte » (propriétaire, 20/12/2026).
    expect(done).toBeGreaterThanOrEqual(19);
    expect(done).toBeLessThanOrEqual(23);
    expect(four.milestones["sortie des eaux"]).toBeLessThanOrEqual(27);
  });
});

describe("le joueur arrivé en retard (cinq jours joués sur vingt-deux)", () => {
  const orderDays: number[] = [];
  const orderTimes: number[] = [];
  const firstHour: boolean[] = [];
  const late = simulateHuman({
    ...HUMAN_LATE,
    days: 19,
    seed: 7,
    worldSeed: 27,
    slot: 4,
    observe: {
      order(_order, _result, before) {
        orderDays.push(Math.floor((before.now - SEASON_START) / DAY) + 1);
        orderTimes.push(before.now);
        firstHour.push(inFirstHour(before));
      },
    },
  });

  it("il ne vient pas avant le jour 18, puis autant que le joueur assidu", () => {
    expect(HUMAN_LATE.firstDay).toBe(18);
    expect(sessionsOn(HUMAN_LATE, 17)).toBe(0);
    expect(sessionsOn(HUMAN_LATE, 18)).toBe(HUMAN_TEN_A_DAY.sessionsPerDay);
    expect(Math.min(...orderDays)).toBe(18);
  });

  it("il naît à sa première visite, avec son heure d'énergie", () => {
    expect(firstHour[0]).toBe(true);
  });

  it("il n'a pas encore de partie, puis les ouvertures datées déjà passées s'enchaînent", () => {
    expect(late.days[16]?.tier).toBe(0);
    expect(late.days[18]?.tier ?? 0).toBeGreaterThanOrEqual(5);
  });

  it("le jour où il découvre le jeu est le jour 18 : sa première connexion dure trois fois plus", () => {
    expect(discoveryDay(HUMAN_LATE)).toBe(18);
    expect(discoveryDay(HUMAN_TEN_A_DAY)).toBe(1);
    // La première connexion d'un jour commence à 7 h ; la suivante, plus d'une heure et demie après.
    const firstSession = (day: number): number => {
      const opens = SEASON_START + (day - 1) * DAY + 7 * HOUR;
      const times = orderTimes.filter((at) => at >= opens && at < opens + HOUR);
      return Math.max(...times) - Math.min(...times);
    };
    expect(firstSession(18)).toBeGreaterThan(10 * MINUTE);
    expect(firstSession(18)).toBeLessThanOrEqual(15 * MINUTE);
    expect(firstSession(19)).toBeLessThanOrEqual(5 * MINUTE);
  });
});
