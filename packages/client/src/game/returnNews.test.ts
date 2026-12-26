import { MICRO, advance, createPlayer, partyOf } from "@o27/core";
import type { AbsenceNews, AbsenceSummary, Report } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  NO_VISIT,
  absenceSeen,
  awaitsFirstVisit,
  completeAbsence,
  heardVisit,
  localVisit,
  mergeAbsence,
  visitMissed,
} from "./returnNews";

/**
 * Ce que l'appareil retient des visites : le bilan du retour à raconter (un seul, même après
 * plusieurs retours), le repère d'où un combat est neuf, et la sanction à voir.
 */
const zeroTroops = Object.fromEntries(
  TROOP_IDS.map((id) => [id, { home: 0, away: 0, lost: 0 }]),
) as AbsenceSummary["troops"];

function summary(over: Partial<AbsenceSummary> = {}): AbsenceSummary {
  return {
    since: 1_000,
    elapsedMs: 9_000,
    gained: { sugar: 0, bricks: 0, proteins: 0 },
    lost: { sugar: 0, bricks: 0, proteins: 0 },
    constructionsDone: [],
    tiersReached: [],
    expeditionsBack: 0,
    attacksRepelled: 0,
    attacksSuffered: 0,
    raidsWon: 0,
    raidsLost: 0,
    escortsFought: 0,
    troopsStarved: 0,
    troops: zeroTroops,
    lostOther: 0,
    ...over,
  };
}

describe("un bilan d'un serveur d'avant (règle C-16)", () => {
  it("se complète : rien de perdu, aucune cellule comptée, le départ tiré de la durée", () => {
    const old: AbsenceNews = {
      elapsedMs: 4_000,
      gained: { sugar: 3 * MICRO, bricks: 0, proteins: 0 },
      constructionsDone: [],
      tiersReached: [],
      expeditionsBack: 1,
      attacksRepelled: 0,
      attacksSuffered: 1,
      troopsStarved: 0,
    };
    const full = completeAbsence(old, 10_000);
    expect(full.since).toBe(6_000);
    expect(full.lost).toEqual({ sugar: 0, bricks: 0, proteins: 0 });
    expect(full.raidsWon + full.raidsLost + full.escortsFought + full.lostOther).toBe(0);
    expect(full.troops).toEqual(zeroTroops);
    expect(full.attacksSuffered).toBe(1);
  });

  it("un bilan complet reste tel quel", () => {
    const whole = summary({ raidsWon: 2 });
    expect(completeAbsence(whole, 99_000)).toEqual(whole);
  });
});

describe("deux bilans pas encore vus n'en font qu'un", () => {
  const older = summary({
    since: 1_000,
    elapsedMs: 4_000,
    gained: { sugar: 10, bricks: 1, proteins: 0 },
    lost: { sugar: 2, bricks: 0, proteins: 0 },
    constructionsDone: [{ organelle: "mitochondrion", level: 2 }],
    tiersReached: [3],
    attacksSuffered: 1,
    troops: { ...zeroTroops, hunter: { home: 5, away: 2, lost: 1 } },
    lostOther: 1,
  });
  const newer = summary({
    since: 8_000,
    elapsedMs: 2_000,
    gained: { sugar: 5, bricks: 0, proteins: 0 },
    lost: { sugar: 1, bricks: 0, proteins: 0 },
    constructionsDone: [{ organelle: "mitochondrion", level: 3 }],
    tiersReached: [4],
    raidsWon: 1,
    troops: { ...zeroTroops, hunter: { home: 7, away: 0, lost: 2 } },
  });
  const merged = mergeAbsence(older, newer);

  it("du premier départ au dernier retour", () => {
    expect(merged.since).toBe(1_000);
    expect(merged.elapsedMs).toBe(9_000);
  });

  it("les gains, les pertes et les combats s'additionnent", () => {
    expect(merged.gained).toEqual({ sugar: 15, bricks: 1, proteins: 0 });
    expect(merged.lost).toEqual({ sugar: 3, bricks: 0, proteins: 0 });
    expect(merged.attacksSuffered + merged.raidsWon).toBe(2);
    expect(merged.lostOther).toBe(1);
  });

  it("les cellules : où elles sont au dernier retour, et toutes celles tombées", () => {
    expect(merged.troops.hunter).toEqual({ home: 7, away: 0, lost: 3 });
  });

  it("un chantier monté deux fois n'est dit qu'une fois, à son dernier niveau", () => {
    expect(merged.constructionsDone).toEqual([{ organelle: "mitochondrion", level: 3 }]);
    expect(merged.tiersReached).toEqual([3, 4]);
  });
});

describe("les visites", () => {
  const state = createPlayer(7, 0, 20_000);
  const fight: Report = {
    at: 15_000,
    kind: "defense",
    won: false,
    who: "o:3",
    sugar: 0,
    bricks: 0,
    proteins: 0,
    lost: 0,
    troops: 0,
  };

  it("avant toute visite, aucun repère : aucun combat n'est neuf", () => {
    expect(NO_VISIT.freshSince).toBeNull();
  });

  it("une première visite ratée n'arrête pas l'écran : rien n'est neuf, le reste du jeu passe", () => {
    expect(awaitsFirstVisit(NO_VISIT)).toBe(true);
    const missed = visitMissed(NO_VISIT);
    expect(awaitsFirstVisit(missed)).toBe(false);
    expect(missed.freshSince).toBeNull();
    const heard = heardVisit(missed, { state, absence: summary({ since: 4_000 }) }, true);
    expect(heard.freshSince).toBe(4_000);
    expect(awaitsFirstVisit(heard)).toBe(false);
  });

  it("la première visite pose le repère au départ du bilan, même sans rien à raconter", () => {
    const visits = heardVisit(NO_VISIT, { state, absence: summary({ since: 4_000 }) }, true);
    expect(visits.freshSince).toBe(4_000);
    expect(visits.absence).toBeNull();
  });

  it("le repère ne recule jamais : ce qui a été vu ailleurs ne revient pas", () => {
    const first = heardVisit(NO_VISIT, { state, absence: summary({ since: 9_000 }) }, true);
    const again = heardVisit(first, { state, absence: summary({ since: 4_000 }) }, true);
    expect(again.freshSince).toBe(9_000);
  });

  it("un bilan illisible garde le repère connu et le bilan qui attendait", () => {
    const told = heardVisit(
      { ...NO_VISIT, seenAt: 1_000 },
      { state, absence: summary({ since: 9_000, attacksSuffered: 1 }) },
      true,
    );
    for (const tell of [true, false])
      expect(heardVisit(told, { state, absence: null }, tell)).toEqual(told);
  });

  it("un bilan qui vaut d'être raconté attend d'être vu, puis s'efface", () => {
    const told = heardVisit(NO_VISIT, { state, absence: summary({ attacksSuffered: 1 }) }, true);
    expect(told.absence?.attacksSuffered).toBe(1);
    expect(absenceSeen(told).absence).toBeNull();
    expect(absenceSeen(told).freshSince).toBe(told.freshSince);
  });

  it("la visite du départ ne raconte rien, mais garde ce qui attendait", () => {
    const told = heardVisit(NO_VISIT, { state, absence: summary({ attacksSuffered: 1 }) }, true);
    const leaving = heardVisit(told, { state, absence: summary({ raidsWon: 3 }) }, false);
    expect(leaving.absence).toEqual(told.absence);
  });

  it("la sanction suit toujours la dernière visite", () => {
    const sanction = { id: 2, sorte: "avertissement" };
    const warned = heardVisit(NO_VISIT, { state, absence: summary(), sanction }, true);
    expect(warned.sanction).toEqual(sanction);
    expect(heardVisit(warned, { state, absence: summary() }, true).sanction).toBeNull();
  });

  it("sans serveur, l'appareil raconte depuis son cliché, puis le repose", () => {
    const left = { ...state, reports: [fight], troops: partyOf({ hunter: 2 }) };
    const stamped = {
      ...left,
      presence: {
        at: 10_000,
        resources: left.resources,
        organelles: left.organelles,
        tier: left.tier,
      },
    };
    const [visits, step] = localVisit(NO_VISIT, stamped, advance(stamped, 30_000));
    expect(visits.absence?.attacksSuffered).toBe(1);
    expect(visits.freshSince).toBe(10_000);
    expect(step.state.presence?.at).toBe(30_000);
  });
});
