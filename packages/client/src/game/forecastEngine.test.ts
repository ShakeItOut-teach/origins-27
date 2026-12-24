import {
  advance,
  applyOrder,
  createPlayer,
  DAY_MS,
  heroArmyPercent,
  humanCard,
  intelOf,
  newHeroes,
  oceanRivals,
  partyOf,
  resolveDuel,
  sortiesOf,
  sortieTo,
  withCrowd,
} from "@o27/core";
import type { OwnedHero, Party, PlayerState } from "@o27/core";
import { BALANCE, HEROES, TROOP_IDS } from "@o27/data";
import type { HeroId, Order } from "@o27/data";
import { describe, expect, it, vi } from "vitest";
import { cutTargets } from "./cutTargets";
import type { CutTarget } from "./cutTargets";
import { NOW, SEASON } from "./neighbours.fixture";
import { sent } from "./sorties.fixture";
import {
  fightOf,
  huntFight,
  justEnough,
  rivalFight,
  shownGuard,
  verdictOf,
} from "./targetForecast";
import type { Fight } from "./targetForecast";

vi.setConfig({ testTimeout: 30_000 });

const TOP: OwnedHero = { level: HEROES.maxLevel, stars: HEROES.maxStars, experience: 0 };
const GROWN: OwnedHero = { level: 12, stars: 2, experience: 0 };
const SEEN = BALANCE.rivals.spy.reveal.everything;

const born: PlayerState = {
  ...createPlayer(7, SEASON, NOW, { worldSeed: 27, slot: 4 }),
  tier: 9,
  energy: 1000,
  troops: partyOf(Object.fromEntries(TROOP_IDS.map((id) => [id, 400]))),
};
const plain = advance(born, NOW).state;

const helped: PlayerState = {
  ...plain,
  organelles: { ...plain.organelles, symbiosome: 9 },
  evolutions: { ...plain.evolutions, ferocity: 4, venom: 5 },
};

const led = (state: PlayerState, hero: HeroId, owned: OwnedHero): PlayerState => ({
  ...state,
  heroes: { ...newHeroes(), owned: { [hero]: owned }, offense: hero },
});

const LEADERS: readonly (readonly [string, PlayerState])[] = [
  ["un Légendaire au plus haut, Symbiosome et recherches", led(helped, "heros-mosasaure", TOP)],
  ["un Mythique au plus haut, sans recherche ni Symbiosome", led(plain, "heros-megalodon", TOP)],
  [
    "un Commun au niveau 12, deux étoiles, sans recherche ni Symbiosome",
    led(plain, "heros-limule", GROWN),
  ],
];

const foesOf = (state: PlayerState): CutTarget[] =>
  cutTargets(state, { prey: true, world: true, predators: true }).filter(
    (target) => fightOf(state, target) !== null && target.restingMs === 0,
  );

function spying(state: PlayerState): PlayerState {
  const rivals = foesOf(state).filter(({ kind }) => kind === "rival");
  return {
    ...state,
    spyLevels: Object.fromEntries(rivals.map(({ id }) => [id, SEEN])),
    spiedUntil: Object.fromEntries(rivals.map(({ id }) => [id, NOW + DAY_MS])),
  };
}

function orderFor(target: CutTarget, party: Party): Order {
  if (target.kind === "prey") return { type: "sendHunt", prey: target.id, party };
  if (target.kind === "predator") return { type: "huntPredator", predator: target.id, party };
  return { type: "sendRaid", rival: target.id, party };
}

function fought(state: PlayerState, target: CutTarget, party: Party) {
  const gone = sent(state, orderFor(target, party));
  const out = sortieTo(gone, target.id);
  if (out === null || out.type === "expedition")
    throw new Error(`${target.id} : un combat attendu`);
  const end = advance(gone, out.resolveAt).events.find(
    (event) =>
      (event.type === "huntResolved" && event.prey === target.id) ||
      (event.type === "raidResolved" && event.rival === target.id),
  );
  if (end?.type !== "huntResolved" && end?.type !== "raidResolved")
    throw new Error(`${target.id} : un combat fini attendu`);
  return { won: end.won, guard: out.power };
}

function provesLeast(state: PlayerState, target: CutTarget, fight: Fight, party: Party): number {
  let lost = 0;
  expect(verdictOf(fight, party)).toBe("win");
  const { won, guard } = fought(state, target, party);
  expect([target.id, won, guard]).toEqual([target.id, true, shownGuard(fight.guard)]);
  for (const id of TROOP_IDS.filter((one) => party[one] > 0)) {
    const fewer = { ...party, [id]: party[id] - 1 };
    if (TROOP_IDS.every((one) => fewer[one] === 0)) continue;
    expect(verdictOf(fight, fewer)).toBe("lose");
    expect([target.id, fought(state, target, fewer).won]).toEqual([target.id, false]);
    lost++;
  }
  return lost;
}

describe("« Juste assez » annoncé gagnant gagne au moteur, héros compris (ADR 0173, ADR 0174)", () => {
  it.each(LEADERS)("%s : bêtes et rivaux espionnés, au plus juste", (_, hero) => {
    const state = spying(hero);
    expect(heroArmyPercent(state, "attack")).toBeGreaterThan(0);
    const met = { prey: 0, predator: 0, rival: 0 };
    let owed = 0;
    for (const target of foesOf(state)) {
      const fight = fightOf(state, target);
      const party = fight === null ? null : justEnough(fight, state.troops);
      if (fight === null || party === null) continue;
      provesLeast(state, target, fight, party);
      const leaderless = { ...state, heroes: { ...state.heroes, offense: null } };
      if (!fought(leaderless, target, party).won) owed++;
      if (target.kind === "prey" || target.kind === "predator" || target.kind === "rival")
        met[target.kind]++;
    }
    expect(Math.min(...Object.values(met)), JSON.stringify(met)).toBeGreaterThan(0);
    expect(owed).toBeGreaterThan(0);
  });

  it("le Mythique au plus haut est au plafond de 25 % de l'armée, et la prévision le compte ainsi", () => {
    const state = led(plain, "heros-megalodon", TOP);
    const alone = { ...state, heroes: { ...state.heroes, offense: null } };
    const guardOf = (one: PlayerState): number =>
      shownGuard(huntFight(one, "soft", 1_000_000).guard) ?? 0;
    const share = 1 - guardOf(state) / guardOf(alone);
    expect(share).toBeLessThanOrEqual(HEROES.maxArmySharePercent / 100);
    expect(share).toBeGreaterThan(HEROES.maxArmySharePercent / 100 - 0.01);
  });

  it("un héros déjà parti ne compte plus : ni dans la prévision, ni au combat", () => {
    const home = spying(led(helped, "heros-megalodon", TOP));
    const [first, ...others] = foesOf(home);
    if (first === undefined) throw new Error("une cible attendue");
    const away = sent(home, orderFor(first, partyOf({ hunter: 1 })));
    const met = { hunt: 0, raid: 0 };
    for (const target of others) {
      const [near, fight] = [fightOf(home, target), fightOf(away, target)];
      if (near === null || fight === null) continue;
      expect(shownGuard(fight.guard)).toBeGreaterThan(shownGuard(near.guard) ?? 0);
      const party = justEnough(fight, away.troops);
      if (party === null) continue;
      met[target.kind === "rival" ? "raid" : "hunt"] += provesLeast(away, target, fight, party);
    }
    expect(Math.min(...Object.values(met)), JSON.stringify(met)).toBeGreaterThan(0);
  });

  it("contre un joueur espionné, la force annoncée est celle du duel, héros compris", () => {
    const attacker = {
      ...led(helped, "heros-megalodon", TOP),
      troops: partyOf({ hunter: 300 }),
    };
    const rival = oceanRivals(attacker)[0];
    if (rival === undefined) throw new Error("un voisin attendu");
    const slot = Number(rival.id.slice(2));
    const own = createPlayer(8, SEASON, NOW, { worldSeed: 27, slot });
    const target = advance(
      {
        ...own,
        tier: 9,
        shieldUntil: 0,
        organelles: { ...own.organelles, vacuole: 400 },
        troops: partyOf({ hunter: 10 }),
      },
      NOW,
    ).state;
    const intel = intelOf(target, SEEN, NOW);
    const state = {
      ...withCrowd(attacker, { cards: [humanCard(target)] }),
      intel: { [rival.id]: intel },
    };
    const seen = oceanRivals(state).find(({ id }) => id === rival.id);
    if (seen === undefined) throw new Error("le rival attendu");
    const fight = rivalFight(state, seen);
    const party = justEnough(fight, state.troops);
    if (party === null) throw new Error("un groupe attendu");
    const order: Order = { type: "sendRaid", rival: rival.id, party };
    const launch = applyOrder(state, order, NOW, { opponent: target });
    if (!launch.ok) throw new Error(launch.error);
    const raid = sortiesOf(launch.state, "raid")[0];
    if (raid === undefined) throw new Error("une attaque attendue");
    const { battle } = resolveDuel({
      attack: "a",
      attacker: launch.state,
      defender: target,
      helpers: [],
      resolveAt: raid.resolveAt,
    });
    expect(battle?.attacker.total).toBe(fight.force(party));
    expect(battle?.attacker.total).toBeGreaterThan(intel.defense);
  });
});
