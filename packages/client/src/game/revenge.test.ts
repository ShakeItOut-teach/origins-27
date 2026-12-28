import { DAY_MS, isAlly, reachableRivals } from "@o27/core";
import type { PlayerState, Report, Rival } from "@o27/core";
import { FIGHT_ESSENCES } from "@o27/data";
import { describe, expect, it } from "vitest";
import { HOUR_MS, NOW, SEASON, ago, essences, fighter } from "./essences.fixture";
import { allied, neighbour, withHuman } from "./neighbours.fixture";
import { revengeFor, revengeLegend, revengeOffer } from "./revenge";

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
const attack = (who: string): Report => ({
  ...{ at: NOW - HOUR_MS, kind: "defense", won: false, who, sugar: 0, bricks: 0, proteins: 0 },
  ...{ lost: 0, troops: 0 },
});

describe("se venger (ADR 0256)", () => {
  it("un attaquant des dernières 24 heures se punit : le temps restant et le gain", () => {
    expect(revengeOffer(hit(calm, rival.id, 5), rival)).toMatchObject({
      leftMs: (FIGHT_ESSENCES.revengeHours - 5) * HOUR_MS,
      essences: FIGHT_ESSENCES.gains.revenge.essences,
    });
  });

  it("jamais sans attaque, après le délai, déjà payé aujourd'hui, ni avant le palier", () => {
    expect(revengeOffer(calm, rival)).toBeNull();
    expect(revengeOffer(hit(calm, rival.id, 25), rival)).toBeNull();
    expect(revengeOffer(hit(calm, rival.id, 5, { paid: { revenge: 1 } }), rival)).toBeNull();
    expect(revengeOffer({ ...hit(calm, rival.id, 5), tier: 7 }, rival)).toBeNull();
    const yesterday = { day: 8, paid: { revenge: 1 } };
    expect(revengeOffer(hit(calm, rival.id, 5, yesterday), rival)).not.toBeNull();
  });

  it("ni un rival hors de portée, ni un allié", () => {
    const far = { ...rival, id: "o:9999" };
    expect(revengeOffer(hit(calm, far.id, 5), far)).toBeNull();
    const state = allied();
    const friend = neighbour(state, true);
    expect(isAlly(state, friend)).toBe(true);
    expect(revengeOffer({ ...hit(state, friend.id, 5), now: state.now }, friend)).toBeNull();
  });

  it("un joueur arrivé à la place d'un Spécimen ne paie pas pour lui", () => {
    const { state, rival: human } = withHuman(calm, rival);
    const cards = (state.crowd?.cards ?? []).map((card) => ({ ...card, since: SEASON + 5 }));
    const beside: PlayerState = { ...state, crowd: { cards, taken: {} } };
    expect(revengeOffer(hit(beside, human.id, 5), human)).toBeNull();
    expect(revengeOffer(hit(beside, `${human.id}@${String(SEASON + 5)}`, 5), human)).not.toBeNull();
  });

  it("le rapport d'une attaque reçue la propose, aucun autre rapport", () => {
    const state = hit(calm, rival.id, 5);
    expect(revengeFor(state, attack(rival.id))?.rival.id).toBe(rival.id);
    expect(revengeFor(state, { ...attack(rival.id), kind: "raid" })).toBeNull();
    expect(revengeFor(state, attack("o:9999"))).toBeNull();
    expect(revengeFor({ ...state, now: NOW + DAY_MS }, attack(rival.id))).toBeNull();
  });

  it("la légende ne nomme les essences que si la fiche les montre", () => {
    expect(revengeLegend("fr", calm, rival)).toEqual([]);
    expect(revengeLegend("fr", hit(calm, rival.id, 5), rival).map(({ text }) => text)).toEqual([
      "Essences gagnées pour un héros",
    ]);
  });
});
