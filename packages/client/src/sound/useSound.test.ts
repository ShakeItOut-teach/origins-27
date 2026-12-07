import { DAY_MS, MICRO, createPlayer } from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { SOUND_DEFAULTS, SOUND_EARLY_CUT_MS } from "@o27/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { createPart } from "../game/lazyPart";
import { noteMove } from "../game/noteMove";
import type { Cue } from "../game/soundCues";
import { createSoundSettings } from "../game/soundSettings";
import type { SoundEngine } from "./engine";
import type { Scene } from "./music";
import { PRELOAD_MS, conduct } from "./useSound";
import type { EngineCode, Page } from "./useSound";

const SEASON = 1_800_000_000_000;

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

class FakePage extends EventTarget implements Page {
  hidden = false;
  touch(): void {
    this.dispatchEvent(new Event("pointerdown"));
  }
}

/** Un moteur qui note ce qu'on lui demande. */
function fakeEngine() {
  const log = {
    played: [] as Cue[],
    scenes: [] as Scene[],
    applied: 0,
    woken: 0,
    slept: 0,
    closed: 0,
    age: 0,
  };
  const engine: SoundEngine = {
    apply: () => {
      log.applied += 1;
    },
    play: (cue) => {
      log.played.push(cue);
    },
    setScene: (scene) => {
      log.scenes.push(scene);
    },
    wake: () => {
      log.woken += 1;
    },
    sleep: () => {
      log.slept += 1;
    },
    age: () => log.age,
    close: () => {
      log.closed += 1;
    },
  };
  return { engine, log };
}

/** Un jeu réduit à ce que le chef d'orchestre écoute. */
function fakeStore(start: PlayerState) {
  let state = start;
  const changes = new Set<() => void>();
  const batches = new Set<(events: readonly GameEvent[]) => void>();
  return {
    getState: () => state,
    subscribe(listener: () => void) {
      changes.add(listener);
      return () => changes.delete(listener);
    },
    onEvents(listener: (events: readonly GameEvent[]) => void) {
      batches.add(listener);
      return () => batches.delete(listener);
    },
    set(next: PlayerState) {
      state = next;
      for (const listener of changes) listener();
    },
    emit(events: readonly GameEvent[]) {
      for (const listener of batches) listener(events);
    },
  };
}

function stage(made: SoundEngine | null = fakeEngine().engine) {
  const loads = vi.fn((seed: number) => (seed >= 0 ? made : null));
  const code = createPart<EngineCode>(() => Promise.resolve({ createSoundEngine: loads }));
  const page = new FakePage();
  const store = fakeStore(createPlayer(7, SEASON, SEASON + DAY_MS, { worldSeed: 27, slot: 4 }));
  const settings = createSoundSettings(memory());
  const stop = conduct({ store, settings, device: "phone", page, code });
  return { loads, code, page, store, settings, stop };
}

let shelf = memory();

beforeEach(() => {
  shelf = memory();
  countGesturesOn(shelf);
});

afterEach(() => {
  countGesturesOn(null);
  noteMove({ place: { tab: "cell", rubric: null }, gestures: [] });
  vi.useRealTimers();
});

describe("le chef d'orchestre (ADR 0071)", () => {
  it("aucun son avant le premier geste, même le moteur déjà chargé", async () => {
    const { loads, code } = stage();
    await code.start();
    expect(loads).not.toHaveBeenCalled();
  });

  it("le moteur est préparé en arrière-plan, sans sonner", () => {
    vi.useFakeTimers();
    const { code, loads } = stage();
    expect(code.read().status).toBe("waiting");
    vi.advanceTimersByTime(PRELOAD_MS);
    expect(code.read().status).not.toBe("failed");
    expect(loads).not.toHaveBeenCalled();
  });

  it("au premier geste : le moteur démarre, une seule fois, et note l'ouverture une fois", async () => {
    const { engine, log } = fakeEngine();
    const { loads, code, page } = stage(engine);
    await code.start();
    page.touch();
    page.touch();
    expect(loads).toHaveBeenCalledTimes(1);
    expect(log.applied).toBe(1);
    expect(log.woken).toBe(2);
    expect(log.scenes).toEqual([{ day: 2, moment: "calm" }]);
    expect(pendingGestures(shelf)).toEqual({ sndOnPhone: 1, musQuarter: 1, fxThreeQuarters: 1 });
  });

  it("un premier geste avant le chargement : le moteur démarre dès qu'il arrive", async () => {
    const { loads, code, page } = stage();
    page.touch();
    expect(loads).not.toHaveBeenCalled();
    await code.start();
    await Promise.resolve();
    expect(loads).toHaveBeenCalledTimes(1);
  });

  it("onglet caché : silence ; de retour : le son reprend", async () => {
    const { engine, log } = fakeEngine();
    const { code, page } = stage(engine);
    await code.start();
    page.touch();
    page.hidden = true;
    page.dispatchEvent(new Event("visibilitychange"));
    expect(log.slept).toBe(1);
    page.hidden = false;
    page.dispatchEvent(new Event("visibilitychange"));
    expect(log.woken).toBe(2);
  });

  it("les événements du jeu et les changements de l'état font sonner le moteur", async () => {
    const { engine, log } = fakeEngine();
    const { code, page, store } = stage(engine);
    await code.start();
    page.touch();
    store.emit([{ type: "harvested", at: 0, amount: MICRO }]);
    const now = store.getState();
    const training = { troop: "hunter", remaining: 1, nextAt: now.now + 1000 } as const;
    store.set({ ...now, training });
    noteMove({ place: { tab: "map", rubric: null }, gestures: [] });
    expect(log.played).toEqual(["harvest", "recruit"]);
    expect(log.scenes.at(-1)).toEqual({ day: 2, moment: "map" });
  });

  it("couper le son tôt se mesure, et le réglage passe au moteur", async () => {
    const { engine, log } = fakeEngine();
    const { code, page, settings } = stage(engine);
    await code.start();
    page.touch();
    log.age = (SOUND_EARLY_CUT_MS - 1000) / 1000;
    settings.set({ ...SOUND_DEFAULTS, on: false });
    expect(log.applied).toBe(2);
    expect(pendingGestures(shelf).sndCutEarly).toBe(1);
  });

  it("débranché : plus rien ne joue, le moteur est fermé", async () => {
    const { engine, log } = fakeEngine();
    const { code, page, store, stop } = stage(engine);
    await code.start();
    page.touch();
    stop();
    store.emit([{ type: "harvested", at: 0, amount: MICRO }]);
    page.touch();
    expect(log.played).toEqual([]);
    expect(log.closed).toBe(1);
    expect(log.woken).toBe(1);
  });

  it("débranché avant la fin du chargement : le moteur ne démarre jamais", async () => {
    const { loads, code, page, stop } = stage();
    page.touch();
    stop();
    await code.start();
    await Promise.resolve();
    expect(loads).not.toHaveBeenCalled();
  });

  it("un navigateur sans son : le jeu reste muet, sans rien noter", async () => {
    const { code, page } = stage(null);
    await code.start();
    page.touch();
    expect(pendingGestures(shelf)).toEqual({});
  });
});
