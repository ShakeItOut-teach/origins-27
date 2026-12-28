import { DAY_MS, createPlayer, museumPlate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { FEEDBACK_MAX_LENGTH, FEEDBACK_PER_DAY, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  createMemoryCommunity,
  dayOf,
  describeOrder,
  describeVisit,
  handleFeedback,
} from "./community";
import { createMemoryRepository } from "./memory";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "joueur-alice";
// Le 1er janvier 2027 à minuit, heure universelle.
const START = Date.UTC(2027, 0, 1);

function player(day: number, patch: Partial<PlayerState> = {}): PlayerState {
  const now = START + (day - 1) * DAY_MS + 3_600_000;
  return { ...createPlayer(7, START, now, { worldSeed: 27, slot: 4 }), ...patch };
}

function setup() {
  const time = { now: START + 60_000 };
  const deps: ServerDeps = {
    repo: createMemoryRepository(),
    clock: () => time.now,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  return { deps, time, community: createMemoryCommunity() };
}

describe("le jour d'une visite", () => {
  it("est celui de l'heure universelle, pas celui de l'appareil", () => {
    expect(dayOf(START)).toBe("2027-01-01");
    expect(dayOf(START + DAY_MS - 1)).toBe("2027-01-01");
    expect(dayOf(START + DAY_MS)).toBe("2027-01-02");
  });
});

describe("ce que le serveur note d'une visite", () => {
  const info = { lang: "fr", device: "phone", installed: true, source: "discord" };

  it("le jour, le jour de saison, le palier et ce que l'appareil dit de lui", () => {
    const state = player(3, { tier: 5 });
    const visit = describeVisit(ALICE, state, state.now, { info });
    expect(visit).toMatchObject({
      playerId: ALICE,
      day: "2027-01-03",
      seasonDay: 3,
      tier: 5,
      lang: "fr",
      device: "phone",
      installed: true,
      source: "discord",
    });
    expect(visit.power).toBeGreaterThanOrEqual(0);
  });

  it("une visite sans rien, ou avec n'importe quoi, est notée quand même, sans ces détails", () => {
    const state = player(3);
    for (const body of [null, {}, { info: { lang: "xx" } }, { info: { ...info, extra: 1 } }, 12]) {
      const visit = describeVisit(ALICE, state, state.now, body);
      expect(visit.day).toBe("2027-01-03");
      expect(visit.lang).toBeNull();
      expect(visit.device).toBeNull();
      expect(visit.installed).toBeNull();
      expect(visit.source).toBeNull();
    }
  });

  it("les gestes de la carte d'avant sont encore comptés", () => {
    const state = player(3);
    const gestures = {
      cutMenu: 1,
      cutMenuTable: 2,
      cutMenuCut: 3,
      cutMenuMove: 4,
      cutPickCell: 5,
    };
    expect(describeVisit(ALICE, state, state.now, { info, gestures }).gestures).toEqual(gestures);
  });

  it("les gestes comptés par l'appareil : un geste connu et un compte entier sont gardés", () => {
    const state = player(3);
    expect(
      describeVisit(ALICE, state, state.now, { info, gestures: { goTo: 3 } }).gestures,
    ).toEqual({ goTo: 3 });
    for (const gestures of [undefined, null, 12, [], { goTo: 0 }, { goTo: 1.5 }, { goTo: "3" }]) {
      expect(describeVisit(ALICE, state, state.now, { info, gestures }).gestures).toEqual({});
    }
    // Un geste inconnu (d'un appareil plus récent que le serveur) est laissé, le reste compte.
    const mixed = describeVisit(ALICE, state, state.now, { gestures: { goTo: 2, later: 4 } });
    expect(mixed.gestures).toEqual({ goTo: 2 });
    expect(describeVisit(ALICE, state, state.now, { gestures: { goTo: 5000 } }).gestures).toEqual(
      {},
    );
  });

  it("les liens vers les bâtiments sont comptés : « On y trouve » et « Il vous manque » (ADR 0104)", () => {
    const state = player(3);
    const gestures = { buildingHomeLink: 2, missingBuildingLink: 1 };
    expect(describeVisit(ALICE, state, state.now, { info, gestures }).gestures).toEqual(gestures);
  });

  it("les réponses à l'accueil du guide sont comptées (ADR 0235, C-17)", () => {
    const state = player(1);
    const gestures = { welcomeSeen: 1, welcomeFollow: 1, welcomeNo: 1 };
    expect(describeVisit(ALICE, state, state.now, { info, gestures }).gestures).toEqual(gestures);
  });

  it("le voyage vers le coffre d'une quête est compté : mené, ouvert, dit, coupé, rallumé (ADR 0239)", () => {
    const state = player(3);
    const gestures = {
      questTrip: 4,
      questTripOpen: 3,
      questTripTold: 1,
      questTripOff: 1,
      questTripOn: 1,
    };
    expect(describeVisit(ALICE, state, state.now, { info, gestures }).gestures).toEqual(gestures);
  });

  it("une source qui n'est pas un mot court de notre choix est refusée", () => {
    const state = player(3);
    for (const source of ["Discord", "a b", "x".repeat(25), "<script>"]) {
      const visit = describeVisit(ALICE, state, state.now, { info: { ...info, source } });
      expect(visit.source).toBeNull();
    }
  });

  it("avant l'ouverture du Muséum, aucune planche n'est gardée", () => {
    const state = player(10, { tier: 9 });
    expect(describeVisit(ALICE, state, state.now, null).plate).toBeNull();
  });

  it("le Muséum ouvert, la planche du jour est gardée", () => {
    const state = player(22, { tier: 12 });
    expect(describeVisit(ALICE, state, state.now, null).plate).toEqual(museumPlate(state));
  });

  it("la saison fermée, la visite n'écrit plus la planche : le lot qui fige la partie l'écrit (R-139)", () => {
    for (const tier of [4, 12]) {
      const state = player(SEASON_DAYS + 1, { tier });
      expect(describeVisit(ALICE, state, state.now, null).plate).toBeNull();
    }
  });
});

describe("ce que le serveur note d'un ordre", () => {
  it("son type, et s'il a été accepté ou refusé par les règles", async () => {
    const { deps, time } = setup();
    const body = {
      orderId: "00000000-0000-4000-8000-000000000001",
      order: { type: "harvest", taps: 1 },
    };
    const accepted = await handleOrder(deps, ALICE, body);
    expect(describeOrder(ALICE, time.now, body, accepted)).toMatchObject({
      playerId: ALICE,
      day: "2027-01-01",
      seasonDay: 1,
      tier: 0,
      type: "harvest",
      ok: true,
    });

    const locked = {
      orderId: "00000000-0000-4000-8000-000000000002",
      order: { type: "build", organelle: "mitochondrion" },
    };
    const refused = await handleOrder(deps, ALICE, locked);
    expect(describeOrder(ALICE, time.now, locked, refused)).toMatchObject({
      type: "build",
      ok: false,
    });
  });

  it("le choix d'une branche est noté avec elle : on compte chaque branche, jour par jour (C-17)", async () => {
    const { deps, time } = setup();
    const body = {
      orderId: "00000000-0000-4000-8000-000000000003",
      order: { type: "choosePath", path: "fermentation" },
    };
    const reply = await handleOrder(deps, ALICE, body);
    // La fourche n'est pas ouverte : le refus est noté, avec la branche demandée.
    expect(describeOrder(ALICE, time.now, body, reply)).toMatchObject({
      type: "choosePath:fermentation",
      ok: false,
      error: "locked",
    });
  });

  it("le choix du corps dit aussi l'espèce : souffle et perception déjà pris (C-17, RJ-08)", () => {
    const now = START + 17 * DAY_MS;
    const base = createPlayer(7, START, now, { worldSeed: 27, slot: 4 });
    const order = (path: string) => ({
      orderId: "00000000-0000-4000-8000-000000000005",
      order: { type: "choosePath", path },
    });
    const done = (state: PlayerState, ok: boolean) => ({
      status: "done" as const,
      outcome: ok
        ? { ok: true as const, events: [] }
        : { ok: false as const, error: "locked" as const },
      state,
    });
    const sensed: PlayerState = {
      ...base,
      paths: {
        breath: { path: "fermentation", at: now },
        sense: { path: "ocellus", at: now },
        body: null,
      },
    };
    const chosen: PlayerState = {
      ...sensed,
      paths: { ...sensed.paths, body: { path: "greatPredator", at: now } },
    };
    // Le corps, puis le souffle et la perception : on compte chaque corps et chacune des 27 espèces.
    expect(describeOrder(ALICE, now, order("greatPredator"), done(chosen, true))?.type).toBe(
      "choosePath:greatPredator:fermentation:ocellus",
    );
    // Refusé (la fourche est fermée en ligne) : noté de même, avec le refus.
    expect(describeOrder(ALICE, now, order("shell"), done(sensed, false))).toMatchObject({
      type: "choosePath:shell:fermentation:ocellus",
      ok: false,
    });
    // Sans perception, l'espèce n'est pas complète : le corps seul.
    expect(describeOrder(ALICE, now, order("shell"), done(base, false))?.type).toBe(
      "choosePath:shell",
    );
    // Les deux premières fourches restent notées comme avant.
    expect(describeOrder(ALICE, now, order("ocellus"), done(sensed, false))?.type).toBe(
      "choosePath:ocellus",
    );
  });

  it("une attaque dit, selon la branche de la perception, si sa cible était espionnée (C-17)", () => {
    const now = START + 9 * DAY_MS;
    const base = createPlayer(7, START, now, { worldSeed: 27, slot: 4 });
    const body = (rival: string) => ({
      orderId: "00000000-0000-4000-8000-000000000004",
      order: { type: "sendRaid", rival, party: { hunter: 3, armored: 0, swift: 0 } },
    });
    const done = (state: PlayerState) => ({
      status: "done" as const,
      outcome: { ok: true as const, events: [] },
      state,
    });
    // Sans perception : notée comme avant.
    expect(describeOrder(ALICE, now, body("o:12"), done(base))?.type).toBe("sendRaid");
    const eye: PlayerState = {
      ...base,
      paths: {
        breath: { path: "fermentation", at: now },
        sense: { path: "ocellus", at: now },
        body: null,
      },
      spiedUntil: { "o:12": now + 3_600_000, "o:13": now - 1 },
      spyLevels: { "o:12": 5, "o:13": 5 },
    };
    expect(describeOrder(ALICE, now, body("o:12"), done(eye))?.type).toBe("sendRaid:ocellus:spied");
    // Un rapport passé ne compte plus : l'attaque part à l'aveugle.
    expect(describeOrder(ALICE, now, body("o:13"), done(eye))?.type).toBe("sendRaid:ocellus:blind");
    expect(describeOrder(ALICE, now, body("o:14"), done(eye))?.type).toBe("sendRaid:ocellus:blind");
  });

  it("une attaque d'un joueur qui a pris son corps le dit aussi, à la fin de la clé (C-17, RJ-09)", () => {
    const now = START + 17 * DAY_MS;
    const base = createPlayer(7, START, now, { worldSeed: 27, slot: 4 });
    const body = (rival: string) => ({
      orderId: "00000000-0000-4000-8000-000000000006",
      order: { type: "sendRaid", rival, party: { hunter: 3, armored: 0, swift: 0 } },
    });
    const done = (state: PlayerState) => ({
      status: "done" as const,
      outcome: { ok: true as const, events: [] },
      state,
    });
    const predator: PlayerState = {
      ...base,
      paths: {
        breath: { path: "fermentation", at: now },
        sense: { path: "ocellus", at: now },
        body: { path: "greatPredator", at: now },
      },
      spiedUntil: { "o:12": now + 3_600_000 },
      spyLevels: { "o:12": 5 },
    };
    // On compte les attaques des joueurs du Grand prédateur (et de chaque corps)…
    const spied = describeOrder(ALICE, now, body("o:12"), done(predator))?.type;
    const blind = describeOrder(ALICE, now, body("o:13"), done(predator))?.type;
    expect(spied).toBe("sendRaid:ocellus:spied:greatPredator");
    expect(blind).toBe("sendRaid:ocellus:blind:greatPredator");
    // … en ajoutant, sans renommer (C-16) : les lectures déjà en ligne, `sendRaid:%` et
    // `sendRaid:<perception>:spied%` ou `:blind%`, comptent toujours ces attaques.
    expect(spied?.startsWith("sendRaid:ocellus:spied")).toBe(true);
    expect(blind?.startsWith("sendRaid:ocellus:blind")).toBe(true);
    const shell: PlayerState = {
      ...predator,
      paths: { ...predator.paths, body: { path: "shell", at: now } },
    };
    expect(describeOrder(ALICE, now, body("o:13"), done(shell))?.type).toBe(
      "sendRaid:ocellus:blind:shell",
    );
    // Un autre ordre que l'attaque ne change pas.
    const harvest = {
      orderId: "00000000-0000-4000-8000-000000000007",
      order: { type: "harvest", taps: 1 },
    };
    expect(describeOrder(ALICE, now, harvest, done(predator))?.type).toBe("harvest");
  });

  it("une demande mal formée n'est pas notée", async () => {
    const { deps, time } = setup();
    const reply = await handleOrder(deps, ALICE, { n: 1 });
    expect(reply.status).toBe("invalid");
    expect(describeOrder(ALICE, time.now, { n: 1 }, reply)).toBeNull();
  });
});

describe("donner son avis", () => {
  it("garde la note, le texte, le jour de saison et le palier du joueur", async () => {
    const { deps, community } = setup();
    await handleState(deps, ALICE);
    const reply = await handleFeedback({ ...deps, community }, ALICE, {
      rating: 4,
      text: "  J'aime bien, mais je me perds dans les recherches.  ",
      lang: "fr",
    });
    expect(reply).toEqual({ status: "done" });
    expect(community.feedback()).toEqual([
      {
        playerId: ALICE,
        day: "2027-01-01",
        seasonDay: 1,
        tier: 0,
        rating: 4,
        text: "J'aime bien, mais je me perds dans les recherches.",
        lang: "fr",
      },
    ]);
  });

  it("accepte une note seule, ou un texte seul", async () => {
    const { deps, community } = setup();
    const send = (body: unknown) => handleFeedback({ ...deps, community }, ALICE, body);
    expect(await send({ rating: 5, text: "", lang: "en" })).toEqual({ status: "done" });
    expect(await send({ rating: null, text: "Bravo", lang: "fr" })).toEqual({ status: "done" });
    expect(community.feedback()).toHaveLength(2);
  });

  it("refuse un avis vide, trop long, mal noté ou mal formé", async () => {
    const { deps, community } = setup();
    const send = (body: unknown) => handleFeedback({ ...deps, community }, ALICE, body);
    for (const body of [
      null,
      {},
      { rating: null, text: "   ", lang: "fr" },
      { rating: 6, text: "", lang: "fr" },
      { rating: 0, text: "", lang: "fr" },
      { rating: 2.5, text: "", lang: "fr" },
      { rating: 3, text: "x".repeat(FEEDBACK_MAX_LENGTH + 1), lang: "fr" },
      { rating: 3, text: "ok", lang: "de" },
      { rating: 3, text: "ok", lang: "fr", joueur: "un-autre" },
    ]) {
      expect(await send(body)).toEqual({ status: "invalid" });
    }
    expect(community.feedback()).toHaveLength(0);
  });

  it("au-delà de la limite du jour, répond « trop » sans rien garder ; le lendemain, c'est rouvert", async () => {
    const { deps, time, community } = setup();
    const send = () =>
      handleFeedback({ ...deps, community }, ALICE, { rating: 3, text: "", lang: "fr" });
    for (let n = 0; n < FEEDBACK_PER_DAY; n++) expect(await send()).toEqual({ status: "done" });
    expect(await send()).toEqual({ status: "tooMany" });
    expect(community.feedback()).toHaveLength(FEEDBACK_PER_DAY);
    time.now += DAY_MS;
    expect(await send()).toEqual({ status: "done" });
  });

  it("un joueur qui n'a pas encore de partie peut quand même donner son avis", async () => {
    const { deps, community } = setup();
    const reply = await handleFeedback({ ...deps, community }, "inconnu", {
      rating: 1,
      text: "",
      lang: "en",
    });
    expect(reply).toEqual({ status: "done" });
    expect(community.feedback()[0]).toMatchObject({ tier: 0, seasonDay: 1 });
  });
});
