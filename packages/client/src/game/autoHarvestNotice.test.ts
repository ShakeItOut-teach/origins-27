import { describe, expect, it } from "vitest";
import {
  AUTO_HARVEST_UNDERSTOOD_KEY,
  readUnderstood,
  saveUnderstood,
  showsNotice,
} from "./autoHarvestNotice";

/** Un stockage d'appareil en mémoire ; `broken` le fait refuser de lire et d'écrire. */
function shelf(broken = false) {
  const kept = new Map<string, string>();
  return {
    kept,
    getItem: (key: string): string | null => {
      if (broken) throw new Error("bloqué");
      return kept.get(key) ?? null;
    },
    setItem: (key: string, value: string): void => {
      if (broken) throw new Error("plein");
      kept.set(key, value);
    },
  };
}

describe("la fenêtre de la récolte automatique (demande du propriétaire, 14/12/2026)", () => {
  it("s'ouvre quand on l'active, pas quand on l'arrête, ni si l'ordre est refusé", () => {
    expect(showsNotice({ on: true, accepted: true, understood: false })).toBe(true);
    expect(showsNotice({ on: false, accepted: true, understood: false })).toBe(false);
    expect(showsNotice({ on: true, accepted: false, understood: false })).toBe(false);
  });

  it("« J'ai compris » coché : elle ne s'ouvre plus jamais sur cet appareil", () => {
    const device = shelf();
    expect(readUnderstood(device)).toBe(false);
    expect(saveUnderstood(device)).toBe(true);
    expect(device.kept.get(AUTO_HARVEST_UNDERSTOOD_KEY)).toBe("1");
    expect(readUnderstood(device)).toBe(true);
    expect(showsNotice({ on: true, accepted: true, understood: readUnderstood(device) })).toBe(
      false,
    );
  });

  it("un appareil sans stockage, bloqué ou abîmé ne casse rien : la fenêtre revient", () => {
    expect(readUnderstood(null)).toBe(false);
    expect(saveUnderstood(null)).toBe(false);
    expect(readUnderstood(shelf(true))).toBe(false);
    expect(saveUnderstood(shelf(true))).toBe(false);
    const odd = shelf();
    odd.kept.set(AUTO_HARVEST_UNDERSTOOD_KEY, "peut-être");
    expect(readUnderstood(odd)).toBe(false);
  });
});
