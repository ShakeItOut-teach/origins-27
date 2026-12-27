// Le tournoi des APEX côté serveur (ADR 0111 ; spécification du tournoi, parties 4.2 et 11) :
// relire une entrée gardée (règles C-01, B-20), écrire le tournoi d'un monde avec son compte, et
// le chemin `tournoi`, qui ne rend que le monde du joueur, ses rencontres, et jamais l'entrée
// d'un autre ni un identifiant de compte (règles B-14, B-18, C-09).
import {
  advance,
  createPlayer,
  DAY_MS,
  partyOf,
  readTournamentFame,
  tournamentEntry,
  tournamentFame,
  tournamentMeasure,
  tournamentMeeting,
  WORLD_PLACES,
  worldTournament,
} from "@o27/core";
import type { TournamentEntry } from "@o27/core";
import { BALANCE, SEASON_DAYS, TROOP_IDS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFakeDb } from "./fake-db";
import { TOURNAMENT_ENTRY_ROW } from "./tournament.fixture";
import { readEntry, readTournament, tournamentRecord } from "./tournament";
import type { TournamentDeps, TournamentView } from "./tournament";

const START = Date.UTC(2027, 0, 1, 7);
const END = START + SEASON_DAYS * DAY_MS;
const SEED = 27;

/** Un APEX comme le moteur l'écrit à la fermeture. */
function apexEntry(slot: number, more: Partial<TournamentEntry> = {}): TournamentEntry {
  const born = createPlayer(slot, START, START + 2 * DAY_MS, { worldSeed: SEED, slot });
  const state = advance({ ...born, apex: { endsAt: START + 3 * DAY_MS, place: 2 } }, END).state;
  const entry = tournamentEntry(state);
  if (entry === null) throw new Error("pas d'entrée");
  return { ...entry, ...more };
}

/** L'entrée telle qu'elle revient de la base. */
const stored = (entry: TournamentEntry): unknown => JSON.parse(JSON.stringify(entry));

const ENTRIES = [
  apexEntry(3, { banner: "aby" }),
  apexEntry(5, { banner: "aby", apex: { attack: 4000, defense: 900 } }),
  apexEntry(8, { banner: "krk" }),
];
const HUMANS = Array.from({ length: BALANCE.world.organisms }, (_, slot) => slot);

function setup(now = END + 60_000) {
  const db = createFakeDb();
  const logs: unknown[] = [];
  const deps: TournamentDeps = {
    db,
    clock: () => now,
    seasonId: 9,
    seasonStart: START,
    worldSeed: SEED,
    log: (error) => logs.push(error),
  };
  return { db, logs, deps };
}

async function read(t: ReturnType<typeof setup>, player = "joueur-1") {
  const reply = await readTournament(t.deps, player);
  return {
    status: reply.status,
    body: JSON.parse(reply.body ?? "null") as { tournament: TournamentView | null },
  };
}

/** Ce que la base rend pour un monde compté, vu d'une place. */
function counted(place: number, entries: readonly TournamentEntry[] = ENTRIES) {
  const record = tournamentRecord({
    entries,
    worldSeed: SEED,
    seasonStart: START,
    humanSlots: HUMANS,
  });
  return {
    monde: 2,
    place,
    classement: JSON.parse(JSON.stringify(record.classement)) as unknown,
    palmares: JSON.parse(JSON.stringify(record.palmares)) as unknown,
    entrees: entries.map(stored),
  };
}

describe("une entrée du tournoi, relue de la base", () => {
  it("celle que le moteur a faite est reconnue", () => {
    const entry = apexEntry(3);
    expect(readEntry(stored(entry))).toEqual(entry);
  });

  it("l'exemple figé se relit toujours, et le moteur le joue (B-20)", () => {
    // Écrit avant les sortes de cellules arrivées depuis : elles y comptent zéro.
    const entry = readEntry(TOURNAMENT_ENTRY_ROW);
    if (entry === null) throw new Error("exemple figé illisible");
    expect(entry.troops.hunter).toBe(120);
    expect(TROOP_IDS.every((id) => entry.troops[id] >= 0)).toBe(true);
    const meeting = tournamentMeeting(entry, apexEntry(3));
    expect(meeting.points[0] + meeting.points[1]).toBe(3);
  });

  it("un champ inconnu ne passe pas : l'entrée est refaite champ par champ (C-01)", () => {
    const entry = apexEntry(3);
    const good = stored(entry) as Record<string, unknown>;
    const read = readEntry({
      ...good,
      compte: "compte-secret",
      apex: { ...(good.apex as object), slot: 9 },
      troops: { ...(good.troops as object) },
    });
    expect(read).toEqual(entry);
    expect(JSON.stringify(read)).not.toContain("compte");
    expect(JSON.stringify(read)).not.toContain('"slot":9');
    // Une fourche inconnue rend l'entrée illisible ; une fourche absente vaut « aucune branche ».
    expect(readEntry({ ...good, paths: { wings: null } })).toBeNull();
    expect(readEntry({ ...good, paths: {} })?.paths).toEqual({
      breath: null,
      sense: null,
      body: null,
    });
  });

  it("une entrée abîmée ne l'est pas (C-01)", () => {
    const good = stored(apexEntry(3)) as Record<string, unknown>;
    const troops = good.troops as Record<string, number>;
    const broken: unknown[] = [
      null,
      "entrée",
      { ...good, slot: -1 },
      { ...good, lineage: "licorne" },
      { ...good, banner: "pirates" },
      { ...good, human: "oui" },
      { ...good, troops: { ...troops, hunter: -3 } },
      { ...good, troops: { ...troops, dragon: 4 } },
      { ...good, paths: { breath: "inventee", sense: null, body: null } },
      { ...good, attackPercent: Number.NaN },
      { ...good, wall: 1.5 },
      { ...good, apex: { attack: 3 } },
      { ...good, hero: { attack: 1, defense: -1 } },
      { ...good, name: "x".repeat(201) },
    ];
    for (const value of broken) expect(readEntry(value)).toBeNull();
  });
});

describe("le tournoi d'un monde, écrit avec son compte", () => {
  const input = { entries: ENTRIES, worldSeed: SEED, seasonStart: START, humanSlots: [8, 3, 5, 3] };

  it("le classement, le Hall of Fame et la mesure viennent du moteur", () => {
    const world = worldTournament(input);
    const record = tournamentRecord(input);
    expect(record.palmares).toEqual(tournamentFame(world));
    expect(record.mesure).toEqual(tournamentMeasure(world));
    expect(record.classement.simulated).toBe(true);
    expect(record.classement.humains).toEqual([3, 5, 8]);
    expect(record.classement.banners).toEqual(world.banners);
    expect(record.classement.standings.map((row) => row.slot)).toEqual(
      world.standings.map((row) => row.slot),
    );
  });

  it("le classement ne garde ni instant ni entrée (B-18)", () => {
    const text = JSON.stringify(tournamentRecord(input).classement);
    for (const word of ["landedAt", "troops", "paths", "attackPercent", "hero"]) {
      expect(text).not.toContain(word);
    }
  });
});

describe("le chemin tournoi", () => {
  it("avant la fermeture, rien n'est demandé à la base", async () => {
    const t = setup(END - 1);
    expect((await read(t)).body).toEqual({ status: "done", tournament: null });
    expect(t.db.calls).toEqual([]);
  });

  it("sans partie dans la clôture : pas de tournoi", async () => {
    const t = setup();
    t.db.answer("lire_tournoi", () => null);
    expect((await read(t)).body).toEqual({ status: "done", tournament: null });
    expect(t.db.argsOf("lire_tournoi")).toEqual([
      { p_saison: 9, p_joueur: "joueur-1", p_taille_monde: WORLD_PLACES },
    ]);
  });

  it("tant que le monde se compte, il le dit", async () => {
    const t = setup();
    t.db.answer("lire_tournoi", () => ({
      monde: 2,
      place: 3,
      classement: null,
      palmares: null,
      entrees: [],
    }));
    expect((await read(t)).body.tournament).toEqual({ world: 2, counted: false });
  });

  it("un APEX lit le classement de son monde, sa ligne et ses rencontres", async () => {
    const t = setup();
    t.db.answer("lire_tournoi", () => counted(5));
    const reply = await read(t);
    const view = reply.body.tournament;
    if (view === null || !view.counted) throw new Error("tournoi non compté");
    const world = worldTournament({
      entries: ENTRIES,
      worldSeed: SEED,
      seasonStart: START,
      humanSlots: HUMANS,
    });
    expect(view.world).toBe(2);
    expect(view.simulated).toBe(false);
    expect(view.standings).toHaveLength(3);
    expect(view.me).toEqual(view.standings.find((row) => row.slot === 5));
    expect(view.meetings.map((one) => one.opponent)).toEqual([3, 8]);
    expect(view.meetings.reduce((sum, one) => sum + one.points[0], 0)).toBe(
      world.standings.find((row) => row.slot === 5)?.points,
    );
    expect(view.hallOfFame).toEqual(JSON.parse(JSON.stringify(tournamentFame(world))));
    // L'appareil le relit comme le serveur : tel quel (F-01).
    expect(readTournamentFame(view.hallOfFame)).toEqual(view.hallOfFame);
    expect(t.logs).toEqual([]);
  });

  it("un nom choisi arrive avec son espèce, au classement et au Hall of Fame", async () => {
    const t = setup();
    const named = { name: "Mirtal", species: "Lycozoon abyssalis" };
    t.db.answer("lire_tournoi", () => {
      const row = counted(5);
      const kept = row.classement as { standings: object[] };
      const fame = row.palmares as { champion: object };
      return {
        ...row,
        classement: { ...kept, standings: kept.standings.map((one) => ({ ...one, ...named })) },
        palmares: { ...fame, champion: { ...fame.champion, ...named } },
      };
    });
    const view = (await read(t)).body.tournament;
    if (view === null || !view.counted) throw new Error("tournoi non compté");
    expect(view.standings).toEqual(view.standings.map((row) => ({ ...row, ...named })));
    expect(view.hallOfFame?.champion).toMatchObject(named);
  });

  it("le classement et le Hall of Fame sont refaits champ par champ : un champ inconnu part", async () => {
    const t = setup();
    t.db.answer("lire_tournoi", () => {
      const row = counted(5);
      const kept = row.classement as { standings: object[]; banners: object[] };
      const fame = row.palmares as { champion: object };
      return {
        ...row,
        classement: {
          ...kept,
          compte: "compte-secret",
          standings: kept.standings.map((one) => ({ ...one, landedAt: 1 })),
          banners: kept.banners.map((one) => ({ ...one, compte: "compte-secret" })),
        },
        palmares: { ...fame, compte: "compte-secret", champion: { ...fame.champion, slot: 5 } },
      };
    });
    const reply = await readTournament(t.deps, "joueur-1");
    expect(reply.status).toBe(200);
    expect(reply.body).not.toContain("compte-secret");
    expect(reply.body).not.toContain("landedAt");
    expect(t.logs).toEqual([]);
  });

  it("un Hall of Fame abîmé va au journal ; le reste se lit, sans lui", async () => {
    const t = setup();
    t.db.answer("lire_tournoi", () => ({ ...counted(5), palmares: { winner: "aby" } }));
    const view = (await read(t)).body.tournament;
    if (view === null || !view.counted) throw new Error("tournoi non compté");
    expect(view.hallOfFame).toBeNull();
    expect(view.meetings).toHaveLength(2);
    expect(t.logs).toHaveLength(1);
  });

  it("une rencontre se lit du point de vue du joueur : il attaque, puis il défend", async () => {
    const t = setup();
    t.db.answer("lire_tournoi", () => counted(5));
    const view = (await read(t)).body.tournament;
    if (view === null || !view.counted) throw new Error("tournoi non compté");
    const [mine, other] = [ENTRIES[1], ENTRIES[0]];
    if (mine === undefined || other === undefined) throw new Error("entrée perdue");
    const meeting = tournamentMeeting(mine, other);
    const [first, second] = meeting.combats;
    expect(view.meetings[0]).toEqual({
      opponent: 3,
      points: meeting.points,
      left: meeting.left,
      combats: [
        { force: first.force, guard: first.guard, won: first.attackerWon },
        { force: second.force, guard: second.guard, won: !second.attackerWon },
      ],
      third: { mine: meeting.third.to === 0, by: meeting.third.by },
    });
  });

  it("le troisième point est dit par le serveur, avec sa raison (F-01, B-03)", async () => {
    // Deux APEX nus, sortis des eaux au même instant : les troupes sont égales, la place décide.
    const bare = (slot: number) =>
      apexEntry(slot, {
        troops: partyOf(),
        wall: 0,
        apex: { attack: 0, defense: 0 },
        hero: null,
        landedAt: 7,
      });
    const t = setup();
    t.db.answer("lire_tournoi", () => counted(4, [bare(4), bare(6)]));
    const view = (await read(t)).body.tournament;
    if (view === null || !view.counted) throw new Error("tournoi non compté");
    expect(view.meetings[0]?.third).toEqual({ mine: true, by: "slot" });
    const other = setup();
    other.db.answer("lire_tournoi", () => counted(6, [bare(4), bare(6)]));
    const seen = (await read(other)).body.tournament;
    if (seen === null || !seen.counted) throw new Error("tournoi non compté");
    expect(seen.meetings[0]?.third).toEqual({ mine: false, by: "slot" });
    // Les points disent la même chose : deux combats gagnés en défense, et le troisième point.
    expect(view.meetings[0]?.points).toEqual([2, 1]);
  });

  it("ne rend jamais l'entrée d'un autre, ni un identifiant de compte (B-18, C-09)", async () => {
    const t = setup();
    const led = { hero: { attack: 9, defense: 9 }, heroId: "heros-megalodon" } as const;
    const entries = ENTRIES.map((entry) => (entry.slot === 5 ? entry : { ...entry, ...led }));
    t.db.answer("lire_tournoi", () => counted(5, entries));
    const reply = await readTournament(t.deps, "compte-secret");
    const text = reply.body ?? "";
    expect(text).toContain('"counted":true');
    for (const word of [
      "troops",
      "paths",
      "attackPercent",
      "lossesPercent",
      "heroId",
      "heros-megalodon",
      "landedAt",
    ]) {
      expect(text).not.toContain(word);
    }
    expect(text).not.toContain("compte-secret");
  });

  it("une partie restée dans l'eau lit le classement, sans ligne ni rencontre", async () => {
    const t = setup();
    t.db.answer("lire_tournoi", () => ({ ...counted(40), entrees: [] }));
    const view = (await read(t)).body.tournament;
    if (view === null || !view.counted) throw new Error("tournoi non compté");
    expect(view.standings).toHaveLength(3);
    expect(view.me).toBeNull();
    expect(view.meetings).toEqual([]);
  });

  it("une entrée abîmée va au journal ; les autres rencontres se lisent", async () => {
    const t = setup();
    t.db.answer("lire_tournoi", () => {
      const row = counted(5);
      return { ...row, entrees: [{ abimee: true }, ...row.entrees.slice(1)] };
    });
    const view = (await read(t)).body.tournament;
    if (view === null || !view.counted) throw new Error("tournoi non compté");
    expect(view.meetings.map((one) => one.opponent)).toEqual([8]);
    expect(t.logs).toHaveLength(1);
  });

  it("une panne de la base, ou un classement illisible, répond 500 et va au journal", async () => {
    const failing = setup();
    failing.db.fail("lire_tournoi", { message: "panne" });
    expect((await read(failing)).status).toBe(500);
    expect(failing.logs).toEqual([{ message: "panne" }]);
    for (const data of [{ monde: "deux" }, { ...counted(5), classement: { standings: 3 } }]) {
      const t = setup();
      t.db.answer("lire_tournoi", () => data);
      expect((await read(t)).status).toBe(500);
      expect(t.logs).toHaveLength(1);
    }
  });
});
