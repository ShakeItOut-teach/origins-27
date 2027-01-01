import { BALANCE, RANKING_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { DAY_MS, createPlayer, crowdStamp, readCrowd } from "@o27/core";
import { withShields } from "./withShields";

const HOUR = 3_600_000;
const MIDNIGHT = 20_820 * DAY_MS;
const NIGHT = BALANCE.rivals.night.hours * HOUR;
const START = 22 * 60;
const TEN_PM = MIDNIGHT + 22 * HOUR;

const CARD = {
  ...{
    slot: 12,
    name: "Ragophe",
    hue: 10,
    tier: 9,
    zone: 1,
    week: 0,
    contest: 0,
    seenAt: MIDNIGHT,
  },
  scores: Object.fromEntries(RANKING_IDS.map((id) => [id, 10])),
  shield: MIDNIGHT + HOUR,
};
const NO_GUARD = { shieldUntil: 0, nightStart: null, nightOffUntil: 0 };

const shieldAt = (guards: unknown, at: number): number | undefined =>
  withShields(readCrowd({ cards: [CARD] }), guards, at).cards[0]?.shield;
const withGuard = (guard: object, at: number): number | undefined =>
  shieldAt({ 12: { ...NO_GUARD, ...guard } }, at);

describe("la fin de protection calculée à l'instant de la lecture (ADR 0282)", () => {
  it.each([
    ["la minute d'avant la nuit, rien ne l'annonce", { nightStart: START }, TEN_PM - 1, 0],
    ["la nuit commence", { nightStart: START }, TEN_PM, TEN_PM + NIGHT],
    ["après minuit", { nightStart: START }, TEN_PM + 4 * HOUR, TEN_PM + NIGHT],
    ["le dernier instant", { nightStart: START }, TEN_PM + NIGHT - 1, TEN_PM + NIGHT],
    ["la nuit finit", { nightStart: START }, TEN_PM + NIGHT, 0],
    ["la nuit suivante", { nightStart: START }, TEN_PM + DAY_MS, TEN_PM + DAY_MS + NIGHT],
    ["aucune nuit réglée", {}, TEN_PM, 0],
    [
      "la nuit rompue par une attaque du joueur",
      { nightStart: START, nightOffUntil: TEN_PM + NIGHT },
      TEN_PM + HOUR,
      0,
    ],
    [
      "la nuit d'après revient",
      { nightStart: START, nightOffUntil: TEN_PM + NIGHT },
      TEN_PM + DAY_MS,
      TEN_PM + DAY_MS + NIGHT,
    ],
    ["un bouclier", { shieldUntil: TEN_PM + HOUR }, TEN_PM, TEN_PM + HOUR],
    ["un bouclier fini ne laisse aucune trace", { shieldUntil: TEN_PM - 1 }, TEN_PM, 0],
    [
      "un bouclier qui finira dans la nuit à venir ne la dit pas",
      { shieldUntil: TEN_PM + HOUR, nightStart: START },
      TEN_PM - HOUR,
      TEN_PM + HOUR,
    ],
    ["un réglage abîmé", { nightStart: 1440, shieldUntil: "demain" }, TEN_PM, 0],
  ] as const)("%s", (_, guard, at, end) => {
    expect(withGuard(guard, at)).toBe(end);
  });

  it("sans la réponse neuve de la base, la vitrine garde la fin qu'elle avait", () => {
    for (const guards of [undefined, null, [], {}, { 13: NO_GUARD }, { 12: null }])
      expect(shieldAt(guards, MIDNIGHT)).toBe(CARD.shield);
  });

  it("une protection qui commence change l'empreinte de la foule : la carte se refait", () => {
    const state = createPlayer(1, MIDNIGHT, MIDNIGHT);
    const crowd = readCrowd({ cards: [CARD] });
    const stampAt = (at: number): string =>
      crowdStamp({
        ...state,
        slot: 1,
        crowd: withShields(crowd, { 12: { ...NO_GUARD, nightStart: START } }, at),
      });
    expect(stampAt(TEN_PM - 1)).not.toBe(stampAt(TEN_PM));
    expect(stampAt(TEN_PM)).toBe(stampAt(TEN_PM + 1));
  });

  it("seule la fin change : ni l'heure de la nuit ni la raison ne passent", () => {
    const crowd = readCrowd({ cards: [CARD], taken: { "d:1:1:5": 7 } });
    const seen = withShields(crowd, { 12: { ...NO_GUARD, nightStart: START } }, TEN_PM);
    expect(seen).toEqual({ ...crowd, cards: [{ ...crowd.cards[0], shield: TEN_PM + NIGHT }] });
  });
});
