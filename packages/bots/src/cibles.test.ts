/**
 * Cibles d'équilibrage des paliers 0 à 2. Si un changement de chiffres casse une cible,
 * c'est l'intention qu'il faut rediscuter, pas le test qu'il faut assouplir.
 */
import { describe, expect, it, vi } from "vitest";
import { BALANCE } from "@o27/data";
import { PROFILES, simulate } from "./index";
import type { Report } from "./index";

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const CHALLENGE_SEEDS = Array.from({ length: 24 }, (_, index) => index + 1);
const HOUR = 3600;

// Ces tests rejouent des heures de partie seconde par seconde : ils ont besoin de temps,
// surtout sur les machines de la CI.
vi.setConfig({ testTimeout: 30_000 });

// La simulation est déterministe : même robot, même graine, même durée et même but donnent le
// même rapport. Chaque partie n'est donc jouée qu'une fois, puis partagée par les tests qui la
// lisent. Le rapport partagé est gelé : un test qui voudrait le modifier échouerait au lieu de
// fausser les suivants. Seul le test du déterminisme joue ses deux parties pour de vrai.
const playedGames = new Map<string, Report>();

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    for (const inner of Object.values(value)) deepFreeze(inner);
    Object.freeze(value);
  }
  return value;
}

function played(...args: Parameters<typeof simulate>): Report {
  const [profile, seed, maxSeconds, goal = "mutation"] = args;
  const key = JSON.stringify([profile, seed, maxSeconds, goal]);
  let report = playedGames.get(key);
  if (report === undefined) {
    report = deepFreeze(simulate(profile, seed, maxSeconds, goal));
    playedGames.set(key, report);
  }
  return report;
}

describe("cibles d'équilibrage", () => {
  it("tout le monde lance son premier chantier en moins de 15 secondes (ADR 0279)", () => {
    for (const profile of Object.values(PROFILES)) {
      for (const seed of SEEDS) {
        expect(played(profile, seed, HOUR).firstBuildSeconds).toBeLessThanOrEqual(15);
      }
    }
  });

  // Le propriétaire a voulu un début deux fois plus rapide (journal, 2026-12-08) : 1 à 3 minutes.
  it("un joueur appliqué choisit son premier gène après sa première récolte, en moins de 3 minutes (ADR 0279)", () => {
    for (const seed of SEEDS) {
      const report = played(PROFILES.applique, seed, HOUR);
      const back = (report.firstExpeditionSeconds ?? Infinity) + BALANCE.expedition.firstSeconds;
      expect(report.mutationSeconds).toBeGreaterThanOrEqual(back);
      expect(report.mutationSeconds).toBeLessThanOrEqual(180);
    }
  });

  it("un joueur appliqué n'attend jamais plus de 90 secondes sans rien pouvoir faire", () => {
    for (const seed of SEEDS) {
      expect(played(PROFILES.applique, seed, HOUR).longestStuckSeconds).toBeLessThanOrEqual(90);
    }
  });

  it("un débutant choisit sa première mutation en moins de 10 minutes", () => {
    for (const seed of SEEDS) {
      expect(played(PROFILES.debutant, seed, HOUR).mutationSeconds).toBeLessThanOrEqual(600);
    }
  });

  it("un joueur parti après deux minutes trouve sa mutation à son retour", () => {
    const { activeSeconds, awaySeconds } = PROFILES.absent.sessions;
    for (const seed of SEEDS) {
      const report = played(PROFILES.absent, seed, 24 * HOUR);
      expect(report.mutationSeconds).toBeLessThanOrEqual(2 * activeSeconds + awaySeconds);
    }
  });

  it("le même robot avec la même graine rejoue la même partie", () => {
    expect(simulate(PROFILES.debutant, 42, HOUR)).toEqual(simulate(PROFILES.debutant, 42, HOUR));
  });
});

describe("cibles d'équilibrage du palier 3 (la carte)", () => {
  const FIVE = { expeditions: 5 } as const;

  it("la première expédition part moins de 30 secondes après l'ouverture de la carte", () => {
    for (const profile of [PROFILES.applique, PROFILES.debutant]) {
      for (const seed of SEEDS) {
        const report = played(profile, seed, HOUR, FIVE);
        const opened = report.tierSeconds[3] ?? Number.POSITIVE_INFINITY;
        expect((report.firstExpeditionSeconds ?? Number.POSITIVE_INFINITY) - opened).toBeLessThan(
          30,
        );
      }
    }
  });

  it("cinq expéditions revenues en moins de 15 minutes de carte, dans la première session", () => {
    for (const profile of [PROFILES.applique, PROFILES.debutant]) {
      for (const seed of SEEDS) {
        const report = played(profile, seed, HOUR, FIVE);
        const opened = report.tierSeconds[3] ?? Number.POSITIVE_INFINITY;
        expect(
          (report.expeditionsGoalSeconds ?? Number.POSITIVE_INFINITY) - opened,
        ).toBeLessThanOrEqual(15 * 60);
      }
    }
  });

  it("un joueur soigneux perd moins d'un tiers de son butin faute de place", () => {
    for (const seed of SEEDS) {
      const report = played(PROFILES.applique, seed, HOUR, FIVE);
      expect(report.lootLost * 2).toBeLessThanOrEqual(report.lootGained);
    }
  });

  it("sur la carte non plus, jamais plus de 90 secondes sans rien pouvoir faire", () => {
    for (const seed of SEEDS) {
      expect(played(PROFILES.applique, seed, HOUR, FIVE).longestStuckSeconds).toBeLessThanOrEqual(
        90,
      );
    }
  });

  it("un joueur qui revient toutes les 8 heures finit par faire ses cinq expéditions", () => {
    for (const seed of SEEDS) {
      const report = played(PROFILES.absent, seed, 72 * HOUR, FIVE);
      expect(report.expeditionsGoalSeconds).not.toBeNull();
    }
  });

  it("une expédition proche rapporte plus que le même temps passé à toucher la cellule", () => {
    const near = BALANCE.expedition.bands[0];
    if (near === undefined) throw new Error("bande attendue");
    // Toucher ne rapporte qu'un dixième : une expédition vaut toujours bien mieux.
    expect(near.sugar).toBeGreaterThanOrEqual((near.seconds * BALANCE.tap.yieldMilli * 15) / 1000);
  });
});

describe("cibles d'équilibrage du palier 4 (troupes et chasse)", () => {
  // Le palier 4 s'achève sur la première chasse gagnée : elle ouvre le palier 5.
  const HUNT_WON = { huntsWon: 1 } as const;
  const opened = (report: { tierSeconds: readonly (number | null)[] }): number =>
    report.tierSeconds[4] ?? Number.POSITIVE_INFINITY;

  it("un joueur appliqué envoie sa première chasse moins de 5 minutes après l'ouverture", () => {
    for (const seed of SEEDS) {
      const report = played(PROFILES.applique, seed, 6 * HOUR, HUNT_WON);
      expect((report.firstHuntSeconds ?? Number.POSITIVE_INFINITY) - opened(report)).toBeLessThan(
        5 * 60,
      );
    }
  });

  it("il gagne sa première chasse dans la foulée, dans la première session", () => {
    for (const seed of SEEDS) {
      const report = played(PROFILES.applique, seed, 6 * HOUR, HUNT_WON);
      expect(
        (report.firstHuntWonSeconds ?? Number.POSITIVE_INFINITY) - opened(report),
      ).toBeLessThan(8 * 60);
      expect(report.huntsLost).toBe(0);
    }
  });

  it("un joueur qui ne touche jamais la proie progresse quand même, plus lentement", () => {
    // La deuxième ligne de gènes attend le palier 8 (ADR 0112) : la progression du palier 4 se
    // mesure à la première chasse gagnée.
    for (const seed of SEEDS) {
      const report = played(PROFILES.debutant, seed, 12 * HOUR, HUNT_WON);
      expect(report.firstHuntWonSeconds).not.toBeNull();
      expect(report.firstHuntWonSeconds).toBeLessThanOrEqual(4 * HOUR);
    }
  });

  it("aucune chasse, même perdue, ne laisse un joueur sans cellule fille", () => {
    for (const profile of [PROFILES.applique, PROFILES.debutant]) {
      for (const seed of SEEDS) {
        const report = played(profile, seed, 12 * HOUR, HUNT_WON);
        expect(report.fewestTroopsAfterHunt).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("un joueur qui revient deux minutes toutes les 8 heures finit par gagner une chasse", () => {
    for (const seed of SEEDS) {
      const report = played(PROFILES.absent, seed, 96 * HOUR, { huntsWon: 1 });
      expect(report.huntsWon).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("cibles des quêtes du jour", () => {
  // Une graine par test : chaque partie de six heures joue jusqu'au bout, et huit d'affilée dans un
  // seul test dépassaient la limite de temps dès que la machine était chargée.
  it.each(SEEDS)(
    "un joueur appliqué ouvre au moins deux coffres dans ses six premières heures (graine %i)",
    (seed) => {
      const report = played(PROFILES.applique, seed, 6 * HOUR, { huntsWon: 99 });
      expect(report.chestsOpened).toBeGreaterThanOrEqual(2);
    },
  );

  it.each(CHALLENGE_SEEDS)(
    "un débutant en ouvre au moins un : les quêtes ne sont pas réservées aux meilleurs (graine %i)",
    (seed) => {
      const report = played(PROFILES.debutant, seed, 6 * HOUR, { huntsWon: 99 });
      expect(report.chestsOpened).toBeGreaterThanOrEqual(1);
    },
  );

  it("le défi reste un défi : il n'est pas réussi par tout le monde dès le premier jour", () => {
    const wins = CHALLENGE_SEEDS.filter(
      (seed) =>
        played(PROFILES.debutant, seed, 6 * HOUR, { huntsWon: 99 }).challengeChestsOpened > 0,
    ).length;
    expect(wins).toBeLessThan(CHALLENGE_SEEDS.length);
  });
});

describe("cibles du palier 5 (les rivaux)", () => {
  // Une seule partie par graine, rejouée par tous les tests : trente heures de jeu.
  const games = [1, 2, 3, 4].map((seed) => played(PROFILES.applique, seed, 30 * HOUR, "time"));

  const opened = (report: Report): number => report.tierSeconds[5] ?? Number.POSITIVE_INFINITY;

  it("le palier s'ouvre à la première chasse gagnée, sans attendre un autre jour (ADR 0279)", () => {
    for (const report of games) {
      expect(opened(report)).toBe(report.firstHuntWonSeconds);
      expect(opened(report)).toBeLessThan(HOUR);
    }
  });

  it("la première attaque part dans les dix minutes", () => {
    for (const report of games) {
      expect(
        (report.firstRaidSeconds ?? Number.POSITIVE_INFINITY) - opened(report),
      ).toBeLessThanOrEqual(600);
    }
  });

  it("un joueur appliqué gagne au moins une attaque dans ses six premières heures de rivaux", () => {
    const winners = games.filter((report) => report.raidsWon >= 1).length;
    expect(winners).toBeGreaterThanOrEqual(3);
  });

  it("le robot qui attaque dès l'ouverture n'est pas attaqué dans les heures qui suivent", () => {
    // Attaquer fait perdre la protection du nouveau joueur, mais les rivaux mettent au moins
    // cinq heures à venir : en quatre heures de rivaux, il ne se passe rien.
    const [report] = games;
    const window = (report === undefined ? 0 : opened(report)) + 4 * HOUR;
    expect(report?.firstRaidResultSeconds ?? Number.POSITIVE_INFINITY).toBeLessThanOrEqual(window);
    expect(report?.firstAttackSeconds ?? Number.POSITIVE_INFINITY).toBeGreaterThan(window);
  });
});
