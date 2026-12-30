// La clôture de la saison (R-139, tâche A2) : après la fermeture, chaque visite (`/etat`) et
// chaque ordre (`/ordre`) fige d'abord un lot de parties, même celles des joueurs qui dorment ;
// une panne ne fait jamais échouer la requête du joueur.
import {
  advance,
  createPlayer,
  DAY_MS,
  deserializeState,
  humanCard,
  museumPlate,
  readCrowd,
  seasonRankKey,
  seasonResult,
  serializeState,
  tournamentEntry,
  withCrowd,
} from "@o27/core";
import { SEASON_CLOSING, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFakeDb } from "./fake-db";
import { createPurge, freezeFirst, frozenRow, purgeBefore } from "./freeze";
import type { FreezeDeps, Taken } from "./freeze";
import { FROZEN_ROW } from "./freeze.fixture";

const START = Date.UTC(2027, 0, 1, 7);
const END = START + SEASON_DAYS * DAY_MS;
const CROWD = readCrowd({ cards: [], taken: {} });

/** Une partie qui dort depuis le troisième jour. */
function sleeper(slot: number, harvests = 1): string {
  const born = createPlayer(slot, START, START + 2 * DAY_MS, { worldSeed: 27, slot });
  return serializeState({ ...born, counters: { ...born.counters, harvests } });
}

function taken(player: string, slot: number, state: unknown = JSON.parse(sleeper(slot))) {
  return { joueur: player, place: slot, prisLe: START + slot, etat: state, version: 3 };
}

/** La même partie, sous la forme que le serveur lit. */
function inner(row: ReturnType<typeof taken>): Taken {
  return {
    player: row.joueur,
    slot: row.place,
    takenAt: row.prisLe,
    state: row.etat,
    version: row.version,
  };
}

function setup(now = END + 60_000, crowd: typeof CROWD | null = CROWD) {
  const db = createFakeDb();
  const logs: unknown[] = [];
  const worlds: number[] = [];
  const deps: FreezeDeps = {
    db,
    clock: () => now,
    seasonId: 9,
    seasonStart: START,
    crowdOfWorld: (world) => {
      worlds.push(world);
      return Promise.resolve(crowd);
    },
    log: (error) => logs.push(error),
  };
  db.answer("ecrire_lot_fige", (args) => (args.p_lignes as unknown[]).length);
  return { db, logs, worlds, deps };
}

describe("figer une partie", () => {
  it("une partie qui dort est avancée jusqu'à la fermeture, puis son résultat est calculé", () => {
    const row = frozenRow(inner(taken("dort", 4)), 2, CROWD, END);
    const expected = advance(withCrowd(deserializeState(sleeper(4)), CROWD), END).state;
    expect(row.joueur).toBe("dort");
    expect(row.version).toBe(3);
    expect(row.etat).toEqual(JSON.parse(serializeState(expected)));
    expect((row.etat as { now: number }).now).toBe(END);
    expect(row.resultat).toEqual(seasonResult(expected));
    expect(row.cle).toBe(
      seasonRankKey(seasonResult(expected), { world: 2, slot: 4, takenAt: START + 4 }),
    );
    expect(row.carte).toEqual(humanCard(expected));
    expect(row.planche).toEqual(museumPlate(expected));
  });

  it("une partie sans récolte est figée sans planche : son compte reste vide", () => {
    const row = frozenRow(inner(taken("vide", 4, JSON.parse(sleeper(4, 0)))), 2, CROWD, END);
    expect(row.planche).toBeNull();
    expect(row.resultat).not.toBeNull();
    expect(row.carte).not.toBeNull();
  });

  it("figer deux fois donne la même ligne : rien n'est tiré au sort", () => {
    expect(frozenRow(inner(taken("dort", 4)), 2, CROWD, END)).toEqual(
      frozenRow(inner(taken("dort", 4)), 2, CROWD, END),
    );
  });

  it("une partie déjà figée à la fermeture n'avance plus", () => {
    const once = frozenRow(inner(taken("dort", 4)), 2, CROWD, END);
    const again = frozenRow(inner(taken("dort", 4, once.etat)), 2, CROWD, END);
    expect(again.etat).toEqual(once.etat);
  });

  it("une partie restée dans l'eau n'entre pas au tournoi des APEX (ADR 0111)", () => {
    expect(frozenRow(inner(taken("dort", 4)), 2, CROWD, END).tournoi).toBeNull();
  });

  it("un APEX entre au tournoi avec sa partie figée à la fermeture, dans la même ligne", () => {
    const born = createPlayer(6, START, START + 2 * DAY_MS, { worldSeed: 27, slot: 6 });
    const apex = { ...born, apex: { endsAt: START + 3 * DAY_MS, place: 2 } };
    const row = frozenRow(inner(taken("apex", 6, JSON.parse(serializeState(apex)))), 2, CROWD, END);
    const expected = advance(withCrowd(apex, CROWD), END).state;
    expect(row.tournoi).not.toBeNull();
    expect(row.tournoi).toEqual(tournamentEntry(expected));
    expect(row.tournoi?.slot).toBe(6);
  });

  it("un exemple figé d'une ligne de fins_de_saison se relit toujours (B-20)", () => {
    const state = deserializeState(JSON.stringify(FROZEN_ROW.etat));
    expect(state.now).toBe(FROZEN_ROW.etat.seasonStart + SEASON_DAYS * DAY_MS);
    expect(seasonResult(state)).toEqual(FROZEN_ROW.resultat);
  });
});

describe("prendre et écrire un lot", () => {
  it("avant la fermeture, rien n'est demandé à la base", async () => {
    const t = setup(END - 1);
    await freezeFirst(t.deps, "moi");
    expect(t.db.calls).toEqual([]);
  });

  it("après la fermeture, un lot du monde que la base donne, écrit en un appel", async () => {
    const t = setup();
    t.db.answer("prendre_lot_a_figer", () => ({
      monde: 3,
      lot: [taken("a", 1), taken("b", 2)],
    }));
    await freezeFirst(t.deps, "moi");
    expect(t.db.argsOf("prendre_lot_a_figer")).toEqual([
      {
        p_saison: 9,
        p_joueur: "moi",
        p_taille_monde: 510,
        p_lot: SEASON_CLOSING.batch,
        p_essais: SEASON_CLOSING.attempts,
        p_reserve_secondes: SEASON_CLOSING.reserveSeconds,
        p_effacer_avant: purgeBefore(END + 60_000),
      },
    ]);
    expect(t.worlds).toEqual([3]);
    expect(t.db.argsOf("ecrire_lot_fige")).toEqual([
      {
        p_saison: 9,
        p_debut: START,
        p_lignes: [
          frozenRow(inner(taken("a", 1)), 3, CROWD, END),
          frozenRow(inner(taken("b", 2)), 3, CROWD, END),
        ],
      },
    ]);
    expect(t.logs).toEqual([]);
  });

  it("une fois la saison assez vieille pour être effacée, plus aucun lot (B-13)", async () => {
    const keep = SEASON_CLOSING.keepDays * DAY_MS;
    const last = setup(END + keep - 1);
    last.db.answer("prendre_lot_a_figer", () => null);
    await freezeFirst(last.deps, "moi");
    expect(last.db.argsOf("prendre_lot_a_figer")).toHaveLength(1);
    // La base reçoit la date d'effacement : à cette heure-là, la saison n'est pas encore effaçable.
    const [args] = last.db.argsOf("prendre_lot_a_figer") as { p_effacer_avant: string }[];
    expect(Date.parse(args?.p_effacer_avant ?? "")).toBeLessThanOrEqual(START);
    const gone = setup(END + keep);
    await freezeFirst(gone.deps, "moi");
    expect(gone.db.calls).toEqual([]);
  });

  it("sans la foule du monde, le lot n'est pas figé : il sera repris", async () => {
    const t = setup(END + 60_000, null);
    t.db.answer("prendre_lot_a_figer", () => ({ monde: 2, lot: [taken("a", 1)] }));
    await freezeFirst(t.deps, "moi");
    expect(t.worlds).toEqual([2]);
    expect(t.db.argsOf("ecrire_lot_fige")).toEqual([]);
  });

  it("une partie illisible va au journal sans bloquer les autres du lot", async () => {
    const t = setup();
    t.db.answer("prendre_lot_a_figer", () => ({
      monde: 1,
      lot: [taken("abime", 1, { version: 99 }), taken("b", 2)],
    }));
    await freezeFirst(t.deps, "moi");
    const [written] = t.db.argsOf("ecrire_lot_fige") as { p_lignes: { joueur: string }[] }[];
    expect(written?.p_lignes.map((row) => row.joueur)).toEqual(["b"]);
    expect(t.logs).toHaveLength(1);
  });

  it("sans place dans la saison, ou un lot vide : rien n'est écrit", async () => {
    for (const answer of [null, { monde: 1, lot: [] }]) {
      const t = setup();
      t.db.answer("prendre_lot_a_figer", () => answer);
      await freezeFirst(t.deps, "moi");
      expect(t.db.argsOf("ecrire_lot_fige")).toEqual([]);
      expect(t.worlds).toEqual([]);
    }
  });

  it("une panne de la base, ou une réponse illisible, va au journal et ne lance rien", async () => {
    const t = setup();
    t.db.fail("prendre_lot_a_figer", { message: "prise" });
    await expect(freezeFirst(t.deps, "moi")).resolves.toBeUndefined();
    t.db.answer("prendre_lot_a_figer", () => ({ monde: 0, lot: [] }));
    await freezeFirst(t.deps, "moi");
    t.db.answer("prendre_lot_a_figer", () => ({ monde: 1, lot: [taken("a", 1)] }));
    t.db.fail("ecrire_lot_fige", { message: "écriture" });
    await freezeFirst(t.deps, "moi");
    t.db.breakDown("prendre_lot_a_figer", new Error("réseau"));
    await freezeFirst(t.deps, "moi");
    expect(t.logs).toHaveLength(4);
  });
});

describe("l'effacement des saisons finies", () => {
  it("toute saison commencée avant la date donnée est finie depuis plus de 30 jours", () => {
    const now = Date.UTC(2027, 2, 15);
    const before = Date.parse(purgeBefore(now));
    expect(before + SEASON_DAYS * DAY_MS + 30 * DAY_MS).toBe(now);
  });

  it("au plus une fois par période et par instance du serveur", () => {
    let now = Date.UTC(2027, 2, 15);
    const purge = createPurge(() => now);
    expect(purge.due()).toEqual({
      p_debut_avant: purgeBefore(now),
      p_limite: SEASON_CLOSING.purgeBatch,
    });
    now += SEASON_CLOSING.purgeEveryMinutes * 60_000 - 1;
    expect(purge.due()).toBeNull();
    now += 1;
    expect(purge.due()).not.toBeNull();
  });
});
