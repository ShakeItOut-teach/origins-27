// L'armée figée du joueur, rendue par le chemin `tournoi` pour être dessinée (ADR 0116) : la sienne
// seulement, jamais celle d'un autre (règle B-18) ; relue champ par champ (règle C-01).
import { apexArmy, companionForm, DAY_MS, partyOf } from "@o27/core";
import type { TournamentEntry } from "@o27/core";
import { BALANCE, SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createFakeDb } from "./fake-db";
import { TOURNAMENT_ENTRY_ROW } from "./tournament.fixture";
import { readEntry, readTournament, tournamentRecord } from "./tournament";
import type { TournamentView } from "./tournament";

const START = Date.UTC(2027, 0, 1, 7);
const END = START + SEASON_DAYS * DAY_MS;
const SEED = 27;
const HUMANS = Array.from({ length: BALANCE.world.organisms }, (_, slot) => slot);
const COMPANION = {
  species: 0,
  genes: { metabolism: 0, predation: 5, mobility: 0, resilience: 0 },
};

const readEntryOf = (value: unknown): TournamentEntry => {
  const entry = readEntry(value);
  if (entry === null) throw new Error("entrée illisible");
  return entry;
};

/** Trois APEX bien distincts : leur lignée, leurs cellules et leur héros les reconnaissent. */
const BASE = readEntryOf(TOURNAMENT_ENTRY_ROW);
const ENTRIES: TournamentEntry[] = [
  { ...BASE, slot: 3, lineage: "earlyBird", troops: partyOf({ hunter: 11 }), hero: null },
  {
    ...BASE,
    slot: 5,
    lineage: "tyrannosaur",
    troops: partyOf({ guardian: 40, toxic: 2 }),
    hero: { attack: 9, defense: 9 },
    heroForm: companionForm(COMPANION),
  },
  { ...BASE, slot: 8, lineage: "pterosaur", troops: partyOf({ armored: 77 }), hero: null },
];

function counted(place: number, entrees: readonly unknown[]) {
  const record = tournamentRecord({
    entries: ENTRIES,
    worldSeed: SEED,
    seasonStart: START,
    humanSlots: HUMANS,
  });
  return {
    monde: 2,
    place,
    classement: JSON.parse(JSON.stringify(record.classement)) as unknown,
    palmares: JSON.parse(JSON.stringify(record.palmares)) as unknown,
    entrees,
  };
}

const stored = (entry: TournamentEntry): unknown => JSON.parse(JSON.stringify(entry));

async function viewAt(place: number, entrees: readonly unknown[] = ENTRIES.map(stored)) {
  const db = createFakeDb();
  const logs: unknown[] = [];
  db.answer("lire_tournoi", () => counted(place, entrees));
  const reply = await readTournament(
    {
      db,
      clock: () => END + 60_000,
      seasonId: 9,
      seasonStart: START,
      worldSeed: SEED,
      log: (error) => logs.push(error),
    },
    "joueur-1",
  );
  const body = JSON.parse(reply.body ?? "null") as { tournament: TournamentView | null };
  const view = body.tournament;
  if (view === null || !view.counted) throw new Error("tournoi non compté");
  return { view, text: reply.body ?? "", logs };
}

describe("l'armée figée du joueur, au chemin tournoi", () => {
  it("un APEX reçoit la sienne : lignée, cellules par sorte, héros et sa forme", async () => {
    const { view, logs } = await viewAt(5);
    expect(view.army).toEqual(JSON.parse(JSON.stringify(apexArmy(ENTRIES[1] ?? BASE))));
    expect(view.army).toEqual({
      lineage: "tyrannosaur",
      cells: [
        { troop: "toxic", rank: BALANCE.troops.toxic.rank, count: 2 },
        { troop: "guardian", rank: BALANCE.troops.guardian.rank, count: 40 },
      ],
      companion: { form: companionForm(COMPANION) },
    });
    expect(logs).toEqual([]);
  });

  it("jamais l'armée d'un autre (B-18)", async () => {
    const { view, text } = await viewAt(5);
    // Ni la lignée, ni les cellules des deux autres APEX du monde.
    expect(view.army?.lineage).toBe("tyrannosaur");
    expect(text).not.toContain('"hunter"');
    expect(text).not.toContain('"armored"');
    // Le classement nomme les lignées de tous ; l'armée, elle, ne vient que de l'entrée du joueur.
    const other = await viewAt(3);
    expect(other.view.army?.cells).toEqual([
      { troop: "hunter", rank: BALANCE.troops.hunter.rank, count: 11 },
    ]);
    expect(other.view.army?.companion).toBeNull();
  });

  it("une partie restée dans l'eau, ou sans entrée lisible, n'a pas d'armée", async () => {
    expect((await viewAt(40)).view.army).toBeNull();
    const broken = await viewAt(5, [stored(ENTRIES[0] ?? BASE), { abimee: true }]);
    expect(broken.view.army).toBeNull();
    expect(broken.logs).toHaveLength(1);
  });

  it("une entrée d'avant, sans forme du héros, se dessine avec un héros sans forme (B-20)", async () => {
    // L'exemple figé est à la place 6, avec un héros.
    const { view } = await viewAt(BASE.slot, [TOURNAMENT_ENTRY_ROW]);
    expect(BASE.hero).not.toBeNull();
    expect(view.army?.companion).toEqual({ form: null });
  });

  it("la forme du héros est relue champ par champ : abîmée, l'entrée l'est (C-01)", () => {
    const good = stored(ENTRIES[1] ?? BASE);
    if (typeof good !== "object" || good === null) throw new Error("entrée");
    const form = companionForm(COMPANION);
    expect(readEntry({ ...good, heroForm: { ...form, compte: "x" } })?.heroForm).toEqual(form);
    for (const heroForm of [
      { ...form, stage: 3 },
      { ...form, family: "licorne" },
      { ...form, second: 4 },
      { ...form, pure: "oui" },
      "adulte",
    ]) {
      expect(readEntry({ ...good, heroForm })).toBeNull();
    }
    // Sans héros, une forme n'a pas de sens : elle ne passe pas.
    expect(readEntry({ ...good, hero: null, heroForm: form })).not.toHaveProperty("heroForm");
  });
});
