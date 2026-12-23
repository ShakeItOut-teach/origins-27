// La file des naissances (ADR 0096) : derrière le lot qui naît, des lots payés d'avance
// attendent leur tour ; « +1 » sur la même cellule fille que le dernier lot le grossit.
import { BALANCE, UNDO } from "@o27/data";
import type { Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  MICRO,
  advance,
  applyOrder,
  birthSchedule,
  createPlayer,
  deserializeState,
  serializeState,
  birthsMs,
  trainMs,
  trainingCost,
  trainingRefusal,
  troopsOwned,
  undoClosesAt,
  undoWindow,
} from "./index";
import type { PlayerState } from "./index";
import { birthQueueHasRoom } from "./birth-queue";
import { formerSave } from "./save-former.fixture";

const SEASON = 1_800_000_000_000;

/** Un joueur du palier 4, Centrosome bâti, riche, à l'abri des attaques. */
function player(): PlayerState {
  const now = SEASON + 5 * DAY_MS + 3_600_000;
  const base = createPlayer(7, SEASON, now, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 4,
    counters: { ...base.counters, harvests: 10, organellesBuilt: 3, mutationsChosen: 1 },
    organelles: { ...base.organelles, mitochondrion: 12, vacuole: 6, nursery: 2, nucleus: 4 },
    resources: { sugar: 90_000 * MICRO, bricks: 90_000 * MICRO, proteins: 900 * MICRO },
    shieldUntil: now + 40 * DAY_MS,
    nextRaidAt: now + 40 * DAY_MS,
  };
}

const train = (troop: "hunter" | "armored" | "swift", count = 1): Order => ({
  type: "trainTroop",
  troop,
  count,
});

function ok(state: PlayerState, order: Order, at = state.now): PlayerState {
  const result = applyOrder(state, order, at);
  if (!result.ok) throw new Error(`refusé : ${result.error}`);
  return result.state;
}

/** Les ordres donnés l'un après l'autre, au même instant. */
function orders(state: PlayerState, list: readonly Order[]): PlayerState {
  return list.reduce((current, order) => ok(current, order), state);
}

describe("la file des naissances", () => {
  it("pendant une naissance, « +1 » s'ajoute derrière, payé tout de suite", () => {
    const start = player();
    const busy = ok(start, train("hunter"));
    const queued = ok(busy, train("armored"));
    expect(queued.training).toEqual(busy.training);
    expect(queued.trainingQueue).toEqual([
      { troop: "armored", count: 1, paid: trainingCost("armored", 1) },
    ]);
    expect(queued.resources.bricks).toBe(busy.resources.bricks - trainingCost("armored", 1).bricks);
    expect(troopsOwned(queued)).toBe(2);
  });

  it("« +1 » sur la même cellule fille que le dernier lot grossit ce lot", () => {
    const start = player();
    const three = orders(start, [train("hunter"), train("hunter"), train("hunter")]);
    expect(three.training?.remaining).toBe(3);
    expect(three.trainingQueue).toEqual([]);
    const mixed = orders(three, [train("swift"), train("swift", 4), train("hunter")]);
    expect(mixed.trainingQueue.map((lot) => [lot.troop, lot.count])).toEqual([
      ["swift", 5],
      ["hunter", 1],
    ]);
    expect(mixed.trainingQueue[0]?.paid).toEqual(trainingCost("swift", 5));
  });

  it("la file a une taille : au-delà, un lot d'une autre sorte est refusé, le dernier grossit encore", () => {
    let state = ok(player(), train("hunter"));
    const sorts = ["armored", "swift"] as const;
    for (let index = 0; index < BALANCE.training.queueSize; index++) {
      state = ok(state, train(sorts[index % 2] ?? "swift"));
    }
    expect(state.trainingQueue).toHaveLength(BALANCE.training.queueSize);
    // Des lots de sortes alternées : le dernier dépend de la taille de la file.
    const last = sorts[(BALANCE.training.queueSize - 1) % 2] ?? "swift";
    expect(state.trainingQueue.at(-1)?.troop).toBe(last);
    const other = last === "swift" ? "armored" : "swift";
    expect(applyOrder(state, train(other), state.now)).toEqual({ ok: false, error: "busy" });
    expect(trainingRefusal(state, other, 1)).toBe("busy");
    expect(trainingRefusal(state, last, 1)).toBeNull();
    expect(birthQueueHasRoom(state)).toBe(false);
    expect(birthQueueHasRoom(ok(player(), train("hunter")))).toBe(true);
    expect(ok(state, train(last)).trainingQueue.at(-1)?.count).toBe(2);
  });

  it("le temps d'un lot entier : autant de naissances l'une après l'autre", () => {
    const start = player();
    expect(birthsMs(start, "hunter", 1)).toBe(trainMs(start, "hunter"));
    expect(birthsMs(start, "hunter", 20)).toBe(20 * trainMs(start, "hunter"));
    const lot = birthSchedule(orders(start, [train("hunter", 20)])).at(-1);
    expect(birthsMs(start, "hunter", 20)).toBe((lot?.endsAt ?? 0) - start.now);
  });

  it("la file se vide dans l'ordre : chaque lot commence quand le précédent finit", () => {
    const start = player();
    const queued = orders(start, [train("hunter", 2), train("armored", 3), train("swift")]);
    const schedule = birthSchedule(queued);
    const step = (troop: "hunter" | "armored" | "swift") => trainMs(queued, troop);
    const first = queued.training?.nextAt ?? 0;
    expect(schedule).toEqual([
      { troop: "hunter", count: 2, endsAt: first + step("hunter") },
      { troop: "armored", count: 3, endsAt: first + step("hunter") + 3 * step("armored") },
      {
        troop: "swift",
        count: 1,
        endsAt: first + step("hunter") + 3 * step("armored") + step("swift"),
      },
    ]);
    const end = schedule.at(-1)?.endsAt ?? 0;
    const done = advance(queued, end);
    expect(done.state.training).toBeNull();
    expect(done.state.trainingQueue).toEqual([]);
    expect(done.state.troops).toMatchObject({ hunter: 2, armored: 3, swift: 1 });
    // Un lot rattrapé d'un coup ne fait qu'un événement, avec son nombre et sa dernière heure.
    const births = done.events.flatMap((event) =>
      event.type === "troopBorn"
        ? Array.from({ length: event.count ?? 1 }, () => [event.troop, event.at] as const)
        : [],
    );
    expect(births.map(([troop]) => troop)).toEqual([
      "hunter",
      "hunter",
      "armored",
      "armored",
      "armored",
      "swift",
    ]);
    expect(births.at(-1)?.[1]).toBe(end);
    // À mi-chemin, le lot du milieu naît, le dernier attend toujours.
    const half = advance(queued, first + step("hunter") + step("armored")).state;
    expect(half.training).toMatchObject({ troop: "armored", remaining: 2 });
    expect(half.trainingQueue.map((lot) => lot.troop)).toEqual(["swift"]);
  });

  it("une longue absence rattrape toute la file, en une fois ou naissance par naissance", () => {
    const queued = orders(player(), [
      train("hunter", 40),
      train("armored", 30),
      train("swift", 20),
    ]);
    const end = birthSchedule(queued).at(-1)?.endsAt ?? 0;
    const once = advance(queued, end + 1000).state;
    let state = queued;
    while (state.training !== null) state = advance(state, state.training.nextAt).state;
    const stepwise = advance(state, end + 1000).state;
    expect(serializeState(once)).toBe(serializeState(stepwise));
    expect(once.troops).toMatchObject({ hunter: 40, armored: 30, swift: 20 });
  });
});

describe("annuler dans la file (QV-12)", () => {
  it("annuler retire les dernières cellules ajoutées et rend leur prix", () => {
    const busy = orders(player(), [train("hunter"), train("swift", 2)]);
    const more = ok(busy, train("swift", 3));
    expect(more.undo).toMatchObject({ target: "training", what: "swift", level: 3 });
    const undone = ok(more, { type: "undoStart", target: "training" });
    expect(undone.resources).toEqual(busy.resources);
    expect(undone.trainingQueue).toEqual(busy.trainingQueue);
    expect(undone.training).toEqual(busy.training);
  });

  it("annuler un lot neuf de la file le retire tout entier", () => {
    const busy = ok(player(), train("hunter"));
    const queued = ok(busy, train("armored", 2));
    const undone = ok(queued, { type: "undoStart", target: "training" });
    expect(undone.trainingQueue).toEqual([]);
    expect(undone.resources).toEqual(busy.resources);
  });

  it("annuler un « +1 » ajouté au lot qui naît le raccourcit d'autant", () => {
    const busy = ok(player(), train("hunter", 2));
    const more = ok(busy, train("hunter"));
    const undone = ok(more, { type: "undoStart", target: "training" });
    expect(undone.training).toEqual(busy.training);
    expect(undone.resources).toEqual(busy.resources);
  });

  it("dès qu'une des cellules ajoutées est née, plus rien à annuler", () => {
    const fresh = ok(player(), train("hunter", 3));
    const open = fresh.undo;
    if (open === null || fresh.training === null) throw new Error("rien de lancé");
    // Un lot neuf : la fenêtre se ferme à sa première naissance, comme avant la file.
    expect(undoClosesAt(fresh, open)).toBe(Math.min(open.until, fresh.training.nextAt));
    // Une cellule ajoutée au bout du lot qui naît : elle naît la dernière.
    const two = orders(player(), [train("hunter", 2), train("hunter")]);
    const last = two.undo;
    if (last === null || two.training === null) throw new Error("rien de lancé");
    const lastBirth = two.training.nextAt + 2 * trainMs(two, "hunter");
    // Trois naissances tiennent dans la minute : la fenêtre se ferme à la dernière.
    expect(lastBirth).toBeLessThan(two.now + UNDO.seconds * 1000);
    expect(undoClosesAt(two, last)).toBe(lastBirth);
    // Les deux premières nées, la cellule ajoutée attend encore : on peut toujours l'annuler.
    expect(undoWindow(advance(two, lastBirth - 1).state)).not.toBeNull();
    expect(undoWindow(advance(two, lastBirth).state)).toBeNull();
  });
});

describe("la file dans la sauvegarde (B-20)", () => {
  it("se sauvegarde et se relit à l'identique", () => {
    const queued = orders(player(), [train("hunter"), train("armored", 2), train("swift", 3)]);
    const text = serializeState(queued);
    expect(text).toContain('"trainingQueue":[{"troop":"armored","count":2');
    expect(deserializeState(text)).toEqual(queued);
    expect(serializeState(deserializeState(text))).toBe(text);
  });

  it("une file vide n'est pas écrite ; avant la version 22, il n'y en a pas", () => {
    const busy = ok(player(), train("hunter"));
    expect(serializeState(busy)).not.toContain("trainingQueue");
    const queued = ok(busy, train("armored"));
    const old = formerSave(serializeState(queued), 21);
    expect(deserializeState(old).trainingQueue).toEqual([]);
  });

  it("une file abîmée, ou sans lot qui naît devant elle, est refusée", () => {
    const queued = ok(ok(player(), train("hunter")), train("armored", 2));
    const text = serializeState(queued);
    const lot = /"trainingQueue":\[[^\]]*\]/u;
    expect(text).toMatch(lot);
    for (const bad of [
      '"trainingQueue":7',
      '"trainingQueue":[{"troop":"lion","count":1,"paid":{"sugar":0,"bricks":0,"proteins":0}}]',
      '"trainingQueue":[{"troop":"hunter","count":0,"paid":{"sugar":0,"bricks":0,"proteins":0}}]',
      '"trainingQueue":[{"troop":"hunter","count":1,"paid":{"sugar":-1,"bricks":0,"proteins":0}}]',
    ]) {
      expect(() => deserializeState(text.replace(lot, bad))).toThrow(TypeError);
    }
    const alone = text.replace(/"training":\{[^}]*\}/u, '"training":null');
    expect(() => deserializeState(alone)).toThrow(TypeError);
  });
});
