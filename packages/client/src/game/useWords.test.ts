import { createPlayer } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";

import { useWords } from "./useWords";

const TERMS_KEY = "o27.termes";

vi.mock("react", async (original) => {
  const real = await original<Record<string, unknown>>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks(real) };
});

const fresh = createPlayer(7, 0, 1_000, { worldSeed: 27, slot: 4 });
const born: PlayerState = { ...fresh, pigment: "cobalt" };
const old: PlayerState = { ...born, organelles: { ...born.organelles, mitochondrion: 3 } };

function words(state: PlayerState, saved: string | null = null, ready = true) {
  const kept = new Map<string, string>(saved === null ? [] : [[TERMS_KEY, saved]]);
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    },
  });
  const live = mountLive((given: PlayerState) => useWords(given, ready), state);
  const now = () => (live.tree() as ReturnType<typeof useWords>)[0];
  return { kept, now, live };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("une partie neuve parle en mots simples (ADR 0289)", () => {
  it("dès l'arrivée, puis après la naissance et au retour", () => {
    const { kept, now, live } = words(fresh);
    expect(now()).toBe(false);
    expect(kept.size).toBe(0);
    live.set(born);
    expect([now(), now(), kept.get(TERMS_KEY)]).toEqual([false, false, "simples"]);
    live.set(old);
    expect(now()).toBe(false);
  });

  it("une partie déjà commencée, sans choix, garde les vrais termes, même la saison d'après", () => {
    const { kept, now, live } = words(old);
    expect([now(), kept.get(TERMS_KEY)]).toEqual([true, "science"]);
    live.set(fresh);
    expect(now()).toBe(true);
  });

  it("le choix du joueur passe avant tout", () => {
    expect(words(fresh, "science").now()).toBe(true);
    expect(words(old, "simples").now()).toBe(false);
    const { kept, now, live } = words(fresh);
    (live.tree() as ReturnType<typeof useWords>)[1](true);
    expect([now(), kept.get(TERMS_KEY)]).toEqual([true, "science"]);
  });

  it("la partie pas encore arrivée ne décide de rien", () => {
    expect(words(old, null, false).kept.size).toBe(0);
  });

  it("un appareil qui refuse d'écrire ne bloque rien", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw new Error("plein");
        },
      },
    });
    const live = mountLive((given: PlayerState) => useWords(given, true), old);
    expect((live.tree() as ReturnType<typeof useWords>)[0]).toBe(true);
  });
});
