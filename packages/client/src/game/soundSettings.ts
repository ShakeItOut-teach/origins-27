/**
 * Les réglages du son (ADR 0071) : le son activé ou coupé, le volume de la musique, celui des
 * effets. Gardés sur l'appareil ; une valeur absente, ancienne ou abîmée rend les réglages de
 * départ (règle F-19).
 */
import { SOUND_DEFAULTS } from "@o27/data";

export const SOUND_KEY = "o27.son.v1";

export interface SoundSettings {
  readonly on: boolean;
  /** De 0 à 1. */
  readonly music: number;
  /** De 0 à 1. */
  readonly effects: number;
}

type Shelf = Pick<Storage, "getItem" | "setItem">;

/** Un volume ramené entre 0 et 1, au vingtième près : c'est le pas du curseur. */
export function cleanVolume(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.round(Math.min(1, Math.max(0, value)) * 20) / 20;
}

export function readSoundSettings(storage: Shelf): SoundSettings {
  let saved: unknown;
  try {
    saved = JSON.parse(storage.getItem(SOUND_KEY) ?? "null");
  } catch {
    return SOUND_DEFAULTS;
  }
  if (typeof saved !== "object" || saved === null || Array.isArray(saved)) return SOUND_DEFAULTS;
  const found = new Map<string, unknown>(Object.entries(saved));
  const on = found.get("on");
  return {
    on: typeof on === "boolean" ? on : SOUND_DEFAULTS.on,
    music: cleanVolume(found.get("music"), SOUND_DEFAULTS.music),
    effects: cleanVolume(found.get("effects"), SOUND_DEFAULTS.effects),
  };
}

/** `false` si l'appareil refuse d'écrire : le réglage vaut quand même jusqu'à la fermeture. */
export function saveSoundSettings(storage: Shelf, settings: SoundSettings): boolean {
  try {
    storage.setItem(SOUND_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

/** Les réglages partagés entre la fiche « Son » et le moteur, qui se préviennent l'un l'autre. */
export interface SoundSettingsStore {
  readonly get: () => SoundSettings;
  readonly set: (next: SoundSettings) => void;
  readonly subscribe: (listener: () => void) => () => void;
}

/** Sans stockage (l'appareil le refuse), les réglages vivent le temps de l'ouverture. */
export function createSoundSettings(storage: Shelf | null): SoundSettingsStore {
  let current = storage === null ? SOUND_DEFAULTS : readSoundSettings(storage);
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set(next) {
      current = {
        on: next.on,
        music: cleanVolume(next.music, current.music),
        effects: cleanVolume(next.effects, current.effects),
      };
      if (storage !== null) saveSoundSettings(storage, current);
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Les réglages de l'appareil, partagés par la fiche « Son » et le moteur. */
let shared: SoundSettingsStore = createSoundSettings(null);

/** Au démarrage : les réglages sont lus et gardés sur cet appareil. */
export function keepSoundSettingsOn(storage: Shelf | null): void {
  shared = createSoundSettings(storage);
}

export function soundSettings(): SoundSettingsStore {
  return shared;
}
