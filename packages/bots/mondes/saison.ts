/**
 * Les dates de la saison, rejouées dans plusieurs mondes (ADR 0142, tâche RD-03).
 *
 * `human.test.ts` vérifie ces fourchettes dans un seul monde (graine 7, monde 27), à chaque
 * `pnpm check`. Ici, les mêmes fourchettes tournent dans d'autres mondes, à une réserve près : le
 * présent peut y finir jusqu'au jour 25 (jour 24 dans `human.test.ts`), un monde sur huit au plus
 * (`equilibre.test.ts` ; « D », ADR 0145, complément « le monde 88 »). Une saison entière par
 * rythme et par monde, trop long pour `pnpm check`. La CI les lance dans un travail à part, en
 * même temps que les vérifications (`pnpm test:mondes`).
 *
 * Chaque saison n'est jouée qu'une fois (ADR 0145) : le fichier du monde joue aussi le récolteur,
 * et laisse les mesures d'équilibre de son monde à `equilibre.test.ts`, qui en prend la médiane
 * une fois les huit mondes joués, en parallèle.
 */
import { beforeAll, describe, expect, inject, it } from "vitest";
import {
  allMaxed,
  bestLineageWins,
  closedSeason,
  heroShares,
  reserveWatch,
} from "../src/equilibre";
import type { HeroShares } from "../src/equilibre";
import { HUMAN_TEN_A_DAY } from "../src/profiles";
import { readMeasuresText, writeMeasuresText } from "./mesures.cjs";

declare module "vitest" {
  export interface ProvidedContext {
    /** Le dossier neuf où chaque monde laisse ses mesures (`vitest.mondes.config.ts`). */
    readonly mondesMesures: string;
  }
}

/** Un monde : la graine du joueur, celle de l'océan, et sa place de départ. */
export interface World {
  readonly seed: number;
  readonly worldSeed: number;
  readonly slot: number;
}

/** Les huit mondes, un par fichier `graine-N.test.ts`, et les médianes de `equilibre.test.ts`. */
export const MONDES: readonly World[] = [
  { seed: 1, worldSeed: 11, slot: 3 },
  { seed: 2, worldSeed: 22, slot: 7 },
  { seed: 3, worldSeed: 33, slot: 12 },
  { seed: 4, worldSeed: 44, slot: 20 },
  { seed: 5, worldSeed: 55, slot: 31 },
  { seed: 6, worldSeed: 66, slot: 3 },
  { seed: 7, worldSeed: 77, slot: 10 },
  { seed: 8, worldSeed: 88, slot: 17 },
];

/**
 * Une saison, la partie figée à la fermeture, et la place prise sur la terre ferme à la fin
 * (0 si jamais). `order` regarde chaque ordre, sans rien changer à la partie.
 */
function season(
  world: World,
  rhythm: Partial<typeof HUMAN_TEN_A_DAY>,
  order?: ReturnType<typeof reserveWatch>["order"],
) {
  let place = 0;
  const { report, frozen } = closedSeason({
    ...HUMAN_TEN_A_DAY,
    ...rhythm,
    ...world,
    observe: {
      ...(order === undefined ? {} : { order }),
      dayEnd(state) {
        place = state.apex?.place ?? 0;
      },
    },
  });
  return { report, frozen, place };
}

/** Ce que `equilibre.test.ts` lit d'une saison : son classement, ses dates, ses lignées. */
export interface Measure {
  readonly rank: number;
  readonly power: number;
  /** Le jour où tout est au rang 20 ; `null` si jamais. */
  readonly maxed: number | null;
  /** À armée égale, le plus de rencontres qu'une lignée gagne (ADR 0111). */
  readonly bestLineage: number;
  readonly hero: HeroShares;
}

/** Les mesures d'équilibre d'un monde, pour les médianes des huit (ADR 0145). */
export interface WorldMeasures {
  readonly seed: number;
  /** À chaque connexion du présent à partir du jour 10 : sa réserve était-elle pleine ? */
  readonly opened: readonly boolean[];
  readonly present: Measure;
  readonly raider: Measure;
  readonly farmer: Measure;
}

function measure(played: ReturnType<typeof season>): Measure {
  const closing = played.report.closing;
  return {
    rank: closing.rank,
    power: closing.power,
    maxed: allMaxed(played.report) ?? null,
    bestLineage: bestLineageWins(played.frozen),
    hero: heroShares(played.frozen),
  };
}

const measuresName = (seed: number): string => `graine-${String(seed)}.json`;

/** Les mesures d'un monde, laissées par son fichier `graine-N.test.ts` pendant cette course. */
export function readMeasures(seed: number): WorldMeasures {
  const text = readMeasuresText(inject("mondesMesures"), measuresName(seed));
  if (text === null)
    throw new Error(`le monde de graine ${String(seed)} n'a pas laissé ses mesures`);
  return JSON.parse(text) as WorldMeasures;
}

/**
 * Le plus long qu'un monde peut prendre pour jouer ses quatre saisons : 10 à 25 secondes par
 * saison d'après l'ADR 0142, donc bien moins d'une minute et demie. Les saisons sont un calcul
 * d'un seul tenant, que ce délai n'interrompt pas : une saison trop longue fait échouer le test à
 * la fin de son calcul (vitest compare alors le temps passé au délai) ; une saison qui ne finit
 * jamais est arrêtée par la limite de 15 minutes du travail `mondes` de la CI
 * (`timeout-minutes`, `.github/workflows/ci.yml`), pas par ce délai (ADR 0145).
 */
const WORLD_TIMEOUT_MS = 300_000;

/** Les quatre saisons d'un monde, et ses mesures laissées pour les médianes. */
function playWorld(world: World) {
  const watch = reserveWatch();
  const present = season(world, {}, watch.order);
  const raider = season(world, { raidsPerDay: 6 });
  const four = season(world, { sessionsPerDay: 4, raidsPerDay: 1 });
  const farmer = season(world, { raidsPerDay: 0 });
  // Laissées avant les fourchettes : une date hors de la sienne ne cache pas les médianes.
  const measures: WorldMeasures = {
    seed: world.seed,
    opened: watch.opened,
    present: measure(present),
    raider: measure(raider),
    farmer: measure(farmer),
  };
  writeMeasuresText(inject("mondesMesures"), measuresName(world.seed), JSON.stringify(measures));
  return { present, raider, four };
}

/**
 * Les fourchettes de `human.test.ts`, dans un monde ; le présent jusqu'au jour 25 au lieu de 24
 * (« D », ADR 0145, complément « le monde 88 »), un monde sur huit au plus (`equilibre.test.ts`).
 */
export function seasonDatesIn(world: World): void {
  describe(`le monde ${String(world.worldSeed)} (graine ${String(world.seed)}, place ${String(world.slot)})`, () => {
    let played: ReturnType<typeof playWorld> | null = null;
    const seasons = (): ReturnType<typeof playWorld> => {
      if (played === null) throw new Error("les saisons du monde n'ont pas été jouées");
      return played;
    };
    // Jouées dans un `beforeAll` à délai : une saison trop longue fait échouer le test à la fin de
    // son calcul ; une saison qui ne finit jamais est arrêtée par la limite du travail de la CI.
    beforeAll(() => {
      played = playWorld(world);
    }, WORLD_TIMEOUT_MS);

    it("le présent a tout au rang 20 au jour 23, à un jour près : « Garde le jour 23 » (ADR 0141), le jour 25 au pire", () => {
      const { present } = seasons();
      expect(allMaxed(present.report)).toBeGreaterThanOrEqual(22);
      // Jamais après le jour 25, et un monde sur huit au plus au jour 25 (`equilibre.test.ts`) :
      // « D » (propriétaire, 21/12/2026, ADR 0145, complément « le monde 88 »).
      expect(allMaxed(present.report)).toBeLessThanOrEqual(25);
      expect(present.report.milestones["sortie des eaux"]).toBeLessThanOrEqual(27);
      expect(present.place).toBeGreaterThanOrEqual(1);
      expect(present.place).toBeLessThanOrEqual(50);
    });

    it("le grand pilleur a tout au rang 20 aux jours 21 à 24 (ADR 0145) et sort parmi les dix premiers", () => {
      const { raider } = seasons();
      expect(allMaxed(raider.report)).toBeGreaterThanOrEqual(21);
      // Jusqu'au jour 24 : « Oui j'accepte » (propriétaire, 20/12/2026).
      expect(allMaxed(raider.report)).toBeLessThanOrEqual(24);
      expect(raider.report.milestones["sortie des eaux"]).toBeGreaterThanOrEqual(23);
      expect(raider.report.milestones["sortie des eaux"]).toBeLessThanOrEqual(25);
      expect(raider.place).toBeGreaterThanOrEqual(1);
      expect(raider.place).toBeLessThanOrEqual(10);
    });

    it("le joueur qui vient quatre fois par jour a tout au rang 20 aux jours 19 à 23 (ADR 0145) et sort avant la fermeture", () => {
      const { four } = seasons();
      // Dès le jour 19 : « Oui j'accepte » (propriétaire, 20/12/2026).
      expect(allMaxed(four.report)).toBeGreaterThanOrEqual(19);
      expect(allMaxed(four.report)).toBeLessThanOrEqual(23);
      expect(four.report.milestones["sortie des eaux"]).toBeLessThanOrEqual(27);
    });
  });
}

/** Les fourchettes de `human.test.ts` dans le monde de `MONDES` qui a cette graine. */
export function seasonDatesOf(seed: number): void {
  const world = MONDES.find((entry) => entry.seed === seed);
  if (world === undefined) throw new Error(`aucun monde de graine ${String(seed)}`);
  seasonDatesIn(world);
}
