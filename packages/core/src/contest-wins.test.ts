import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { trackFights } from "./amber";
import { slainByHumans, slainForce } from "./contest-wins";
import {
  DAY_MS,
  advance,
  contestBoard,
  contestEndsAt,
  contestProgress,
  createPlayer,
  deserializeState,
  humanCard,
  partyOf,
  serializeState,
  withCrowd,
} from "./index";
import type { Battle, BattleSide, GameEvent, HumanCard, PlayerState } from "./index";
import { organismScore } from "./power";
import { renumbered } from "./save-former.fixture";
import { SAVE_V54 } from "./saves-demi-energie.fixture";
import { SAVE_V55 } from "./saves-tueur.fixture";

const SEASON = 1_800_000_000_000;
const SLAIN = 2;
const START = SEASON + 8 * DAY_MS;
const HOUR = 3_600_000;
const BIG = 10_000;

type Raid = GameEvent & { readonly type: "raidReturned" };
type Repelled = GameEvent & { readonly type: "attackRepelled" };

function side(total: number, lost = 0): BattleSide {
  const troop = { troop: "hunter", count: total, each: 1, strong: false, lost } as const;
  return { troops: [troop], lines: [], total, lossPercent: 0 };
}

function battle(mine: Battle["mine"], foe: number, dead: number): Battle {
  const [own, other] = [side(BIG), side(foe, dead)];
  return mine === "attacker"
    ? { mine, attacker: own, defender: other, attackerWon: true, kind: null }
    : { mine, attacker: other, defender: own, attackerWon: false, kind: null };
}

function raid(rival: string, foe: number, more: Partial<Raid> = {}): Raid {
  return {
    type: "raidReturned",
    ...{ at: START + HOUR, rival, won: true, cancelled: false, boosts: 0, lost: 0, losses: 0 },
    gained: { sugar: 0, bricks: 0, proteins: 0 },
    battle: battle("attacker", foe, foe),
    ...more,
  };
}

function repelled(rival: string, foe: number, more: Partial<Repelled> = {}): Repelled {
  return {
    ...{ type: "attackRepelled", at: START + HOUR, rival, troopsLost: 0 },
    battle: battle("defender", foe, foe),
    ...more,
  };
}

const HUMAN = { versus: true } as const;

function player(week = SLAIN): PlayerState {
  const born = createPlayer(7, SEASON, START + HOUR, { worldSeed: 27, slot: 4 });
  return {
    ...born,
    ...{ tier: 9, contest: { week, base: 0 } },
    resources: { ...born.resources, sugar: 1e15 },
    troops: partyOf({ hunter: 5 }),
    shieldUntil: START + 40 * DAY_MS,
    nextRaidAt: START + 40 * DAY_MS,
  };
}

const play = (state: PlayerState, ...events: GameEvent[]) => trackFights(state, events).state;
const score = (...events: GameEvent[]) => contestProgress(play(player(), ...events));
const against = (...foes: number[]) => foes.map((foe, index) => raid(`o:${String(index)}`, foe));

describe("le meilleur tueur compte les cinq plus grosses tueries (ADR 0271)", () => {
  const one = score(raid("o:1", 1000));

  it("une victoire compte la force battue, à l'attaque comme en défense", () => {
    expect(one).toBe((1000 * BALANCE.rivals.combat.maxLossPercent) / 100);
    expect(score(repelled("o:1", 1000))).toBe(one);
    expect(score(raid("o:1", 1000), repelled("o:1", 1000))).toBe(2 * one);
  });

  it("cinq comptent, et une sixième ne remplace que la plus petite", () => {
    expect(BALANCE.contest.slain.bestWins).toBe(5);
    const five = score(...against(1000, 1000, 1000, 1000, 100));
    expect(five).toBe(4 * one + one / 10);
    expect(score(...against(1000, 1000, 1000, 1000, 100, 50))).toBe(five);
    expect(score(...against(100, 1000, 1000, 1000, 1000, 1000))).toBe(5 * one);
    expect(score(...Array.from({ length: 40 }, () => raid("o:1", 1000)))).toBe(5 * one);
  });

  it("contre un Spécimen, la force envoyée compte autant que la garde", () => {
    const sent = (own: number, foe: number) =>
      score(raid("o:1", foe, { battle: { ...battle("attacker", foe, foe), attacker: side(own) } }));
    expect(sent(5000, 4000)).toBe(775);
    expect(sent(10_000, 8000)).toBe(1550);
    expect(sent(25_000, 4000)).toBe(3600);
  });

  it("une défaite, une attaque annulée, une proie ou le Léviathan ne comptent pas", () => {
    const lost = raid("o:1", 1000, { won: false });
    const told = { at: START, won: true, gained: 0, lost: 0, losses: 0, cancelled: false };
    const fight = { battle: battle("attacker", 1000, 1000) };
    const suffered: GameEvent = {
      ...{ type: "attackSuffered", at: START, rival: "o:1", sugar: 1, bricks: 1, proteins: 1 },
      ...{ troopsLost: 0, battle: battle("defender", 1000, 1000) },
    };
    const hunts = ["h:1:1", "e:2"].map((prey): GameEvent => ({
      type: "huntReturned",
      prey,
      ...told,
      ...fight,
    }));
    const leviathan: GameEvent = {
      ...{ type: "leviathanRepelled", at: START, troopsLost: 0, stage: 1 },
      ...{ battle: battle("defender", 1000, 1000) },
    } as unknown as GameEvent;
    const none = [lost, raid("o:1", 1000, { cancelled: true }), suffered, ...hunts, leviathan];
    for (const event of none) expect(score(event), JSON.stringify(event)).toBe(0);
  });

  it("dans un concours d'un autre thème, ou sans concours, rien ne s'écrit", () => {
    expect(play(player(1), raid("o:1", 1000)).contest).toEqual({ week: 1, base: 0 });
    expect(play({ ...player(), contest: null }, raid("o:1", 1000)).contest).toBeNull();
  });

  it("l'ordre des victoires ne change rien", () => {
    const events = [
      ...against(1000, 300, 500),
      raid("o:9", 700, HUMAN),
      repelled("o:8", 90, HUMAN),
    ];
    expect(play(player(), ...events).contest).toEqual(
      play(player(), ...[...events].reverse()).contest,
    );
  });
});

describe("les humains comptent aussi, avec trois garde-fous (ADR 0271)", () => {
  const specimen = raid("o:1", 1000);
  const base = score(specimen);

  it("un humain ne vaut jamais plus que la meilleure victoire contre un Spécimen", () => {
    expect(score(raid("o:2", 5000, HUMAN))).toBe(0);
    expect(score(specimen, raid("o:2", 5000, HUMAN))).toBe(2 * base);
    expect(score(specimen, raid("o:2", 100, HUMAN))).toBe(base + 100);
  });

  it("la limite suit : une plus belle victoire contre un Spécimen relève les humains déjà battus", () => {
    const met = play(player(), raid("o:2", 5000, HUMAN), specimen);
    expect(contestProgress(met)).toBe(2 * base);
    expect(contestProgress(play(met, raid("o:3", 1500)))).toBe(base + 2 * 1.5 * base);
  });

  it("un même humain compte une seule fois, sa plus grosse tuerie, en attaque ou en défense", () => {
    const again = (foe: number) => raid("o:2", foe, HUMAN);
    expect(score(specimen, again(100), again(300), again(200))).toBe(base + 300);
    const both = [again(100), repelled("o:2", 40, HUMAN), repelled("o:2", 30, HUMAN)];
    expect(score(specimen, ...both)).toBe(base + 100);
    expect(score(specimen, again(100), repelled("o:2", 200, HUMAN))).toBe(base + 200);
    expect(score(specimen, again(100), repelled("o:3", 200, HUMAN))).toBe(base + 300);
    expect(score(specimen, ...Array.from({ length: 10 }, () => again(5000)))).toBe(2 * base);
  });

  it("un ami ne rapporte rien, ni en attaque ni en défense", () => {
    const friend = { ...HUMAN, friend: true } as const;
    const events = [raid("o:2", 5000, friend), repelled("o:2", 5000, friend)];
    expect(score(specimen, ...events)).toBe(base);
  });

  it("douze complices remplissent au plus les places libres, chacun une fois", () => {
    const crowd = Array.from({ length: 12 }, (_, index) => [
      raid(`o:${String(index + 20)}`, 2000 + index, HUMAN),
      repelled(`o:${String(index + 20)}`, 2000 + index, HUMAN),
    ]).flat();
    const state = play(player(), specimen, ...crowd);
    expect(contestProgress(state)).toBe(5 * base);
    const { wins } = state.contest ?? {};
    expect(Object.keys(wins?.humans ?? {})).toHaveLength(5);
    expect(slainByHumans(wins)).toBe(4 * base);
    const full = play(state, ...Array.from({ length: 5 }, () => specimen));
    expect(contestProgress(full)).toBe(5 * base);
    expect(slainByHumans(full.contest?.wins)).toBe(0);
  });

  it("la partie garde les cinq humains les plus forts, dans n'importe quel ordre", () => {
    const foes = [10, 80, 30, 70, 20, 60, 50, 40];
    const events = foes.map((foe) => raid(`o:${String(foe)}`, foe, HUMAN));
    expect(score(specimen, ...events)).toBe(base + 80 + 70 + 60 + 50);
    expect(score(...[...events].reverse(), specimen)).toBe(base + 80 + 70 + 60 + 50);
    const kept = play(player(), ...events).contest?.wins?.humans;
    expect(kept).toEqual({ "o:40": 40, "o:50": 50, "o:60": 60, "o:70": 70, "o:80": 80 });
  });
});

describe("le concours du meilleur tueur, du départ aux lots (ADR 0271)", () => {
  it("les Spécimens y suivent leur courbe, depuis la veille", () => {
    const state = player();
    const gains = Array.from({ length: BALANCE.world.organisms }, (_, slot) =>
      slot === 4
        ? 0
        : organismScore(state, slot, 9, "slain") - organismScore(state, slot, 8, "slain"),
    );
    const leader = contestBoard(state)?.rows[0];
    expect(leader?.score).toBe(Math.max(...gains));
    expect(leader?.score).toBeGreaterThan(0);
  });

  it("à la fin, le premier est payé, sa part prise aux humains est dite, et tout repart de zéro", () => {
    const end = contestEndsAt({ seasonStart: SEASON }, SLAIN);
    const won = play(player(), ...against(...Array.from({ length: 4 }, () => 9e6)));
    const ready = play(won, raid("o:2", 40, HUMAN));
    const eve = advance(ready, end - 1).state;
    expect(contestProgress(eve)).toBe(contestProgress(ready));
    const done = advance(eve, end);
    expect(done.events).toContainEqual({
      ...{ type: "contestEnded", at: end, week: SLAIN, theme: "slain", rank: 1 },
      ...{ score: contestProgress(ready), human: 40 },
    });
    expect(done.state.chests.find(({ kind }) => kind === "contest")?.heroChests).toBe(10);
    expect(done.state.contest).toEqual({ week: 3, base: expect.any(Number) as number });
    const next = SEASON + 17 * DAY_MS;
    const second = advance({ ...done.state, troops: partyOf() }, next).state;
    expect(second.contest).toEqual({ week: 5, base: 0 });
    expect(contestProgress(second)).toBe(0);
  });

  it("personne sans victoire n'est payé", () => {
    const done = advance(player(), contestEndsAt({ seasonStart: SEASON }, SLAIN));
    expect(done.events).toContainEqual(
      expect.objectContaining({ type: "contestEnded", theme: "slain", score: 0 }),
    );
    expect(done.state.chests.filter(({ kind }) => kind === "contest")).toEqual([]);
  });

  it("les autres humains y sont vus avec leur score", () => {
    const rival: HumanCard = humanCard({ ...play(player(), ...against(9e6)), slot: 11 });
    expect(rival).toMatchObject({
      week: SLAIN,
      contest: contestProgress(play(player(), ...against(9e6))),
    });
    const met = withCrowd(player(), { cards: [rival] });
    expect(contestBoard(met)?.rows[0]).toMatchObject({ human: true, score: rival.contest });
  });
});

describe("les victoires dans la sauvegarde (B-20)", () => {
  const state = play(
    player(),
    ...against(1000, 300),
    raid("o:2", 90, HUMAN),
    repelled("o:3", 80, HUMAN),
  );
  const text = serializeState(state);

  it("s'écrivent, se relisent, et se réécrivent à l'identique", () => {
    expect(deserializeState(text).contest).toEqual(state.contest);
    expect(serializeState(deserializeState(text))).toBe(text);
    expect(slainForce(deserializeState(text).contest?.wins)).toBe(contestProgress(state));
  });

  it("une partie 54 déjà dans ce concours garde sa progression à zéro, puis compte ses victoires", () => {
    const former = deserializeState(SAVE_V54);
    expect(former.contest).toEqual({ week: SLAIN, base: 0 });
    expect(serializeState(former)).toBe(renumbered(SAVE_V54, 54));
    expect(contestProgress(former)).toBe(0);
    expect(contestProgress(play(former, raid("o:1", 1000)))).toBe(900);
  });

  it("des victoires écrites avant la version 55 sont ignorées", () => {
    const forged = SAVE_V54.replace('"base":0}', '"base":0,"wins":{"specimens":[9],"humans":{}}}');
    expect(forged).not.toBe(SAVE_V54);
    expect(deserializeState(forged).contest).toEqual({ week: SLAIN, base: 0 });
  });

  it("l'exemple figé de la version 55 se relit et se réécrit à l'identique", () => {
    expect(SAVE_V55).toContain('"version":55');
    const read = deserializeState(SAVE_V55);
    expect(read.contest).toEqual({
      ...{ week: SLAIN, base: 0 },
      wins: { specimens: [135, 80], humans: { "o:11": 240 } },
    });
    expect(contestProgress(read)).toBe(135 + 80 + 135);
    expect(serializeState(read)).toBe(SAVE_V55);
  });

  it("une victoire abîmée est refusée", () => {
    const wins = state.contest?.wins;
    const damaged = [
      null,
      { ...wins, specimens: "1" },
      { ...wins, specimens: [-1] },
      { ...wins, specimens: [0] },
      { ...wins, humans: [3] },
      { ...wins, humans: { "o:1": 1.5 } },
      { ...wins, humans: { "attack:o:1": 5 } },
    ];
    for (const bad of damaged) {
      const broken = { ...JSON.parse(text), contest: { ...state.contest, wins: bad } } as unknown;
      expect(() => deserializeState(JSON.stringify(broken)), JSON.stringify(bad)).toThrow(
        "sauvegarde invalide : concours",
      );
    }
  });
});
