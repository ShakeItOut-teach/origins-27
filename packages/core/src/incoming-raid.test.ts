/**
 * L'attaque annoncée (ADR 0105) : l'attaquant est fixé à l'instant de l'annonce, son groupe part
 * de sa case et arrive à l'heure prévue, et le combat se fait contre lui.
 */
import { BALANCE } from "@o27/data";
import { describe, expect, it } from "vitest";
import { resolveIncoming } from "./incoming";
import {
  advance,
  createPlayer,
  DAY_MS,
  deserializeState,
  humanCard,
  incomingRaid,
  MICRO,
  nearRivals,
  oceanRivals,
  partyOf,
  playerCell,
  rivalName,
  serializeState,
  withCrowd,
} from "./index";
import type { GameEvent, PlayerState } from "./index";
import { nextDelay } from "./protection";

const HOUR = 3_600_000;
const MINUTE = 60_000;
const SEASON = 1_800_000_000_000;
const T0 = SEASON + DAY_MS + HOUR;
const WARNING = BALANCE.rivals.incoming.warningMinutes * MINUTE;

/** Un joueur du palier 5, dans la goutte, attaqué dans une heure. */
function atTier5(): PlayerState {
  const base = createPlayer(7, SEASON, T0, { worldSeed: 27, slot: 4 });
  const ready: PlayerState = {
    ...base,
    tier: 4,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 4, huntsWon: 1 },
    mutations: ["thrift"],
    organelles: { ...base.organelles, mitochondrion: 1, vacuole: 5, nursery: 3 },
    resources: { sugar: 400 * MICRO, bricks: 200 * MICRO, proteins: 10 * MICRO },
    troops: partyOf({ hunter: 3 }),
  };
  const state = advance(ready, T0).state;
  return { ...state, shieldUntil: T0, nextRaidAt: T0 + HOUR };
}

const fights = (events: readonly GameEvent[]) =>
  events.filter((event) => event.type === "attackRepelled" || event.type === "attackSuffered");

describe("l'annonce fixe l'attaquant (ADR 0105)", () => {
  const home = atTier5();
  const arrives = T0 + HOUR;

  it("rien n'est annoncé avant l'heure de l'alerte ; à cette heure, le rival et son trajet", () => {
    const before = advance(home, arrives - WARNING - 1).state;
    expect(before.incoming).toBeNull();
    const announced = advance(home, arrives - WARNING).state;
    const plan = announced.incoming;
    if (plan === null) throw new Error("annonce attendue");
    const rival = nearRivals(announced).find((entry) => entry.id === plan.rival);
    if (rival === undefined) throw new Error("rival voisin attendu");
    expect(plan).toEqual({
      rival: rival.id,
      from: { x: rival.x, y: rival.y },
      departsAt: arrives - WARNING,
      arrivesAt: arrives,
    });
  });

  it("le combat se fait contre le rival annoncé, même si l'état a changé depuis", () => {
    const announced = advance(home, arrives - WARNING).state;
    const plan = announced.incoming;
    if (plan === null) throw new Error("annonce attendue");
    const other = nearRivals(announced).find((rival) => rival.id !== plan.rival);
    if (other === undefined) throw new Error("un autre voisin attendu");
    const fixed = { ...announced, incoming: { ...plan, rival: other.id } };
    const step = advance(fixed, arrives);
    expect(fights(step.events).map((event) => event.rival)).toEqual([other.id]);
    expect(step.state.incoming).toBeNull();
    // Sans rien toucher, c'est bien le rival annoncé qui vient.
    const plain = advance(announced, arrives);
    expect(fights(plain.events).map((event) => event.rival)).toEqual([plan.rival]);
  });

  it("en une fois ou minute par minute, la même annonce et le même combat", () => {
    let stepped = home;
    const events: GameEvent[] = [];
    for (let at = T0 + MINUTE; at <= arrives + MINUTE; at += MINUTE) {
      const step = advance(stepped, at);
      events.push(...step.events);
      stepped = step.state;
    }
    const once = advance(home, arrives + MINUTE);
    expect(serializeState(stepped)).toBe(serializeState(once.state));
    expect(fights(events)).toEqual(fights(once.events));
  });

  it("un rival qui ne peut plus attaquer fait demi-tour : pas de combat, une autre attaque plus tard", () => {
    const announced = advance(home, arrives - WARNING).state;
    const plan = announced.incoming;
    if (plan === null) throw new Error("annonce attendue");
    // Un voisin qui n'est plus parmi les voisins du joueur (il a déménagé, ou le joueur).
    const gone = { ...announced, incoming: { ...plan, rival: "r:900:900" } };
    const step = advance(gone, arrives);
    expect(fights(step.events)).toEqual([]);
    expect(step.state.incoming).toBeNull();
    expect(step.state.nextRaidAt).toBe(arrives + nextDelay(gone, arrives));
    expect(step.state.counters.rivalFights).toBe(gone.counters.rivalFights);
    // Le rapport dit pourquoi : la cible a disparu de ses voisins. Rien de pris ni de perdu.
    expect(step.events).toContainEqual({
      type: "attackTurnedBack",
      at: arrives,
      rival: "r:900:900",
      reason: "away",
    });
    expect(step.state.reports[0]).toEqual({
      at: arrives,
      kind: "turnback",
      won: true,
      who: "r:900:900",
      sugar: 0,
      bricks: 0,
      proteins: 0,
      lost: 0,
      troops: 0,
      reason: "away",
    });
    // À l'instant de l'arrivée, rien ne bouge dans les réserves ni chez les cellules filles.
    const turned = resolveIncoming(gone, arrives).state;
    expect(turned.resources).toEqual(gone.resources);
    expect(turned.troops).toEqual(gone.troops);
  });

  it("dans la nuit du joueur, personne ne vient : l'annonce tombe, le rival reviendra après", () => {
    const announced = advance(home, arrives - WARNING).state;
    const plan = announced.incoming;
    if (plan === null) throw new Error("annonce attendue");
    const minute = Math.floor((arrives % DAY_MS) / MINUTE) - 30;
    const night = { ...announced, nightStart: (minute + 24 * 60) % (24 * 60) };
    const step = resolveIncoming(night, arrives);
    // Le rapport dit pourquoi : la cible était protégée par sa nuit.
    expect(step.events).toEqual([
      { type: "attackTurnedBack", at: arrives, rival: plan.rival, reason: "night" },
    ]);
    expect(step.state.incoming).toBeNull();
    expect(step.state.nextRaidAt).toBeGreaterThan(arrives);
    // Sans annonce (un appel direct), rien à raconter.
    expect(resolveIncoming({ ...night, incoming: null }, arrives).events).toEqual([]);
  });

  it("une attaque déplacée (bouclier) est annoncée de nouveau, à sa nouvelle heure", () => {
    const announced = advance(home, arrives - WARNING).state;
    const later = arrives + 2 * HOUR;
    const moved = { ...announced, nextRaidAt: later };
    expect(incomingRaid(moved)).toBeNull();
    const reannounced = advance(moved, later - WARNING).state;
    expect(reannounced.incoming?.arrivesAt).toBe(later);
    expect(reannounced.incoming?.departsAt).toBe(later - WARNING);
  });

  it("annoncée trop tard (l'alerte s'est allongée), elle part tout de suite", () => {
    const late = { ...home, now: arrives - 3 * MINUTE };
    const step = advance(late, arrives - 3 * MINUTE);
    expect(step.state.incoming?.departsAt).toBe(arrives - 3 * MINUTE);
  });
});

describe("ce que l'interface lit de l'attaque annoncée (ADR 0105)", () => {
  const home = atTier5();
  const arrives = T0 + HOUR;
  const announced = advance(home, arrives - WARNING).state;

  it("rien avant l'alerte, rien sans annonce", () => {
    expect(incomingRaid(home)).toBeNull();
    expect(incomingRaid({ ...announced, incoming: null })).toBeNull();
  });

  it("dans la goutte : qui vient et quand ; pas de case de l'océan, donc pas de trajet", () => {
    const view = incomingRaid(announced);
    const plan = announced.incoming;
    if (view === null || plan === null) throw new Error("annonce attendue");
    expect(plan.rival.startsWith("r:")).toBe(true);
    expect(view).toMatchObject({
      rival: plan.rival,
      name: rivalName(announced, plan.rival),
      from: null,
      at: null,
      to: playerCell(announced),
      departsAt: arrives - WARNING,
      arrivesAt: arrives,
      progress: 0,
    });
    expect(view.name).not.toBe("");
    expect(incomingRaid(announced, arrives - WARNING / 2)?.progress).toBe(0.5);
  });

  it("dans l'océan, le groupe part de la case de l'organisme et va en ligne droite vers la cellule", () => {
    const now = SEASON + 9 * DAY_MS;
    const born = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
    const ocean = advance(
      { ...born, tier: BALANCE.ocean.tier, shieldUntil: 0, nextRaidAt: now + HOUR },
      now,
    ).state;
    const state = advance(ocean, now + HOUR - WARNING).state;
    const view = incomingRaid(state);
    if (view === null) throw new Error("annonce attendue");
    expect(view.rival.startsWith("o:")).toBe(true);
    const organism = oceanRivals(state).find((rival) => rival.id === view.rival);
    if (organism === undefined) throw new Error("organisme attendu");
    const from = { x: organism.x, y: organism.y };
    const to = playerCell(state);
    expect(view.from).toEqual(from);
    expect(view.at).toEqual(from);
    const half = incomingRaid(state, now + HOUR - WARNING / 2);
    expect(half?.progress).toBe(0.5);
    expect(half?.at).toEqual({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
    expect(incomingRaid(state, now + HOUR + MINUTE)?.at).toEqual(to);
    expect(incomingRaid(state, 0)?.progress).toBe(0);
  });
});

describe("le demi-tour dit pourquoi : cible changée (ADR 0105)", () => {
  const now = SEASON + 9 * DAY_MS;
  const born = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  const ocean = advance(
    { ...born, tier: BALANCE.ocean.tier, shieldUntil: 0, nextRaidAt: now + HOUR },
    now,
  ).state;
  const announced = advance(ocean, now + HOUR - WARNING).state;
  const plan = announced.incoming;
  if (plan === null) throw new Error("annonce attendue");
  const organism = oceanRivals(announced).find((rival) => rival.id === plan.rival);
  if (organism === undefined) throw new Error("organisme attendu");
  const reasons = (state: PlayerState) =>
    advance(state, now + HOUR).events.flatMap((event) =>
      event.type === "attackTurnedBack" ? [event.reason] : [],
    );

  it("sans rien changer, il vient : pas de demi-tour", () => {
    expect(reasons(announced)).toEqual([]);
  });

  it("devenu un allié (sa bannière est celle du joueur) : cible changée", () => {
    const alliance = announced.alliance;
    const banner = organism.banner;
    if (alliance === null || banner === null) throw new Error("bannières attendues");
    const allied = { ...announced, alliance: { ...alliance, banner } };
    expect(reasons(allied)).toEqual(["ally"]);
  });

  it("un vrai joueur a pris sa place : cible changée", () => {
    const slot = Number(plan.rival.slice(2));
    const human = humanCard(createPlayer(9, SEASON, now, { worldSeed: 27, slot }));
    const taken = withCrowd(announced, { cards: [{ ...human, banner: null }] });
    expect(reasons(taken)).toEqual(["human"]);
  });

  it("un joueur arrivé pendant l'annonce n'est pas nommé comme l'attaquant", () => {
    const slot = Number(plan.rival.slice(2));
    const human = humanCard(createPlayer(9, SEASON, now, { worldSeed: 27, slot }));
    const card = { ...human, name: "Nova recens", since: announced.now };
    const taken = withCrowd(announced, { cards: [card] });
    expect(rivalName(taken, plan.rival)).toBe("Nova recens");
    expect(incomingRaid(taken)?.name).toBe(organism.name);
  });
});

describe("l'attaque annoncée dans la sauvegarde (B-20, version 23)", () => {
  const announced = advance(atTier5(), T0 + HOUR - WARNING).state;

  it("écrite puis relue, identique", () => {
    const text = serializeState(announced);
    expect(text).toContain('"incoming":{');
    expect(deserializeState(text)).toEqual(announced);
  });

  it("sans annonce, rien n'est écrit", () => {
    expect(serializeState({ ...announced, incoming: null })).not.toContain("incoming");
  });

  it("une annonce abîmée est refusée", () => {
    const text = serializeState(announced);
    const broken = [
      text.replace(/"rival":"[^"]*"/, '"rival":"x:1"'),
      text.replace(/"departsAt":\d+/, '"departsAt":-1'),
      text.replace(/"departsAt":\d+/, `"departsAt":${String(T0 + 2 * HOUR)}`),
      text.replace(/"from":\{[^}]*\}/, '"from":{"x":1.5,"y":0}'),
      text.replace(/"incoming":\{/, '"incoming":{"extra":1,'),
    ];
    for (const bad of broken.slice(0, 4)) {
      expect(() => deserializeState(bad)).toThrow("sauvegarde invalide : attaque annoncée");
    }
    // Un champ de trop est ignoré, comme partout ailleurs dans la sauvegarde.
    expect(deserializeState(broken[4] ?? "").incoming).toEqual(announced.incoming);
  });
});
