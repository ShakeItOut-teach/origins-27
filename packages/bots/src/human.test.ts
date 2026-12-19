import { APEX_ORGANELLES, capacity } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { EVOLUTION_IDS, OrderSchema } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { simulateHuman } from "./human";
import { HUMAN_ABSENT, HUMAN_LATE, HUMAN_TEN_A_DAY, discoveryDay, sessionsOn } from "./profiles";

vi.setConfig({ testTimeout: 60_000 });

const SEASON_START = 1_800_000_000_000;
const DAY = 86_400_000;
const HOUR = 3_600_000;
const MINUTE = 60_000;

/** La réserve est pleine : le sucre ou les briques à 95 % ou plus. */
function storeFull(state: PlayerState): boolean {
  return (["sugar", "bricks"] as const).some(
    (id) => state.resources[id] * 100 >= capacity(state, id) * 95,
  );
}

describe("une saison au rythme humain (dix connexions par jour)", () => {
  const refusedBySchema: string[] = [];
  let finalLevels: number[] = [];
  /** Sa place sur la terre ferme ; 0 tant qu'il n'y a pas pris pied. */
  let apexPlace = 0;
  /** À l'ouverture de chaque connexion à partir du jour 10 : la réserve était-elle pleine ? */
  const openedFull: boolean[] = [];
  /** Les deux places des héros, et un héros déjà monté, à la fin du dernier jour (ADR 0135). */
  let heroesAtEnd: readonly (string | null)[] = [null, null];
  let amberLevels = false;
  let lastOrderAt = 0;
  const report = simulateHuman({
    ...HUMAN_TEN_A_DAY,
    seed: 7,
    worldSeed: 27,
    slot: 4,
    observe: {
      order(order, _result, before) {
        if (!OrderSchema.safeParse(order).success) refusedBySchema.push(JSON.stringify(order));
        // Une nouvelle connexion : plus de vingt minutes depuis le dernier ordre tenté.
        const opening = before.now - lastOrderAt > 20 * 60_000;
        if (opening && before.now >= SEASON_START + 9 * DAY) openedFull.push(storeFull(before));
        lastOrderAt = before.now;
      },
      dayEnd(state) {
        finalLevels = EVOLUTION_IDS.map((id) => state.evolutions[id]);
        apexPlace = state.apex?.place ?? 0;
        heroesAtEnd = [state.heroes.offense, state.heroes.defense];
        amberLevels = Object.values(state.heroes.owned).some((hero) => hero.level > 1);
      },
    },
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

  it("il n'est presque jamais à court au point de ne rien pouvoir lancer, ni sans rien à bâtir", () => {
    const poor = report.days.reduce((sum, day) => sum + day.sessionsTooPoor, 0);
    expect(poor).toBeLessThanOrEqual(3);
    // Dix connexions par jour : il reste presque toujours un chantier à lancer, tant que tout
    // n'est pas au rang 20. Une fois tout bâti, la fin de saison prend le relais (ADR 0109).
    const building = report.days.filter((day) => day.organellesMaxed < APEX_ORGANELLES.length);
    const idle = building.reduce((sum, day) => sum + day.sessionsWithNothingToBuild, 0);
    expect(idle).toBeLessThanOrEqual(25);
  });

  it("il a tous ses organites au rang 20 au jour 23, à un jour près : « Garde le jour 23 » (ADR 0141)", () => {
    // Le choix du propriétaire, le 19/12/2026 : « Garde le jour 23 ». Jours 26 à 27 avec les
    // chiffres d'avant l'ADR 0141 : les rangs 6 à 12 à +65 %, la réserve de départ, Enzymes et
    // Sobriété font gagner trois jours.
    const done = report.days.find((day) => day.organellesMaxed === APEX_ORGANELLES.length);
    expect(done?.day).toBeGreaterThanOrEqual(22);
    expect(done?.day).toBeLessThanOrEqual(24);
  });

  it("il prend pied sur la terre ferme avant la fin, dans les places hautes (ADR 0108, 12A)", () => {
    // Tout au rang 20 au jour 23, sortie des eaux en 24 heures : l'APEX vers le jour 25
    // (ADR 0141), et au plus tard à la fermeture.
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
    expect(ranked.filter((day) => day.rank === 1).length).toBeLessThanOrEqual(3);
  });

  it("il exprime les douze évolutions, la moins avancée d'abord (sans tirage, RJ-03)", () => {
    // Dans le monde 27, le tirage de saison endormait Nage rapide, Sobriété et Enzymes.
    expect(Math.min(...finalLevels)).toBeGreaterThan(0);
    expect(Math.max(...finalLevels) - Math.min(...finalLevels)).toBeLessThanOrEqual(1);
  });

  it("à partir du jour 10, sa réserve n'est presque jamais pleine quand il se connecte (ADR 0080)", () => {
    // Avant RA-03 : pleine à 177 connexions sur 180 ; après : 1 sur 180.
    expect(openedFull.length).toBeGreaterThan(150);
    const full = openedFull.filter(Boolean).length;
    expect(full * 100).toBeLessThanOrEqual(openedFull.length * 10);
  });

  it("il finit la saison avec un héros en place, monté par l'ambre (ADR 0135)", () => {
    expect(heroesAtEnd.some((hero) => hero !== null)).toBe(true);
    expect(amberLevels).toBe(true);
  });

  it("il ne meurt pas de faim et garde une armée", () => {
    for (const day of report.days) expect(day.starved).toBe(0);
    // Une chasse ratée peut coûter cher un jour donné : on regarde la dernière semaine.
    const lastWeek = report.days.slice(-7);
    const troops = lastWeek.reduce((sum, day) => sum + day.troops, 0) / lastWeek.length;
    expect(troops).toBeGreaterThan(50);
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

  it("à présence égale, six pillages par jour finissent devant aucun", () => {
    expect(raider.closing.rank).toBeLessThan(farmer.closing.rank);
    // Avant RA-03 : 8 % de puissance de plus que le récolteur ; après : 36 %.
    expect(raider.closing.power * 100).toBeGreaterThan(farmer.closing.power * 125);
  });

  it("le pilleur a tout au rang 20 au jour 22, à un jour près, un jour avant le présent (ADR 0141)", () => {
    const done = (days: typeof raider.days) =>
      days.find((day) => day.organellesMaxed === APEX_ORGANELLES.length)?.day;
    // Le présent au jour 23 (« Garde le jour 23 », décision du propriétaire du 19/12/2026), le
    // grand pilleur un jour avant. Jours 24 à 26 de l'ADR 0108 jusqu'à l'ADR 0141.
    expect(done(raider.days)).toBeGreaterThanOrEqual(21);
    expect(done(raider.days)).toBeLessThanOrEqual(23);
    expect(done(farmer.days)).toBeUndefined();
  });

  it("le grand pilleur prend pied vers le jour 24, parmi les dix premiers arrivés (12A, ADR 0141)", () => {
    // Ses mots : « Et les récompenses des premiers arrivés à l'avoir. » Jours 25 et 26 avant
    // l'ADR 0141.
    expect(raider.milestones["sortie des eaux"]).toBeGreaterThanOrEqual(23);
    expect(raider.milestones["sortie des eaux"]).toBeLessThanOrEqual(25);
    expect(raiderPlace).toBeGreaterThanOrEqual(1);
    expect(raiderPlace).toBeLessThanOrEqual(10);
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

  it("il a tout au rang 20 et sort des eaux avant la fermeture, après le joueur assidu", () => {
    const done = four.days.find((day) => day.organellesMaxed === APEX_ORGANELLES.length)?.day;
    expect(done).toBeGreaterThanOrEqual(24);
    expect(done).toBeLessThanOrEqual(26);
    expect(four.milestones["sortie des eaux"]).toBeLessThanOrEqual(27);
  });
});

describe("le joueur arrivé en retard (cinq jours joués sur vingt-deux)", () => {
  const orderDays: number[] = [];
  const orderTimes: number[] = [];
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
      },
    },
  });

  it("il ne vient pas avant le jour 18, puis autant que le joueur assidu", () => {
    expect(HUMAN_LATE.firstDay).toBe(18);
    expect(sessionsOn(HUMAN_LATE, 17)).toBe(0);
    expect(sessionsOn(HUMAN_LATE, 18)).toBe(HUMAN_TEN_A_DAY.sessionsPerDay);
    expect(Math.min(...orderDays)).toBe(18);
  });

  it("sa partie attend sans lui, puis les ouvertures datées déjà passées s'enchaînent", () => {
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
