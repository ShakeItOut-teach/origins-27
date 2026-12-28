import { SAVE_VERSION, DAY_MS, createPlayer, deserializeState, serializeState } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { GESTURE_KEEP_DAYS, GESTURE_MAX, PLAIN_PORTRAIT, PORTRAIT } from "@o27/data";
import type { Portrait } from "@o27/data";
import { describe, expect, it } from "vitest";
import { createMemoryRepository } from "./memory";
import { NOW, START, setup } from "./router-setup";
import { handleOrder, handleState } from "./service";
import type { ServerDeps } from "./service";

const ALICE = "10000000-0000-4000-8000-000000000001";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const order = (change: object = {}) => ({
  type: "choosePortrait",
  ...PLAIN_PORTRAIT,
  ...change,
});
const REFUSED = { status: "done", outcome: { ok: false, error: "notEarned" } };
const DONE = { status: "done", outcome: { ok: true } };

function stored(change: (born: PlayerState) => Partial<PlayerState> = () => ({})): string {
  const born = createPlayer(7, START, NOW, { worldSeed: 27, slot: 3 });
  return serializeState({ ...born, ...change(born) });
}

async function served(save: string) {
  const repo = createMemoryRepository();
  await repo.commit({ playerId: ALICE, expectedVersion: 0, state: save, order: null });
  const deps: ServerDeps = {
    repo,
    clock: () => NOW,
    newSeed: () => 42,
    seasonStart: START,
    worldSeed: 27,
  };
  const choose = (n: number, change?: object) =>
    handleOrder(deps, ALICE, { orderId: id(n), order: order(change) });
  const kept = async () => {
    const row = await repo.load(ALICE);
    if (row === null) throw new Error("partie attendue");
    return deserializeState(row.state).portrait;
  };
  return { deps, choose, kept };
}

describe("choosePortrait, par le serveur (ADR 0187)", () => {
  it("se choisit dès la naissance de la partie, et la visite suivante le rend", async () => {
    const { deps } = await served(stored());
    const born = await handleOrder(deps, "nouveau", {
      orderId: id(1),
      order: order({ water: "cobalt", outline: "cilia" }),
    });
    expect(born).toMatchObject(DONE);
    expect(await handleState(deps, "nouveau")).toMatchObject({
      state: { portrait: { figure: "cell", water: "cobalt", outline: "cilia" } },
    });
  });

  it("ce qui n'est pas gagné est refusé, et l'ancien choix reste", async () => {
    const { choose, kept } = await served(stored());
    expect(await choose(1, { water: "ochre" })).toMatchObject(DONE);
    const before = await kept();
    let n = 1;
    for (const change of [
      { figure: "heros-megalodon" },
      { figure: "tyrannosaur" },
      { outline: "cuirass" },
      { outline: "ferns" },
      { water: "violet", outline: "ferns" },
    ]) {
      n += 1;
      expect(await choose(n, change)).toMatchObject(REFUSED);
      expect(await kept()).toEqual(before);
    }
  });

  it("un mot inconnu, en trop ou manquant : ordre mal formé, rien n'est écrit", async () => {
    const { deps, choose, kept } = await served(stored());
    let n = 0;
    for (const change of [
      { figure: "licorne" },
      { figure: "" },
      { figure: ["cell"] },
      { figure: "__proto__" },
      { water: 220 },
      { outline: null },
      { photo: "https://exemple.fr/a.png" },
      { attacksRepelled: 10 },
    ]) {
      n += 1;
      expect(await choose(n, change)).toEqual({ status: "invalid" });
    }
    const bare = { orderId: id(50), order: { type: "choosePortrait" } };
    expect(await handleOrder(deps, ALICE, bare)).toEqual({ status: "invalid" });
    expect(await kept()).toBeNull();
  });

  it("un héros trouvé et une cuirasse gagnée passent", async () => {
    const save = stored((born) => ({
      heroes: {
        ...born.heroes,
        owned: { "heros-limule": { level: 1, stars: 0, experience: 0 } },
      },
      counters: { ...born.counters, attacksRepelled: PORTRAIT.cuirassRepelled },
    }));
    const { choose, kept } = await served(save);
    expect(await choose(1, { figure: "heros-limule", outline: "cuirass" })).toMatchObject(DONE);
    expect(await kept()).toEqual({ figure: "heros-limule", water: "night", outline: "cuirass" });
  });

  it("rejoué, l'ordre rend sa première réponse sans défaire le choix d'après (B-05)", async () => {
    const { choose, kept } = await served(stored());
    await choose(1, { water: "ochre" });
    await choose(2, { water: "violet" });
    expect(await choose(1, { water: "ochre" })).toMatchObject({ ...DONE, replayed: true });
    expect((await kept())?.water).toBe("violet");
  });

  it("deux choix au même instant : les deux passent, l'un après l'autre, sans mélange (B-06)", async () => {
    const { choose, kept } = await served(stored());
    const one: Portrait = { figure: "cell", water: "ochre", outline: "cilia" };
    const other: Portrait = { figure: "cell", water: "violet", outline: "membrane" };
    expect(await Promise.all([choose(1, one), choose(2, other)])).toMatchObject([DONE, DONE]);
    expect([one, other]).toContainEqual(await kept());
  });

  it("une partie de la version 38 déjà en base choisit sans rien perdre", async () => {
    const old = stored((born) => ({ pigment: "madder", tier: born.tier })).replace(
      `"version":${String(SAVE_VERSION)}`,
      '"version":38',
    );
    const { choose, kept } = await served(old);
    expect(await choose(1, { water: "ochre" })).toMatchObject({
      ...DONE,
      state: { version: SAVE_VERSION, pigment: "madder", apexTitle: null },
    });
    expect((await kept())?.water).toBe("ochre");
  });

  it("la saison fermée, le portrait ne change plus", async () => {
    const { deps, kept } = await served(stored());
    const after = { ...deps, clock: () => START + 27 * DAY_MS };
    expect(await handleOrder(after, ALICE, { orderId: id(1), order: order() })).toEqual({
      status: "closed",
    });
    expect(await kept()).toBeNull();
  });
});

describe("les mesures de la photo (C-17)", () => {
  const measured = (p_gestes: Readonly<Record<string, number>>) => ({
    p_jour: "2027-01-04",
    p_palier: 0,
    p_gestes,
    p_plafond: GESTURE_MAX,
    p_garder_jours: GESTURE_KEEP_DAYS,
  });
  function choosing() {
    const t = setup();
    const post = (n: number, change: object) =>
      t.post("ordre", { orderId: id(n), order: order(change) });
    return { t, post };
  }

  it("ne compte que les mots changés : cinq eaux de suite, cinq eaux, et rien pour le même choix", async () => {
    const { t, post } = choosing();
    const waters = ["ochre", "cobalt", "violet", "madder", "sapGreen"];
    for (const [index, water] of waters.entries()) await post(index + 1, { water });
    await post(6, { water: "sapGreen" });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual(
      ["waterOchre", "waterCobalt", "waterViolet", "waterMadder", "waterSapGreen"].map((name) =>
        measured({ [name]: 1 }),
      ),
    );
  });

  it("un premier choix se compare à ce qui se montrait déjà : l'APEX dans ses fougères", async () => {
    const { t, post } = choosing();
    const save = stored(() => ({ apexTitle: "stegosaur" }));
    t.states.set(ALICE, { etat: JSON.parse(save) as unknown, version: 1 });
    await post(1, { figure: "stegosaur", outline: "ferns" });
    await post(2, { figure: "cell", outline: "ferns" });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual([measured({ figureCell: 1 })]);
  });

  it("un choix dont l'écriture échoue n'est pas compté ; l'essai suivant l'est, une fois", async () => {
    const { deps } = await served(stored());
    const told: (string | undefined)[] = [];
    let refusals = 1;
    const repo = {
      ...deps.repo,
      commit: (change: Parameters<typeof deps.repo.commit>[0]) => {
        refusals -= 1;
        return refusals >= 0 ? Promise.resolve(false) : deps.repo.commit(change);
      },
    };
    const watched: ServerDeps = {
      ...deps,
      repo,
      onAccepted: (before, after) => told.push(before.portrait?.water, after.portrait?.water),
    };
    const send = (change: object) =>
      handleOrder(watched, ALICE, { orderId: id(1), order: order(change) });
    expect(await send({ water: "ochre" })).toMatchObject(DONE);
    expect(await send({ water: "ochre" })).toMatchObject({ ...DONE, replayed: true });
    expect(told).toEqual([undefined, "ochre"]);
  });

  it("compte la figure, l'eau et le contour d'un choix accepté, une fois, sans le joueur", async () => {
    const { t, post } = choosing();
    await post(1, { water: "sapGreen", outline: "cilia" });
    await post(1, { water: "sapGreen", outline: "cilia" });
    await post(2, { outline: "ferns" });
    await post(3, { outline: "photo" });
    await t.post("ordre", { orderId: id(4), order: { type: "harvest", taps: 1 } });
    await t.settle();
    expect(t.db.argsOf("noter_gestes")).toEqual([measured({ waterSapGreen: 1, outlineCilia: 1 })]);
    expect(t.db.argsOf("noter_refus")).toEqual([{ p_jour: "2027-01-04", p_code: "notEarned" }]);
  });
});
