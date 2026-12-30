import {
  DAY_MS,
  advance,
  applyOrder,
  isAlly,
  nearRivals,
  partyOf,
  raidOffer,
  reachableRivals,
} from "@o27/core";
import type { PlayerState, Report, Rival } from "@o27/core";
import { FIGHT_ESSENCES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { HOUR_MS, NOW, SEASON, ago, essences, fighter } from "./essences.fixture";
import { allied, withHuman } from "./neighbours.fixture";
import { attackerIn, revengeOffer } from "./revenge";

const hit = (state: PlayerState, mark: string, hours: number, more = {}): PlayerState => ({
  ...state,
  now: NOW,
  heroes: { ...state.heroes, essences: essences({ attackers: { [mark]: ago(hours) }, ...more }) },
});
const near = (state: PlayerState): Rival => {
  const [first] = reachableRivals(state);
  if (first === undefined) throw new Error("un rival attendu");
  return first;
};
const calm = fighter();
const rival = near(calm);
const offer = (state: PlayerState, who: Rival, isFriend: boolean | null = false) =>
  revengeOffer(state, who, isFriend);
const attack = (who: string): Report => ({
  ...{ at: NOW - HOUR_MS, kind: "defense", won: false, who, sugar: 0, bricks: 0, proteins: 0 },
  ...{ lost: 0, troops: 0 },
});

describe("se venger (ADR 0256)", () => {
  it("un attaquant des dernières 24 heures se punit : le temps restant et le gain", () => {
    expect(offer(hit(calm, rival.id, 5), rival)).toMatchObject({
      leftMs: (FIGHT_ESSENCES.revengeHours - 5) * HOUR_MS,
      essences: FIGHT_ESSENCES.gains.revenge.essences,
    });
  });

  it("jamais sans attaque, après le délai, déjà payé aujourd'hui, ni avant le palier", () => {
    expect(offer(calm, rival)).toBeNull();
    expect(offer(hit(calm, rival.id, 25), rival)).toBeNull();
    expect(offer(hit(calm, rival.id, 5, { paid: { revenge: 1 } }), rival)).toBeNull();
    expect(offer({ ...hit(calm, rival.id, 5), tier: 7 }, rival)).toBeNull();
    const yesterday = { day: 8, paid: { revenge: 1 } };
    expect(offer(hit(calm, rival.id, 5, yesterday), rival)).not.toBeNull();
  });

  it("ni un rival hors de portée, ni un allié", () => {
    const far = { ...rival, id: "o:9999" };
    expect(offer(hit(calm, far.id, 5), far)).toBeNull();
    const { alliance } = allied();
    const mate = nearRivals(calm).find(({ banner }) => banner !== null);
    if (alliance === null || !mate?.banner) throw new Error("un voisin à bannière attendu");
    const attacked = hit(calm, mate.id, 5);
    expect(offer(attacked, mate)).not.toBeNull();
    const state = { ...attacked, alliance: { ...alliance, banner: mate.banner } };
    expect(offer(state, mate)).toBeNull();
  });

  it("un joueur arrivé à la place d'un Spécimen ne paie pas pour lui", () => {
    const { state, rival: human } = withHuman(calm, rival);
    const cards = (state.crowd?.cards ?? []).map((card) => ({ ...card, since: SEASON + 5 }));
    const beside: PlayerState = { ...state, crowd: { cards, taken: {} } };
    expect(offer(hit(beside, human.id, 5), human)).toBeNull();
    expect(offer(hit(beside, `${human.id}@${String(SEASON + 5)}`, 5), human)).not.toBeNull();
  });

  it("une vengeance en route prend la place du jour : plus rien n'est promis (T1-1)", () => {
    const { state: joined } = advance(calm, NOW);
    const [first, second] = reachableRivals(joined).filter((one) => !isAlly(joined, one));
    if (first === undefined || second === undefined) throw new Error("deux voisins attendus");
    const attackers = { [first.id]: ago(5), [second.id]: ago(4) };
    const troops = partyOf({ hunter: 3000 });
    const both = { ...hit(joined, first.id, 5, { attackers }), troops, energy: 10 };
    expect(offer(both, second)?.essences).toBe(FIGHT_ESSENCES.gains.revenge.essences);
    const party = partyOf({ hunter: 1500 });
    const step = applyOrder(both, { type: "sendRaid", rival: first.id, party }, NOW);
    if (!step.ok) throw new Error(step.error);
    expect(offer(step.state, first)).toBeNull();
    expect(offer(step.state, second)).toBeNull();
  });

  it("payée aujourd'hui, elle se propose si le groupe rentre demain (T1-4)", () => {
    const paid = hit(calm, rival.id, 5, { paid: { revenge: 1 } });
    expect(offer(paid, rival)).toBeNull();
    const { durationMs } = raidOffer(paid, rival, NOW);
    const late = { ...paid, now: NOW + DAY_MS - durationMs + 1000 };
    const attackers = { [rival.id]: late.now - HOUR_MS };
    const heroes = { ...late.heroes, essences: essences({ attackers, paid: { revenge: 1 } }) };
    expect(offer({ ...late, heroes }, rival)?.essences).toBe(FIGHT_ESSENCES.gains.revenge.essences);
  });

  it("rien contre un rival qu'on ne peut pas attaquer maintenant (T1-3)", () => {
    const due = hit(calm, rival.id, 5);
    const wary = { ...due, placeReadyAt: { [rival.id]: NOW + HOUR_MS } };
    expect(offer(wary, rival)).toBeNull();
    expect(offer({ ...wary, now: NOW + HOUR_MS }, rival)).not.toBeNull();
    const seen = (more: Partial<PlayerState>) => {
      const met = withHuman(calm, rival, more);
      return offer(hit(met.state, met.rival.id, 5), met.rival);
    };
    expect(seen({})).not.toBeNull();
    expect(seen({ shieldUntil: NOW + HOUR_MS * 100 })).toBeNull();
    expect(seen({ tier: 5 })).toBeNull();
  });

  it("un ami n'en doit pas ; tant qu'on ne sait pas, le temps sans le gain (T1-2)", () => {
    const due = hit(calm, rival.id, 5);
    expect(offer(due, rival, true)).toBeNull();
    expect(offer(due, rival, null)).toEqual({ ...offer(due, rival), essences: null });
  });

  it("le rapport d'une attaque reçue nomme l'attaquant, aucun autre rapport", () => {
    const state = hit(calm, rival.id, 5);
    expect(attackerIn(state, attack(rival.id))?.id).toBe(rival.id);
    expect(attackerIn(state, { ...attack(rival.id), kind: "raid" })).toBeNull();
    expect(attackerIn(state, attack("o:9999"))).toBeNull();
    expect(attackerIn({ ...state, tier: 7 }, attack(rival.id))).toBeNull();
  });
});
