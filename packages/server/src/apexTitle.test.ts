import { DAY_MS, createPlayer, seasonEndOf, serializeState, withApexTitle } from "@o27/core";
import type { ApexTitle } from "@o27/core";
import { SEASON_DAYS } from "@o27/data";
import { describe, expect, it } from "vitest";
import { readApexTitle } from "./apexTitle";
import { createFakeDb } from "./fake-db";
import { createMemoryRepository } from "./memory";
import { NOW, ORDER_ID, START, setup } from "./router-setup";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const PREVIOUS = START - SEASON_DAYS * DAY_MS;
const OLDER = PREVIOUS - SEASON_DAYS * DAY_MS;
const PLAYER = "10000000-0000-4000-8000-000000000001";
const row = (id: number, start: number) => ({
  id,
  debut: new Date(start).toISOString(),
  graine: 27,
});

function reading(plates: Readonly<Record<string, unknown>>, starts = [PREVIOUS, START]) {
  const db = createFakeDb();
  const logs: unknown[] = [];
  db.seasons(() => starts.map((start, index) => row(index + 1, start)));
  db.plates(() => new Map(Object.entries(plates)));
  const read = () => readApexTitle({ db, log: (error) => logs.push(error) }, START, PLAYER);
  return { db, logs, read };
}

describe("le titre d'APEX, lu dans les planches (ADR 0187)", () => {
  it("la lignée de la planche de la saison juste avant, du joueur lui-même", async () => {
    const t = reading({
      [`${PLAYER}/${String(PREVIOUS)}`]: { lineage: "stegosaur" },
      [`autre/${String(PREVIOUS)}`]: { lineage: "pterosaur" },
    });
    expect(await t.read()).toBe("stegosaur");
    expect(t.db.calls).toEqual([
      {
        kind: "from",
        name: "saisons",
        args: [
          ["select", "id, debut, graine"],
          ["eq", "interrompue", false],
          ["lte", "debut", new Date(START - 1).toISOString()],
          ["order", "debut", { ascending: false }],
          ["limit", 1],
        ],
      },
      {
        kind: "from",
        name: "planches",
        args: [
          ["select", "planche"],
          ["eq", "joueur", PLAYER],
          ["eq", "saison", PREVIOUS],
        ],
      },
    ]);
  });

  it("une planche plus ancienne, ou celle de la saison en cours, ne donne aucun titre", async () => {
    const t = reading(
      {
        [`${PLAYER}/${String(OLDER)}`]: { lineage: "stegosaur" },
        [`${PLAYER}/${String(START)}`]: { lineage: "stegosaur" },
      },
      [OLDER, PREVIOUS, START],
    );
    expect(await t.read()).toBe("none");
  });

  it("une saison interrompue ne compte pas : la planche de celle d'avant donne le titre", async () => {
    const t = reading({ [`${PLAYER}/${String(OLDER)}`]: { lineage: "stegosaur" } });
    t.db.seasons(() => [row(1, OLDER), { ...row(2, PREVIOUS), interrompue: true }, row(3, START)]);
    expect(await t.read()).toBe("stegosaur");
  });

  it("la première saison du jeu : aucun titre, sans regarder les planches", async () => {
    const t = reading({}, [START]);
    expect(await t.read()).toBe("none");
    expect(t.db.argsOf("planches")).toEqual([]);
  });

  it("sans lignée dans la planche de la saison d'avant, aucun titre dès la première lecture", async () => {
    for (const plates of [{}, { [`${PLAYER}/${String(PREVIOUS)}`]: { lineage: "" } }]) {
      const t = reading(plates);
      expect(await t.read()).toBe("none");
      expect(t.logs).toEqual([]);
    }
  });

  it("une planche abîmée, d'une lignée inconnue, ne donne jamais de titre", async () => {
    for (const planche of [null, "stegosaur", [], { lineage: 3 }, { lineage: "licorne" }]) {
      const t = reading({ [`${PLAYER}/${String(PREVIOUS)}`]: planche });
      expect(await t.read()).toBe("none");
    }
  });

  it("une panne de la base va au journal, et le titre reste à lire", async () => {
    const failure = { message: "panne" };
    for (const table of ["saisons", "planches"]) {
      const refused = reading({});
      refused.db.table(table, () => ({ data: null, error: failure }));
      expect(await refused.read()).toBeNull();
      expect(refused.logs).toHaveLength(1);

      const down = reading({});
      down.db.table(table, () => {
        throw new Error("réseau");
      });
      expect(await down.read()).toBeNull();
      expect(down.logs).toEqual([new Error("réseau")]);
    }
    for (const debut of [7, "pas une date"]) {
      const odd = reading({});
      odd.db.table("saisons", () => ({ data: { id: 1, debut, graine: 27 }, error: null }));
      expect(await odd.read()).toBeNull();
      expect(odd.logs).toHaveLength(1);
    }
  });
});

function playing(answers: readonly (ApexTitle | null)[]) {
  const asked: string[] = [];
  const time = { now: START + 60_000 };
  const deps: ServerDeps = {
    repo: createMemoryRepository(),
    clock: () => time.now,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
    apexTitle: (playerId) => {
      asked.push(playerId);
      return Promise.resolve(answers[asked.length - 1] ?? null);
    },
  };
  const title = async () => {
    const reply = await handleState(deps, PLAYER);
    if (reply.status !== "done") throw new Error(reply.status);
    return reply.state.apexTitle;
  };
  const harvest = (n: number) =>
    handleOrder(deps, PLAYER, {
      orderId: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
      order: { type: "harvest", taps: 1 },
    });
  return { deps, asked, time, title, harvest };
}

describe("quand le serveur lit le titre", () => {
  it("à la naissance de la partie, puis plus jamais une fois lu", async () => {
    for (const known of ["triceratops", "none"] as const) {
      const t = playing([known]);
      expect(await t.title()).toBe(known);
      expect(await t.title()).toBe(known);
      await t.harvest(1);
      expect(t.asked).toEqual([PLAYER]);
    }
  });

  it("à une visite suivante si la lecture a échoué ; un ordre ne le redemande pas", async () => {
    const t = playing([null, null, "triceratops"]);
    expect(await t.harvest(1)).toMatchObject({ status: "done", state: { apexTitle: null } });
    await t.harvest(2);
    expect(t.asked).toHaveLength(1);
    expect(await t.title()).toBeNull();
    expect(await t.title()).toBe("triceratops");
    expect(t.asked).toHaveLength(3);
  });

  it("une partie née par un ordre a son titre à temps pour cet ordre", async () => {
    const t = playing(["pterosaur"]);
    const reply = await handleOrder(t.deps, PLAYER, {
      orderId: ORDER_ID,
      order: { type: "choosePortrait", figure: "pterosaur", water: "night", outline: "ferns" },
    });
    expect(reply).toMatchObject({ status: "done", outcome: { ok: true } });
  });

  it("après la fermeture, une partie sans titre ne le cherche plus", async () => {
    const t = playing([null, "triceratops"]);
    await t.title();
    t.time.now = seasonEndOf(START);
    expect(await t.title()).toBeNull();
    expect(t.asked).toHaveLength(1);
  });
});

describe("le titre d'APEX, par la porte d'entrée", () => {
  const PLATE = { lineage: "ankylosaur" };

  it("la visite le lit, l'enregistre, et la vitrine montre l'animal et les fougères", async () => {
    const t = setup();
    t.seasons.push(row(9, PREVIOUS));
    t.plates.set(`${PLAYER}/${String(PREVIOUS)}`, PLATE);
    expect((await t.post("etat")).body).toMatchObject({ state: { apexTitle: "ankylosaur" } });
    await t.settle();
    const [shown] = t.db.argsOf("montrer_vitrine");
    expect(shown).toMatchObject({
      p_carte: { portrait: { figure: "ankylosaur", water: "night", outline: "ferns" } },
    });
    expect(JSON.stringify(shown)).not.toContain("apexTitle");
    expect(t.logs).toEqual([]);
  });

  it("chacun lit ses planches : le compte d'à côté n'a pas de titre", async () => {
    const t = setup();
    t.seasons.push(row(9, PREVIOUS));
    t.plates.set(`40000000-0000-4000-8000-000000000001/${String(PREVIOUS)}`, PLATE);
    expect((await t.post("etat")).body).toMatchObject({ state: { apexTitle: "none" } });
    expect((await t.post("etat", null, "COMPTE")).body).toMatchObject({
      state: { apexTitle: "ankylosaur" },
    });
  });

  it("sans titre, la première visite conclut et la deuxième ne cherche plus rien", async () => {
    const t = setup();
    t.seasons.push(row(9, PREVIOUS));
    const reads = () => ["saisons", "planches"].map((table) => t.db.argsOf(table).length);
    expect((await t.post("etat")).body).toMatchObject({ state: { apexTitle: "none" } });
    expect(reads()).toEqual([2, 1]);
    expect((await t.post("etat")).body).toMatchObject({ state: { apexTitle: "none" } });
    expect(reads()).toEqual([3, 1]);
  });

  it("une partie anonyme sans titre, rendue à relire par le transfert, prend celui du compte", async () => {
    const t = setup();
    t.seasons.push(row(9, PREVIOUS));
    t.plates.set(`40000000-0000-4000-8000-000000000001/${String(PREVIOUS)}`, PLATE);
    const read = withApexTitle(createPlayer(7, START, NOW), "none");
    const played = JSON.parse(serializeState(read)) as Record<string, unknown>;
    t.states.set(PLAYER, { etat: played, version: 4 });
    expect((await t.post("etat")).body).toMatchObject({ state: { apexTitle: "none" } });
    const moved = Object.fromEntries(Object.entries(played).filter(([key]) => key !== "apexTitle"));
    t.states.delete(PLAYER);
    t.states.set("40000000-0000-4000-8000-000000000001", { etat: moved, version: 6 });
    expect((await t.post("etat", null, "COMPTE")).body).toMatchObject({
      created: false,
      state: { apexTitle: "ankylosaur" },
    });
  });

  it("les planches en panne ne coûtent pas la visite", async () => {
    const t = setup();
    t.seasons.push(row(9, PREVIOUS));
    const failure = { message: "planches" };
    t.db.table("planches", () => ({ data: null, error: failure }));
    const reply = await t.post("etat");
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ state: { apexTitle: null } });
    expect(t.logs).toEqual([failure]);
  });

  it("l'appareil ne donne jamais le titre : glissé dans l'ordre, tout est refusé", async () => {
    const t = setup();
    expect(createPlayer(1, START, NOW).apexTitle).toBeNull();
    const order = { type: "choosePortrait", figure: "cell", water: "night", outline: "ferns" };
    const lying = { ...order, apexTitle: "ankylosaur" };
    expect((await t.post("ordre", { orderId: ORDER_ID, order: lying })).body).toEqual({
      status: "invalid",
    });
    expect((await t.post("ordre", { orderId: ORDER_ID, order })).body).toMatchObject({
      status: "done",
      outcome: { ok: false, error: "notEarned" },
      state: { portrait: null, apexTitle: "none" },
    });
  });
});
