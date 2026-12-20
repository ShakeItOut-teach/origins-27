/**
 * Les mesures d'équilibre au bord de leur seuil, prises en médiane sur les huit mondes (ADR 0145).
 *
 * `human.test.ts` et `tournoi.test.ts` les prennent dans un seul monde, à chaque `pnpm check`.
 * Sur une seule graine, une retouche minime les faisait passer d'un côté à l'autre du seuil : la
 * réserve pleine du joueur présent valait 0 à 47 connexions sur 180 selon le monde. Ici, la
 * médiane des huit mondes, avec les mêmes seuils. Une saison entière par rythme et par monde :
 * trop long pour `pnpm check`, la CI le lance avec les dates (`pnpm test:mondes`, ADR 0142).
 */
import { APEX_LINEAGES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { bestLineageWins, closedSeason, median, raiderAhead, reserveWatch } from "../src/equilibre";
import { HUMAN_TEN_A_DAY } from "../src/profiles";
import { MONDES } from "./saison";

const seasons = MONDES.map((world) => {
  const watch = reserveWatch();
  const present = closedSeason({ ...HUMAN_TEN_A_DAY, ...world, observe: { order: watch.order } });
  const raider = closedSeason({ ...HUMAN_TEN_A_DAY, ...world, raidsPerDay: 6 });
  const farmer = closedSeason({ ...HUMAN_TEN_A_DAY, ...world, raidsPerDay: 0 });
  return { opened: watch.opened, present, raider, farmer };
});

describe("l'équilibre en médiane sur les huit mondes (ADR 0145)", () => {
  it("à partir du jour 10, la réserve du présent n'est presque jamais pleine quand il se connecte (ADR 0080)", () => {
    for (const { opened } of seasons) expect(opened.length).toBeGreaterThan(150);
    const shares = seasons.map(
      ({ opened }) => (opened.filter(Boolean).length * 100) / opened.length,
    );
    expect(median(shares)).toBeLessThanOrEqual(10);
  });

  it("à présence égale, six pillages par jour finissent devant aucun (ADR 0080)", () => {
    // Devant au rang ; à rang égal, devant par la puissance (+25 %) : quand les deux finissent
    // premiers, le rang sature et ne départage plus rien (six mondes sur huit, ADR 0145).
    const ahead = seasons.map(({ raider, farmer }) =>
      raiderAhead(raider.report.closing, farmer.report.closing) ? 1 : 0,
    );
    expect(median(ahead)).toBeGreaterThan(0.5);
    const ratio = seasons.map(
      ({ raider, farmer }) => (raider.report.closing.power * 100) / farmer.report.closing.power,
    );
    expect(median(ratio)).toBeGreaterThan(125);
  });

  it("à armée égale, aucune lignée ne gagne toutes ses rencontres (ADR 0111)", () => {
    for (const pick of ["raider", "present", "farmer"] as const) {
      const best = seasons.map((season) => bestLineageWins(season[pick].frozen));
      expect(median(best), pick).toBeLessThan(APEX_LINEAGES.length - 1);
    }
  });
});
