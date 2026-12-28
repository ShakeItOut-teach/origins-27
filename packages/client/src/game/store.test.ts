import { MICRO, applyOrder, createPlayer, deserializeState, serializeState } from "@o27/core";
import { describe, expect, it } from "vitest";
import { createStore } from "./store";
import { formatAway, initialLang } from "./text";

function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const SAVE_KEY = "o27.partie-locale.v1";

/** Une partie sauvegardée avec une centrale, quittée à l'instant 1000. */
function savedWithPlant(): string {
  const start = createPlayer(7, 0, 1000);
  return serializeState({
    ...start,
    tier: 1,
    counters: { ...start.counters, harvests: 10, organellesBuilt: 1 },
    organelles: { ...start.organelles, mitochondrion: 1 },
  });
}

/** Une partie quittée à l'instant 1000, la centrale en chantier. */
function savedBuilding(): string {
  const start = createPlayer(7, 0, 1000);
  const ordered = applyOrder(
    {
      ...start,
      tier: 1,
      counters: { ...start.counters, harvests: 10 },
      resources: { ...start.resources, sugar: 40 * MICRO },
    },
    { type: "build", organelle: "mitochondrion" },
    1000,
  );
  if (!ordered.ok) throw new Error("chantier attendu");
  return serializeState(ordered.state);
}

describe("retour du joueur", () => {
  it("raconte un chantier fini pendant l'absence, et ce qui a été gagné", () => {
    const store = createStore({
      clock: () => 1000 + 8 * 3_600_000,
      storage: memory({ [SAVE_KEY]: savedBuilding() }),
      newSeed: () => 1,
    });
    store.start()();
    const absence = store.getAbsence();
    expect(absence?.elapsedMs).toBe(8 * 3_600_000);
    expect(absence?.constructionsDone).toEqual([{ organelle: "mitochondrion", level: 1 }]);
    expect(absence?.gained.sugar).toBeGreaterThan(0);
  });

  it("ne raconte pas la seule production, même après une longue absence", () => {
    const store = createStore({
      clock: () => 1000 + 8 * 3_600_000,
      storage: memory({ [SAVE_KEY]: savedWithPlant() }),
      newSeed: () => 1,
    });
    store.start()();
    expect(store.getAbsence()).toBeNull();
  });

  it("un bilan vu ne revient pas : l'appareil pose le cliché à l'ouverture et à chaque ordre", () => {
    const time = { now: 1000 + 8 * 3_600_000 };
    const storage = memory({ [SAVE_KEY]: savedBuilding() });
    const first = createStore({ clock: () => time.now, storage, newSeed: () => 1 });
    first.start()();
    expect(first.getAbsence()).not.toBeNull();
    const kept = (): number | undefined =>
      deserializeState(storage.getItem(SAVE_KEY) ?? "").presence?.at;
    expect(kept()).toBe(time.now);

    time.now += 3_600_000;
    const again = createStore({ clock: () => time.now, storage, newSeed: () => 1 });
    const stop = again.start();
    expect(again.getAbsence()).toBeNull();
    time.now += 1000;
    expect(again.send({ type: "choosePigment", pigment: "madder" })).toMatchObject({ ok: true });
    expect(kept()).toBe(time.now);
    stop();
  });

  it("sans serveur, une partie retirée du stockage s'y range de nouveau", () => {
    const items = new Map([[SAVE_KEY, savedBuilding()]]);
    const storage = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    };
    const stop = createStore({ clock: () => 2000, storage, newSeed: () => 1 }).start();
    items.delete(SAVE_KEY);
    stop();
    expect(items.has(SAVE_KEY)).toBe(true);
  });

  it("ne dit rien à un nouveau joueur", () => {
    const store = createStore({ clock: () => 5000, storage: memory(), newSeed: () => 1 });
    store.start()();
    expect(store.getAbsence()).toBeNull();
  });

  it("ne dit rien si rien n'a été gagné", () => {
    const store = createStore({
      clock: () => 1000 + 8 * 3_600_000,
      storage: memory({ [SAVE_KEY]: serializeState(createPlayer(7, 0, 1000)) }),
      newSeed: () => 1,
    });
    store.start()();
    expect(store.getAbsence()).toBeNull();
  });
});

describe("textes", () => {
  it("arrondit les longues durées", () => {
    expect(formatAway(12 * 60_000, "fr")).toBe("12 min");
    expect(formatAway(8 * 3_600_000 + 5, "fr")).toBe("8 h");
    expect(formatAway(3 * 86_400_000, "fr")).toBe("3 j");
    expect(formatAway(3 * 86_400_000, "en")).toBe("3 d");
  });

  it("préfère la langue choisie à celle de l'appareil", () => {
    expect(initialLang(memory({ "o27.langue": "en" }), ["fr-FR"])).toBe("en");
    expect(initialLang(memory(), ["fr-FR"])).toBe("fr");
    expect(initialLang(memory({ "o27.langue": "xx" }), ["de"])).toBe("en");
  });

  it("un stockage absent ou qui lève : la langue de l'appareil", () => {
    const refused = {
      getItem: () => {
        throw new Error("stockage refusé");
      },
    };
    expect(initialLang(null, ["fr-FR"])).toBe("fr");
    expect(initialLang(refused, ["fr-FR"])).toBe("fr");
    expect(initialLang(refused, ["de"])).toBe("en");
  });
});
