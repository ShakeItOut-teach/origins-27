import {
  applyOrder,
  humanCard as cardOf,
  humanTarget,
  oceanRivals,
  partyOf,
  versusBlock,
  withCrowd,
} from "@o27/core";
import type { HumanCard, PlayerState, Rival } from "@o27/core";
import { BALANCE, RANKING_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { raidBlocked } from "./blocked";
import { humanCard } from "./human.fixture";
import { oceanBeings, oceanMarks } from "./mapBeings";
import { SHOW_ALL } from "./mapFilter";
import { raidSituation } from "./rivalView";
import { amProtected, isProtected, protectedCount, saidProtected } from "./shelter";
import { troopPlayer } from "./sorties.fixture";
import { sameMarks } from "./useSteady";

const HOUR = 3_600_000;
const SHOW = { prey: true, world: true, predators: true };
const me: PlayerState = { ...troopPlayer(), alliance: null };
const near = (): Rival => {
  const [first] = [...oceanRivals(me)].sort((a, b) => a.steps - b.steps);
  if (first === undefined) throw new Error("un rival attendu");
  return first;
};
const ID = near().id;
const SLOT = Number(ID.slice(2));
const strong = Object.fromEntries(RANKING_IDS.map((id) => [id, 1e9])) as HumanCard["scores"];
const facing = (card: Partial<HumanCard> = {}, now = me.now): PlayerState => ({
  ...withCrowd(me, {
    cards: [
      {
        ...humanCard(SLOT),
        zone: near().zone,
        x: near().x,
        y: near().y,
        tier: 9,
        scores: strong,
        ...card,
      },
    ],
  }),
  now,
});
const rivalIn = (state: PlayerState): Rival => {
  const found = oceanRivals(state).find(({ id }) => id === ID);
  if (found === undefined) throw new Error("le rival attendu");
  return found;
};
const refusal = (state: PlayerState): string | null => {
  const target = humanTarget(state, rivalIn(state));
  return target === null ? "human" : versusBlock(state, target);
};
const orderError = (state: PlayerState): string | null => {
  const done = applyOrder(
    state,
    { type: "sendRaid", rival: ID, party: partyOf({ hunter: 1 }) },
    state.now,
  );
  return done.ok ? null : done.error;
};
const other = (more: Partial<PlayerState> = {}): PlayerState => ({
  ...me,
  slot: SLOT,
  tier: 9,
  shieldUntil: 0,
  nextRaidAt: me.now + 90 * HOUR,
  nightStart: null,
  nightOffUntil: 0,
  ...more,
});
const seen = (player: PlayerState, now = me.now): PlayerState =>
  facing({ tier: player.tier, shield: cardOf(player).shield }, now);

const minuteOf = (at: number): number => Math.floor((at % (24 * HOUR)) / 60_000);
const asleep = other({ nightStart: minuteOf(me.now - HOUR) });

const CASES: readonly (readonly [string, PlayerState, string | null])[] = [
  ["un bouclier", seen(other({ shieldUntil: me.now + 2 * HOUR })), "shielded"],
  ["un débutant", seen(other({ tier: BALANCE.rivals.versus.tier - 1 })), "newcomer"],
  ["sa nuit", seen(asleep), "shielded"],
  ["rien", seen(other()), null],
];

describe("la bulle de protection (ADR 0282)", () => {
  it.each(CASES)("%s : la bulle dit la même chose que le refus d'attaque", (_, state, code) => {
    expect(refusal(state)).toBe(code);
    expect(orderError(state) === code).toBe(true);
    expect(isProtected(state, ID)).toBe(code !== null);
    expect(raidBlocked(state, raidSituation(state, rivalIn(state), 1, "fr"), "fr") === null).toBe(
      code === null,
    );
    const being = oceanBeings(state, SHOW, SHOW_ALL).find(({ id }) => id === ID);
    expect(being?.isProtected).toBe(code !== null);
  });

  it("elle tombe à l'instant où la protection finit, et la carte se refait", () => {
    const shield = me.now + HOUR;
    const before = facing({ shield }, shield - 1);
    const after = facing({ shield }, shield);
    expect([isProtected(before, ID), refusal(before)]).toEqual([true, "shielded"]);
    expect([isProtected(after, ID), refusal(after)]).toEqual([false, null]);
    expect([protectedCount(before), protectedCount(after)]).toEqual([1, 0]);
    expect(sameMarks(oceanMarks(before), oceanMarks(after))).toBe(false);
  });

  it("un Spécimen n'en a jamais, ni une cible qui n'est pas un joueur", () => {
    expect(near().human).toBe(false);
    expect(isProtected(me, ID)).toBe(false);
    expect(isProtected(me, "p:1")).toBe(false);
  });

  it("la sienne : bouclier, débutant ou nuit, et rien quand on peut l'attaquer", () => {
    expect(amProtected(other({ shieldUntil: me.now + 1 }))).toBe(true);
    expect(amProtected(asleep)).toBe(true);
    expect(amProtected(other({ tier: 5, nextRaidAt: null }))).toBe(true);
    expect(amProtected(other({ tier: 4, shieldUntil: me.now + HOUR }))).toBe(false);
    expect(amProtected(other())).toBe(false);
  });

  it("le mot se dit au lecteur d'écran, dans les deux langues", () => {
    expect(saidProtected("fr", "Ragophe", true)).toBe("Ragophe, Protégée");
    expect(saidProtected("en", "Ragophe", true)).toBe("Ragophe, Protected");
    expect(saidProtected("fr", "Ragophe")).toBe("Ragophe");
  });
});
