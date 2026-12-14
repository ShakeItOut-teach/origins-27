import type { Gesture, Order } from "@o27/data";
import { describe, expect, it } from "vitest";
import {
  AUTO_HARVEST_UNDERSTOOD_KEY,
  closeNotice,
  readUnderstood,
  saveUnderstood,
  showsNotice,
  toggleAutoHarvest,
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
    expect(AUTO_HARVEST_UNDERSTOOD_KEY).toBe("o27.recolte-auto.comprise.v1");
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

/** Un appareil de test : son stockage, et les gestes comptés. */
function device(broken = false) {
  const gestures: Gesture[] = [];
  return { gestures, storage: shelf(broken), note: (gesture: Gesture) => gestures.push(gesture) };
}

describe("toucher le bouton de la récolte automatique (ADR 0101)", () => {
  it("demande l'état contraire ; activer ouvre la fenêtre et compte autoHarvestNotice", () => {
    const sent: Order[] = [];
    const send = (order: Order): boolean => sent.push(order) > 0;
    const here = device();
    expect(toggleAutoHarvest(false, send, here)).toBe(true);
    expect(sent).toEqual([{ type: "setAutoHarvest", on: true }]);
    expect(here.gestures).toEqual(["autoHarvestNotice"]);
  });

  it("l'arrêter ou un ordre refusé n'ouvre rien et ne compte rien", () => {
    const sent: Order[] = [];
    const here = device();
    expect(toggleAutoHarvest(true, (order) => sent.push(order) > 0, here)).toBe(false);
    expect(sent).toEqual([{ type: "setAutoHarvest", on: false }]);
    expect(toggleAutoHarvest(false, () => false, here)).toBe(false);
    expect(here.gestures).toEqual([]);
  });

  it("« J'ai compris » déjà retenu : activer n'ouvre plus la fenêtre", () => {
    const here = device();
    saveUnderstood(here.storage);
    expect(toggleAutoHarvest(false, () => true, here)).toBe(false);
    expect(here.gestures).toEqual([]);
  });
});

describe("fermer la fenêtre de la récolte automatique (ADR 0101)", () => {
  it("cochée : l'appareil le retient et autoHarvestUnderstood est compté", () => {
    const here = device();
    closeNotice(true, here);
    expect(readUnderstood(here.storage)).toBe(true);
    expect(here.gestures).toEqual(["autoHarvestUnderstood"]);
  });

  it("non cochée : rien n'est retenu ni compté", () => {
    const here = device();
    closeNotice(false, here);
    expect(readUnderstood(here.storage)).toBe(false);
    expect(here.gestures).toEqual([]);
  });

  it("un appareil qui refuse d'écrire : rien n'est compté, la fenêtre reviendra", () => {
    const here = device(true);
    closeNotice(true, here);
    expect(here.gestures).toEqual([]);
    expect(readUnderstood(here.storage)).toBe(false);
  });
});
