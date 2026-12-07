import { SOUND_DEFAULTS } from "@o27/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SOUND_KEY,
  cleanVolume,
  createSoundSettings,
  keepSoundSettingsOn,
  readSoundSettings,
  saveSoundSettings,
  soundSettings,
} from "./soundSettings";

function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const broken = {
  getItem: () => null,
  setItem: () => {
    throw new Error("plein");
  },
};

afterEach(() => {
  keepSoundSettingsOn(null);
});

describe("les réglages du son sur l'appareil (règle F-19)", () => {
  it("absents : les réglages de départ, le son activé", () => {
    expect(readSoundSettings(memory())).toEqual(SOUND_DEFAULTS);
    expect(SOUND_DEFAULTS.on).toBe(true);
  });

  it("abîmés ou d'une autre forme : les réglages de départ", () => {
    for (const saved of ["{", "[1,2]", "42", "null", '"son"']) {
      expect(readSoundSettings(memory({ [SOUND_KEY]: saved }))).toEqual(SOUND_DEFAULTS);
    }
  });

  it("chaque valeur douteuse est remplacée une à une", () => {
    const saved = JSON.stringify({ on: "oui", music: 3, effects: "fort" });
    expect(readSoundSettings(memory({ [SOUND_KEY]: saved }))).toEqual({
      on: SOUND_DEFAULTS.on,
      music: 1,
      effects: SOUND_DEFAULTS.effects,
    });
  });

  it("un volume est borné et arrondi au pas du curseur", () => {
    expect(cleanVolume(-1, 0.5)).toBe(0);
    expect(cleanVolume(0.42, 0.5)).toBe(0.4);
    expect(cleanVolume(Number.NaN, 0.5)).toBe(0.5);
    expect(cleanVolume(undefined, 0.5)).toBe(0.5);
  });

  it("ce qui est gardé se relit à l'identique", () => {
    const shelf = memory();
    const settings = { on: false, music: 0.2, effects: 0.85 };
    expect(saveSoundSettings(shelf, settings)).toBe(true);
    expect(readSoundSettings(shelf)).toEqual(settings);
  });

  it("un appareil qui refuse d'écrire ne casse rien", () => {
    expect(saveSoundSettings(broken, SOUND_DEFAULTS)).toBe(false);
    const store = createSoundSettings(broken);
    store.set({ on: false, music: 0, effects: 0 });
    expect(store.get().on).toBe(false);
  });
});

describe("les réglages partagés", () => {
  it("un changement est gardé et prévient ceux qui écoutent, jusqu'au départ", () => {
    const shelf = memory();
    const store = createSoundSettings(shelf);
    const heard = vi.fn();
    const stop = store.subscribe(heard);
    store.set({ on: true, music: 0.73, effects: 2 });
    expect(store.get()).toEqual({ on: true, music: 0.75, effects: 1 });
    expect(readSoundSettings(shelf)).toEqual(store.get());
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    store.set(SOUND_DEFAULTS);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("sans stockage, les réglages de départ ; au démarrage, ceux de l'appareil", () => {
    expect(soundSettings().get()).toEqual(SOUND_DEFAULTS);
    const saved = { on: false, music: 0.1, effects: 0.2 };
    keepSoundSettingsOn(memory({ [SOUND_KEY]: JSON.stringify(saved) }));
    expect(soundSettings().get()).toEqual(saved);
  });
});
