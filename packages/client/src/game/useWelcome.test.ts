import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { guideDesk } from "./guideDesk";
import { mountLive } from "./liveHooks.fixture";
import { TUTORIALS_KEY } from "./tutorial";
import { useWelcome } from "./useWelcome";
import type { WelcomeView } from "./useWelcome";
import { WELCOME_KEY } from "./welcome";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const T0 = 1_800_000_000_000;
const born = createPlayer(1, T0, T0, { worldSeed: 10, slot: 4 });
const opened = { ...born, heroes: { ...born.heroes, arrival: born.heroes.arrival - 1 } };

function device(saved: Readonly<Record<string, string>> = {}) {
  const data = new Map(Object.entries(saved));
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    },
  });
  return data;
}

function visit(state: PlayerState = born) {
  const live = mountLive(useWelcome, state);
  const view = (): WelcomeView => live.tree() as WelcomeView;
  return { view, set: live.set };
}

afterEach(() => {
  guideDesk().stop();
  vi.unstubAllGlobals();
});

describe("la fenêtre d'accueil du guide (ADR 0235)", () => {
  it("rien avant la naissance ; elle s'ouvre quand la cellule naît", () => {
    device();
    const { view } = visit();
    expect(view().due).toBe(false);
    view().born();
    expect(view().due).toBe(true);
  });

  it("page fermée sans répondre : elle revient à l'ouverture suivante", () => {
    device();
    visit().view().born();
    expect(visit().view().due).toBe(true);
  });

  it("une réponse la ferme pour de bon", () => {
    const data = device();
    const { view } = visit();
    view().born();
    view().answer();
    expect(view().due).toBe(false);
    expect(data.get(WELCOME_KEY)).toBe('"answered"');
    const again = visit();
    expect(again.view().due).toBe(false);
    again.view().born();
    expect(again.view().due).toBe(false);
  });

  it("un accueil resté en attente d'avant le guide : y répondre l'allume, sauf après un refus", () => {
    const answered = (memory: Readonly<Record<string, string>>): boolean => {
      guideDesk().stop();
      device({ [WELCOME_KEY]: '"due"', ...memory });
      const { view } = visit();
      expect([view().due, guideDesk().get().on]).toEqual([true, false]);
      view().answer();
      expect(view().due).toBe(false);
      return guideDesk().get().on;
    };
    expect(answered({})).toBe(true);
    const refused = JSON.stringify({ done: [], skipped: [], refused: true });
    expect(answered({ [TUTORIALS_KEY]: refused })).toBe(false);
  });

  it("« Non merci » garde une seconde chance, une seule (ADR 0289)", () => {
    const refused = JSON.stringify({ done: [], skipped: [], refused: true });
    for (const yes of [true, false]) {
      const data = device({ [WELCOME_KEY]: '"due"', [TUTORIALS_KEY]: refused });
      const { view } = visit();
      view().answer();
      expect([view().due, view().refused, data.get(WELCOME_KEY)]).toEqual([
        false,
        true,
        '"refused"',
      ]);
      expect(visit().view()).toMatchObject({ due: false, refused: true });
      view().born();
      expect(view().due).toBe(false);
      view().again(yes);
      expect([view().refused, guideDesk().get().on]).toEqual([false, yes]);
      expect(visit().view().refused).toBe(false);
      guideDesk().stop();
    }
  });

  it("le premier coffre ouvert la ferme : elle n'annonce plus rien", () => {
    device();
    const { view, set } = visit();
    view().born();
    set(opened);
    expect(view().due).toBe(false);
  });

  it("un coffre ouvert avant la réponse clôt l'accueil : il ne revient pas à la saison suivante", () => {
    const data = device({ [TUTORIALS_KEY]: JSON.stringify({ done: ["Build"], skipped: [] }) });
    data.set(WELCOME_KEY, '"due"');
    const { view, set } = visit();
    expect(view().due).toBe(true);
    set(opened);
    expect(view().due).toBe(false);
    expect(data.get(WELCOME_KEY)).toBe('"answered"');
    set(born);
    view().born();
    expect(view().due).toBe(false);
    data.set(WELCOME_KEY, '"due"');
    visit(opened);
    expect(visit().view().due).toBe(false);
  });

  it("un appareil qui bloque son stockage : la naissance se fait quand même, sans la fenêtre (F-19)", () => {
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new Error("bloqué");
      },
    });
    const { view } = visit();
    expect(() => {
      view().born();
    }).not.toThrow();
    expect(view().due).toBe(false);
  });

  it("une saison nouvelle : qui connaît déjà le guide n'est pas accueilli de nouveau", () => {
    for (const memory of [
      { done: ["Build"], skipped: [] },
      { done: [], skipped: ["Build"] },
    ]) {
      const data = device({ [TUTORIALS_KEY]: JSON.stringify(memory) });
      const { view } = visit();
      view().born();
      expect(view().due).toBe(false);
      expect(data.has(WELCOME_KEY)).toBe(false);
    }
  });
});
