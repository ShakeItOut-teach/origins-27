/**
 * Les mesures d'équilibre au bord de leur seuil, prises en médiane sur les huit mondes (ADR 0145).
 *
 * `human.test.ts` et `tournoi.test.ts` les prennent dans un seul monde, à chaque `pnpm check`.
 * Sur une seule graine, une retouche minime les faisait passer d'un côté à l'autre du seuil : la
 * réserve pleine du joueur présent valait 0 à 47 connexions sur 180 selon le monde. Ici, la
 * médiane des huit mondes, avec les mêmes seuils. Une saison entière par rythme et par monde :
 * trop long pour `pnpm check`, la CI le lance avec les dates (`pnpm test:mondes`, ADR 0142).
 */
import { APEX_LINEAGES, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { bestLineageWins, closedSeason, median, reserveWatch } from "../src/equilibre";
import { HUMAN_TEN_A_DAY } from "../src/profiles";
import { MONDES, allMaxed } from "./saison";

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
    // Au moins au même rang : quand les deux finissent premiers, le rang sature (six mondes sur
    // huit) et un rang strictement meilleur n'est plus exigé, critère abaissé encore à soumettre
    // au propriétaire (ADR 0145). Devant par la puissance (+25 %).
    const ahead = seasons.map(({ raider, farmer }) =>
      raider.report.closing.rank <= farmer.report.closing.rank ? 1 : 0,
    );
    expect(median(ahead)).toBeGreaterThan(0.5);
    const ratio = seasons.map(
      ({ raider, farmer }) => (raider.report.closing.power * 100) / farmer.report.closing.power,
    );
    expect(median(ratio)).toBeGreaterThan(125);
  });

  it("dans chaque monde, le récolteur a tout au rang 20 au jour 25 au plus tôt, après le grand pilleur", () => {
    // La borne de `human.test.ts`, monde par monde : un monde seul peut tromper (ADR 0142).
    for (const { raider, farmer } of seasons) {
      const farmed = allMaxed(farmer.report) ?? SEASON_DAYS + 1;
      expect(farmed).toBeGreaterThanOrEqual(25);
      expect(farmed).toBeGreaterThan(allMaxed(raider.report) ?? SEASON_DAYS);
    }
  });

  it("à armée égale, aucune lignée ne gagne toutes ses rencontres (ADR 0111)", () => {
    for (const pick of ["raider", "present", "farmer"] as const) {
      const best = seasons.map((season) => bestLineageWins(season[pick].frozen));
      expect(median(best), pick).toBeLessThan(APEX_LINEAGES.length - 1);
    }
  });
});
