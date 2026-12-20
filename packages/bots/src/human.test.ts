import { APEX_ORGANELLES } from "@o27/core";
import { BALANCE, EVOLUTION_IDS, HEROES, OrderSchema, SEASON_DAYS } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { raiderAhead, reserveWatch } from "./equilibre";
import { ALL_TASKS_PER_DAY } from "./hero-chances";
import { simulateHuman } from "./human";
import { HUMAN_ABSENT, HUMAN_LATE, HUMAN_TEN_A_DAY, discoveryDay, sessionsOn } from "./profiles";

vi.setConfig({ testTimeout: 60_000 });

const SEASON_START = 1_800_000_000_000;
const DAY = 86_400_000;
const HOUR = 3_600_000;
const MINUTE = 60_000;

describe("une saison au rythme humain (dix connexions par jour)", () => {
  const refusedBySchema: string[] = [];
  let finalLevels: number[] = [];
  /** Sa place sur la terre ferme ; 0 tant qu'il n'y a pas pris pied. */
  let apexPlace = 0;
  /** Les deux places des héros, et un héros déjà monté, à la fin du dernier jour (ADR 0135). */
  let heroesAtEnd: readonly (string | null)[] = [null, null];
  let amberLevels = false;
  /** Les coffres de héros gagnés sur la saison, d'arrivée compris. */
  let heroChestsEarned = 0;
  const report = simulateHuman({
    ...HUMAN_TEN_A_DAY,
    seed: 7,
    worldSeed: 27,
    slot: 4,
    observe: {
      order(order) {
        if (!OrderSchema.safeParse(order).success) refusedBySchema.push(JSON.stringify(order));
      },
      dayEnd(state) {
        finalLevels = EVOLUTION_IDS.map((id) => state.evolutions[id]);
        apexPlace = state.apex?.place ?? 0;
        heroesAtEnd = [state.heroes.offense, state.heroes.defense];
        amberLevels = Object.values(state.heroes.owned).some((hero) => hero.level > 1);
        heroChestsEarned = state.heroes.opened + state.heroes.chests;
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

  it("il est rarement à court au point de ne rien pouvoir lancer, et presque jamais sans rien à bâtir", () => {
    // Les accélérateurs des coffres (ADR 0139, de 1 h à 10 h selon le rang) finissent les chantiers
    // plus vite que la récolte ne les paie : 3 connexions à court sur 270 avant, 33 après (graine
    // 7 ; 48 avec la graine 1). Depuis l'ADR 0145, les recherches à vingt niveaux sont le grand
    // poste de dépense voulu par le propriétaire (« ça fera utiliser des ressources ») : il y a
    // presque toujours un niveau de plus à payer, et 54 connexions sur 270 le trouvent à court
    // (25 à 54 dans neuf mondes), le plus souvent pour une évolution, avec un chantier en cours.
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
    const done = report.days.find((day) => day.organellesMaxed === APEX_ORGANELLES.length);
    expect(done?.day).toBeGreaterThanOrEqual(22);
    expect(done?.day).toBeLessThanOrEqual(24);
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
    expect(ranked.filter((day) => day.rank === 1).length).toBeLessThanOrEqual(3);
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
    const watch = reserveWatch();
    simulateHuman({
      ...HUMAN_TEN_A_DAY,
      seed: 3,
      worldSeed: 33,
      slot: 12,
      observe: { order: watch.order },
    });
    const openedFull = watch.opened;
    expect(openedFull.length).toBeGreaterThan(150);
    const full = openedFull.filter(Boolean).length;
    expect(full * 100).toBeLessThanOrEqual(openedFull.length * 10);
  });

  it("il finit la saison avec un héros en place, monté par l'ambre (ADR 0135)", () => {
    expect(heroesAtEnd.some((hero) => hero !== null)).toBe(true);
    expect(amberLevels).toBe(true);
  });

  it("il gagne les coffres du Noyau et plusieurs Légendaires garantis (ADR 0139)", () => {
    // Mesuré le 19/12/2026 : 311 coffres sur la saison (109 avant les coffres du Noyau), dont 200
    // pour les 20 niveaux que gagne son Noyau (jusqu'au 21 de la terre ferme). Le garanti vient tous
    // les 50 coffres ordinaires.
    const nucleus = (BALANCE.higherRanks.maxLevel - 1) * HEROES.nucleusChests;
    expect(heroChestsEarned).toBeGreaterThan(HEROES.arrivalChests + nucleus);
    // Moins que celui qui fait toutes ses tâches chaque jour, et au moins cinq garantis.
    const farmer = HEROES.arrivalChests + 27 * ALL_TASKS_PER_DAY + nucleus;
    expect(heroChestsEarned).toBeLessThan(farmer);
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
    // Devant au rang ; à rang égal (le rang sature quand les deux finissent premiers), devant
    // par la puissance, avec le seuil ci-dessous (ADR 0145).
    expect(raiderAhead(raider.closing, farmer.closing)).toBe(true);
    // Avant RA-03 : 8 % de puissance de plus que le récolteur ; après : 36 %.
    expect(raider.closing.power * 100).toBeGreaterThan(farmer.closing.power * 125);
  });

  it("le pilleur a tout au rang 20 aux jours 21 à 24 (ADR 0145), le récolteur après lui", () => {
    const done = (days: typeof raider.days) =>
      days.find((day) => day.organellesMaxed === APEX_ORGANELLES.length)?.day;
    // Jours 24 (graines 7 et 1) avant les accélérateurs des coffres, 18 après la fusion de
    // l'ADR 0141 ; 24 et 22 avec les recherches à vingt niveaux (22 à 24 dans neuf mondes) : son
    // butin paie d'abord son armée, puis plus de recherches que le présent (ADR 0145). « tant
    // mieux pour les super actifs pilleurs » (propriétaire, 19/12/2026).
    expect(done(raider.days)).toBeGreaterThanOrEqual(21);
    // Jusqu'au jour 24 : « Oui j'accepte » (propriétaire, 20/12/2026).
    expect(done(raider.days)).toBeLessThanOrEqual(24);
    // Le récolteur n'y arrivait jamais ; avec les coffres et les recherches, aux jours 25 et 26
    // (ou jamais), toujours après le pilleur.
    const farmed = done(farmer.days) ?? SEASON_DAYS + 1;
    expect(farmed).toBeGreaterThanOrEqual(25);
    expect(farmed).toBeGreaterThan(done(raider.days) ?? SEASON_DAYS);
  });

  it("le grand pilleur prend pied vers le jour 24, parmi les dix premiers arrivés (12A)", () => {
    // Ses mots : « Et les récompenses des premiers arrivés à l'avoir. » Jour 25 avant les
    // accélérateurs des coffres, 19 après la fusion de l'ADR 0141, 23 à 25 dans neuf mondes avec
    // les recherches à vingt niveaux (ADR 0145).
    expect(raider.milestones["sortie des eaux"]).toBeGreaterThanOrEqual(22);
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

  it("il a tout au rang 20 aux jours 19 à 23 et sort des eaux avant la fermeture (ADR 0141, ADR 0145)", () => {
    // Jours 24 à 26 avec l'ADR 0141 seul. Les coffres (ADR 0139) lui donnent autant d'accélérateurs
    // et de ressources qu'au joueur assidu : jour 21 après la fusion, 20 à 21 dans neuf mondes
    // avec les recherches à vingt niveaux, qu'il paie moins souvent (ADR 0145). Il finit donc
    // avant le joueur assidu, ce que le propriétaire accepte (ADR 0145).
    const done = four.days.find((day) => day.organellesMaxed === APEX_ORGANELLES.length)?.day;
    // Dès le jour 19 : « Oui j'accepte » (propriétaire, 20/12/2026).
    expect(done).toBeGreaterThanOrEqual(19);
    expect(done).toBeLessThanOrEqual(23);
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
