import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  advance,
  applyOrder,
  createPlayer,
  deserializeState,
  humanCard,
  isPlayerId,
  occupantSince,
  oceanRivals,
  partyOf,
  readCrowd,
  resolveDuel,
  rivalFace,
  rivalName,
  serializeState,
  spiedLevel,
  withCrowd,
} from "./index";
import type { HumanCard, PlayerState, Raid } from "./index";
import { firstSortie } from "./sorties";
import { pair, send } from "./versus.fixture";
import { boostsKept } from "./boost";

const SEASON = 1_800_000_000_000;
const NOW = SEASON + 9 * DAY_MS;
const HOUR = 3_600_000;
const WORLD = { worldSeed: 27, slot: 4 };
const GUEST = BALANCE.world.organisms + 3;

function player(patch: Partial<PlayerState> = {}): PlayerState {
  const start = createPlayer(7, SEASON, NOW, WORLD);
  return {
    ...start,
    tier: BALANCE.ocean.tier,
    organelles: { ...start.organelles, receptor: 5 },
    spies: 6,
    spiesAt: NOW,
    nextRaidAt: null,
    ...patch,
  };
}

function newcomer(slot: number, since?: number): HumanCard {
  const card = humanCard(createPlayer(8, SEASON, NOW, { worldSeed: 27, slot }));
  const named = { ...card, name: "Nova recens", tier: 6 };
  return since === undefined ? named : { ...named, since };
}

const beside = (state: PlayerState, slot: number, since?: number): PlayerState =>
  withCrowd(state, { cards: [newcomer(slot, since)] });

describe("qui tenait la place à cet instant", () => {
  it("avant l'arrivée du joueur : le nom, la teinte et le camp de l'organisme", () => {
    const alone = player();
    const state = beside(alone, 12, NOW);
    expect(rivalName(state, "o:12", NOW - 1)).toBe(rivalName(alone, "o:12"));
    expect(rivalFace(state, "o:12", NOW - 1)).toEqual(rivalFace(alone, "o:12"));
    expect(isPlayerId(state, "o:12", NOW - 1)).toBe(false);
  });

  it("dès son arrivée, et sans instant demandé : le joueur", () => {
    const state = beside(player(), 12, NOW);
    for (const at of [NOW, undefined]) {
      expect(rivalName(state, "o:12", at)).toBe("Nova recens");
      expect(rivalFace(state, "o:12", at)?.human).toBe(true);
      expect(isPlayerId(state, "o:12", at)).toBe(true);
    }
  });

  it("une vitrine sans date d'arrivée garde son nom à tout instant", () => {
    const state = beside(player(), 12);
    expect(rivalName(state, "o:12", 0)).toBe("Nova recens");
    expect(occupantSince(state, "o:12")).toBe(0);
  });

  it("une place d'invité n'a pas d'organisme : sans nom, mais toujours celle d'un joueur", () => {
    const id = `o:${String(GUEST)}`;
    const state = beside(player(), GUEST, NOW);
    expect(rivalName(state, id, NOW - 1)).toBe("");
    expect(rivalFace(state, id, NOW - 1)).toBeNull();
    expect(isPlayerId(state, id, NOW - 1)).toBe(true);
  });
});

describe("la date d'arrivée d'une vitrine", () => {
  it("se relit telle quelle ; abîmée, elle est oubliée et la vitrine reste", () => {
    const dated = newcomer(12, NOW);
    const read = (since: unknown) => readCrowd({ cards: [{ ...dated, since }] }).cards;
    expect(read(NOW)).toEqual([dated]);
    for (const broken of [-1, 1.5, String(NOW), null]) {
      expect(read(broken)).toEqual([newcomer(12)]);
    }
  });
});

describe("ce qu'on savait de l'ancien occupant", () => {
  const spyOn = (state: PlayerState, rival: string) =>
    applyOrder(state, { type: "spyRival", rival }, state.now);
  const id = oceanRivals(player()).find((rival) => spyOn(player(), rival.id).ok)?.id ?? "";
  const slot = Number(id.slice(2));

  function spied(): PlayerState {
    const done = spyOn(player(), id);
    if (!done.ok) throw new Error(done.error);
    const intel = {
      at: NOW,
      level: 5,
      total: 9,
      sugar: 3,
      bricks: 3,
      proteins: 3,
      defense: 9,
      troopsLow: 1,
      troopsHigh: 2,
      troops: null,
      shieldUntil: 0,
    };
    return { ...done.state, intel: { [id]: intel } };
  }

  it("l'espionnage d'avant l'arrivée est oublié, et la place s'espionne de nouveau", () => {
    const state = beside(spied(), slot, NOW + 1);
    expect(spiedLevel(state, id)).toBe(0);
    const gone = advance(state, NOW + HOUR).state;
    expect(gone.spiedUntil).toEqual({});
    expect(gone.spyLevels).toEqual({});
    expect(gone.intel).toEqual({});
    expect(spyOn(gone, id).ok).toBe(true);
  });

  it("l'espionnage du joueur qui tient encore la place reste", () => {
    for (const since of [NOW, undefined]) {
      const kept = advance(beside(spied(), slot, since), NOW + HOUR).state;
      expect(spiedLevel(kept, id)).toBe(5);
      expect(Object.keys(kept.intel)).toEqual([id]);
    }
  });
});

describe("l'accélération du premier pillage, contre le joueur qui a pris la place", () => {
  const { a, d } = pair(40, 10);
  const id = `o:${String(d.slot)}`;
  const boosts = BALANCE.rivals.raid.newFoeBoosts;
  const arrived = (state: PlayerState, since: number): PlayerState =>
    withCrowd(state, { cards: [{ ...humanCard(d), since }] });

  function duelWon(state: PlayerState): PlayerState {
    const sent = send(state, d, state.troops.hunter);
    if (!sent.ok) throw new Error(sent.error);
    const duel = { attack: "x", attacker: sent.state, defender: d, helpers: [] };
    const fought = resolveDuel(duel).attacker.state;
    const raid = firstSortie(fought, "raid");
    if (raid?.outcome?.won !== true) throw new Error("duel gagné attendu");
    return advance(fought, raid.returnsAt).state;
  }

  const rested = (state: PlayerState): PlayerState => ({
    ...state,
    placeReadyAt: {},
    troops: a.troops,
  });

  it("un ennemi battu avant l'arrivée du joueur ne le compte pas comme battu, même si la partie a été enregistrée depuis", () => {
    const saved = deserializeState(serializeState({ ...a, beatenRivals: [id] }));
    const first = duelWon(arrived(saved, a.now - HOUR));
    expect(boostsKept(first)).toBe(boostsKept(a) + boosts);
    const reread = deserializeState(serializeState(first));
    expect(reread.beatenRivals).toEqual(first.beatenRivals);
    const second = duelWon(arrived(rested(reread), a.now - HOUR));
    expect(boostsKept(second)).toBe(boostsKept(first));
    expect(second.beatenRivals).toEqual(first.beatenRivals);
  });

  it("un pillage de l'organisme rentré après l'arrivée laisse le joueur nouveau", () => {
    const alone = withCrowd(a, { cards: [] });
    const party = partyOf({ hunter: 1 });
    const sent = applyOrder(alone, { type: "sendRaid", rival: id, party }, alone.now);
    if (!sent.ok) throw new Error(sent.error);
    const outcome = { won: true, struck: false, losses: partyOf() };
    const sorties = sent.state.sorties.map((sortie) => ({ ...sortie, outcome }) as Raid);
    const back = sorties[0]?.returnsAt ?? 0;
    const home = advance(arrived({ ...sent.state, sorties }, back - 1), back).state;
    expect(home.beatenRivals).toEqual([id]);
    expect(boostsKept(home)).toBe(boostsKept(a) + boosts);
    expect(boostsKept(duelWon(rested(home)))).toBe(boostsKept(home) + boosts);
  });
});
