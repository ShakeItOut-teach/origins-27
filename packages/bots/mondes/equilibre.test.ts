import { APEX_LINEAGES, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { median } from "../src/equilibre";
import { MONDES, raiderFinishesLate, readMeasures } from "./saison";

const seasons = MONDES.map((world) => readMeasures(world.seed));

describe("l'équilibre en médiane sur les huit mondes (ADR 0145)", () => {
  it("à partir du jour 10, la réserve du présent n'est presque jamais pleine quand il se connecte (ADR 0080)", () => {
    for (const { opened } of seasons) expect(opened.length).toBeGreaterThan(150);
    const shares = seasons.map(
      ({ opened }) => (opened.filter(Boolean).length * 100) / opened.length,
    );
    expect(median(shares)).toBeLessThanOrEqual(10);
  });

  it("le présent a tout au rang 20 au jour 24 au plus tard, sauf dans un monde sur huit au plus, au jour 25", () => {
    const late = seasons.filter(({ present }) => (present.maxed ?? SEASON_DAYS + 1) > 24);
    expect(late.length).toBeLessThanOrEqual(1);
    for (const { present } of late) expect(present.maxed).toBe(25);
  });

  it("le présent a tout au rang 20 au jour 22 au plus tôt, sauf dans un monde sur huit au plus, au jour 21 (ADR 0250)", () => {
    const early = seasons.filter(({ present }) => (present.maxed ?? SEASON_DAYS + 1) < 22);
    expect(early.length).toBeLessThanOrEqual(1);
    for (const { present } of early) expect(present.maxed).toBe(21);
  });

  it("à présence égale, six pillages par jour finissent devant aucun (ADR 0080)", () => {
    // Au moins au même rang : quand les deux finissent premiers, le rang sature (six mondes sur
    // huit) et un rang strictement meilleur n'est plus exigé, avec au moins 25 % de puissance en
    // plus : « 1.2.3.4.5.6. ok pour tes recommandations. » (propriétaire, 21/12/2026, question 3,
    // ADR 0145).
    const ahead = seasons.map(({ raider, farmer }) => (raider.rank <= farmer.rank ? 1 : 0));
    expect(median(ahead)).toBeGreaterThan(0.5);
    const ratio = seasons.map(({ raider, farmer }) => (raider.power * 100) / farmer.power);
    expect(median(ratio)).toBeGreaterThan(125);
  });

  it("le grand pilleur a tout au rang 20 aux jours 21 à 24, et sort des eaux au jour 25 au plus tard (ADR 0219)", () => {
    const never = SEASON_DAYS + 1;
    const maxed = median(seasons.map(({ raider }) => raider.maxed ?? never));
    expect(maxed).toBeGreaterThanOrEqual(21);
    expect(maxed).toBeLessThanOrEqual(24);
    expect(median(seasons.map(({ raider }) => raider.landed ?? never))).toBeLessThanOrEqual(25);
  });

  it("le grand pilleur a tout au rang 20 au jour 24 au plus tard, sauf dans un monde sur huit au plus, au jour 25 (ADR 0240)", () => {
    const late = seasons.filter(({ raider }) => (raider.maxed ?? SEASON_DAYS + 1) > 24);
    expect(late.length).toBeLessThanOrEqual(1);
    for (const { raider } of late) expect(raider.maxed).toBe(25);
  });

  it("le grand pilleur sort des eaux au jour 25 au plus tard, sauf dans un monde sur huit au plus, au jour 26 (ADR 0247)", () => {
    const late = seasons.filter(({ raider }) => (raider.landed ?? SEASON_DAYS + 1) > 25);
    expect(late.length).toBeLessThanOrEqual(1);
    for (const { raider } of late) expect(raider.landed).toBe(26);
  });

  it("le grand pilleur sort des eaux au jour 23 au plus tôt, sauf dans un monde sur huit au plus, au jour 22 (ADR 0250)", () => {
    const early = seasons.filter(({ raider }) => (raider.landed ?? SEASON_DAYS + 1) < 23);
    expect(early.length).toBeLessThanOrEqual(1);
    for (const { raider } of early) expect(raider.landed).toBe(22);
  });

  it("le récolteur a tout au rang 20 au jour 25 au plus tôt, en médiane (ADR 0236)", () => {
    const farmed = seasons.map(({ farmer }) => farmer.maxed ?? SEASON_DAYS + 1);
    expect(median(farmed)).toBeGreaterThanOrEqual(25);
  });

  it("le présent est premier du classement moins d'un jour sur deux à partir du jour 9, en médiane (ADR 0236)", () => {
    for (const { present } of seasons) expect(present.rankedDays).toBe(19);
    expect(median(seasons.map(({ present }) => present.firstDays))).toBeLessThanOrEqual(9);
  });

  it("dans chaque monde, le récolteur a tout au rang 20 après le grand pilleur, ou le même jour si celui-ci finit au jour 25 (ADR 0240)", () => {
    for (const { raider, farmer } of seasons) {
      const farmed = farmer.maxed ?? SEASON_DAYS + 1;
      const raided = raider.maxed ?? SEASON_DAYS;
      const earliest = raiderFinishesLate(raider.maxed) ? raided : raided + 1;
      expect(farmed).toBeGreaterThanOrEqual(earliest);
    }
  });

  it("la part du héros en médiane sur les huit mondes : unité à 5 % ou plus, total de 10 à 25 %", () => {
    for (const pick of ["raider", "present"] as const) {
      const total = median(seasons.map((season) => season[pick].hero.total));
      expect
        .soft(median(seasons.map((season) => season[pick].hero.unit)), pick)
        .toBeGreaterThanOrEqual(5);
      expect.soft(total, pick).toBeGreaterThanOrEqual(10);
      expect.soft(total, pick).toBeLessThanOrEqual(25);
    }
  });

  it("les organismes simulés du tournoi sont des adversaires honnêtes : le présent en bat 60 à 90 %", () => {
    const beaten = median(seasons.map(({ present }) => present.simulatedBeaten));
    expect(beaten).toBeGreaterThanOrEqual(60);
    expect(beaten).toBeLessThanOrEqual(90);
  });

  it("à armée égale, aucune lignée ne gagne toutes ses rencontres (ADR 0111, ADR 0236)", () => {
    for (const pick of ["raider", "present", "farmer", "peaceful"] as const) {
      const best = seasons.map((season) => season[pick].bestLineage);
      expect(median(best), pick).toBeLessThan(APEX_LINEAGES.length - 1);
    }
  });
});
