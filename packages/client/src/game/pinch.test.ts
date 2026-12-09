import { describe, expect, it } from "vitest";
import {
  PINCH_KEY,
  createPinchSetting,
  pinchAllowed,
  readPinch,
  savePinch,
  viewportContent,
} from "./pinch";
import page from "../../index.html?raw";

/**
 * Le zoom à deux doigts (demande du propriétaire du 09/12/2026) : coupé dans l'application
 * installée, où il gênait ; on peut le rallumer dans « Ma partie ». Le navigateur le garde.
 */
function shelf(start: Record<string, string> = {}) {
  const items = new Map(Object.entries(start));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

describe("le zoom à deux doigts", () => {
  it("dans le navigateur, toujours permis ; dans l'application, seulement rallumé", () => {
    expect(pinchAllowed(false, null)).toBe(true);
    expect(pinchAllowed(false, false)).toBe(true);
    expect(pinchAllowed(true, null)).toBe(false);
    expect(pinchAllowed(true, false)).toBe(false);
    expect(pinchAllowed(true, true)).toBe(true);
  });

  it("le choix se garde sur l'appareil ; une valeur abîmée vaut « pas de choix »", () => {
    const storage = shelf();
    expect(readPinch(storage)).toBeNull();
    expect(savePinch(storage, true)).toBe(true);
    expect(readPinch(storage)).toBe(true);
    savePinch(storage, false);
    expect(readPinch(storage)).toBe(false);
    expect(readPinch(shelf({ [PINCH_KEY]: "peut-être" }))).toBeNull();
    const locked = {
      getItem: (): string | null => {
        throw new Error("stockage refusé");
      },
      setItem: () => undefined,
    };
    expect(readPinch(locked)).toBeNull();
  });

  it("un appareil qui refuse d'écrire : le choix vaut quand même jusqu'à la fermeture", () => {
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error("plein");
      },
    };
    const applied: boolean[] = [];
    const store = createPinchSetting(broken, true, (allowed) => applied.push(allowed));
    store.set(true);
    expect(store.get()).toBe(true);
    expect(applied).toEqual([false, true]);
  });

  it("le réglage s'applique dès l'ouverture, puis à chaque changement, et prévient l'écran", () => {
    const storage = shelf({ [PINCH_KEY]: "on" });
    const applied: boolean[] = [];
    const store = createPinchSetting(storage, true, (allowed) => applied.push(allowed));
    let told = 0;
    store.subscribe(() => {
      told += 1;
    });
    expect(store.get()).toBe(true);
    store.set(false);
    expect(applied).toEqual([true, false]);
    expect(told).toBe(1);
    expect(readPinch(storage)).toBe(false);
  });

  it("zoom coupé : la page le dit au téléphone ; permis : la page d'origine, mot pour mot", () => {
    expect(page).toContain(`<meta name="viewport" content="${viewportContent(true)}" />`);
    expect(viewportContent(false)).toContain("user-scalable=no");
    expect(viewportContent(false)).toContain("maximum-scale=1");
  });
});
