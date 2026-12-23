import { createPlayer, seasonEndsAt } from "@o27/core";
import type { MuseumPlate } from "@o27/core";
import type * as React from "react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { MuseumSheet } from "./ApexSheets";
import { walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const KEY = "o27.museum.v1";
const OLD_KEY = "o27.museum";

const fresh = createPlayer(3, 0, 1000);
const finished = { ...fresh, now: seasonEndsAt(fresh) };

function shownSeasons(storage: () => Pick<Storage, "getItem" | "setItem">): number[] {
  vi.stubGlobal("window", {
    get localStorage() {
      return storage();
    },
  });
  const view = mountLive(MuseumSheet, {
    state: finished,
    lang: "fr",
    onClose: () => undefined,
    loadPlates: null,
  });
  const shown = walk(view.tree()).find(
    (one) => (one.props as { readonly plates?: unknown }).plates !== undefined,
  ) as ReactElement<{ readonly plates: readonly MuseumPlate[] }> | undefined;
  return (shown?.props.plates ?? []).map((plate) => plate.season);
}

function device(kept: string | null, setItem?: () => void, key = KEY) {
  const items = new Map(kept === null ? [] : [[key, kept]]);
  return {
    items,
    shelf: () => ({
      getItem: (key: string) => items.get(key) ?? null,
      setItem: setItem ?? ((key: string, value: string) => void items.set(key, value)),
    }),
  };
}

const refuse = (): never => {
  throw new Error("QuotaExceededError");
};

describe("la planche de la saison finie, gardée sur l'appareil (F-19)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("un stockage plein : le Muséum s'ouvre et montre quand même la planche", () => {
    const [mine] = shownSeasons(device(null).shelf);
    expect(mine).toBeDefined();
    expect(shownSeasons(device(null, refuse).shelf)).toEqual([mine]);
  });

  it("un stockage bloqué, dont le seul accès lève une erreur : pareil", () => {
    expect(shownSeasons(refuse)).toHaveLength(1);
  });

  it("rien, ou une valeur abîmée : la planche entre, seule", () => {
    for (const kept of [null, "{abîmé", '{"season":1}', "[null]", '[{"season":1}]']) {
      const phone = device(kept);
      expect(shownSeasons(phone.shelf)).toHaveLength(1);
      expect(JSON.parse(phone.items.get(KEY) ?? "null")).toHaveLength(1);
    }
  });

  it("les planches gardées avant, sous la même clé, restent (C-16)", () => {
    const phone = device(null);
    const [mine = 0] = shownSeasons(phone.shelf);
    const [plate] = JSON.parse(phone.items.get(KEY) ?? "[]") as MuseumPlate[];
    const older = device(JSON.stringify([{ ...plate, season: mine - 1 }]));
    expect(shownSeasons(older.shelf)).toEqual([mine, mine - 1]);
    const written = JSON.parse(older.items.get(KEY) ?? "[]") as MuseumPlate[];
    expect(written.map((one) => one.season)).toEqual([mine, mine - 1]);
  });

  it("les planches gardées sous l'ancien nom sont relues, puis écrites sous `o27.museum.v1`, l'ancienne clé intacte", () => {
    const phone = device(null);
    const [mine = 0] = shownSeasons(phone.shelf);
    const [plate] = JSON.parse(phone.items.get(KEY) ?? "[]") as MuseumPlate[];
    const kept = JSON.stringify([{ ...plate, season: mine - 1 }]);
    const older = device(kept, undefined, OLD_KEY);
    expect(shownSeasons(older.shelf)).toEqual([mine, mine - 1]);
    const written = JSON.parse(older.items.get(KEY) ?? "[]") as MuseumPlate[];
    expect(written.map((one) => one.season)).toEqual([mine, mine - 1]);
    expect(older.items.get(OLD_KEY)).toBe(kept);
  });
});
