/**
 * La fenêtre qui s'ouvre quand on active la récolte automatique (demande du propriétaire du
 * 14/12/2026, ADR 0101) : l'appareil retient que le joueur a coché « J'ai compris », et elle ne
 * s'ouvre plus jamais sur cet appareil. Un stockage absent, bloqué, plein ou abîmé ne casse
 * rien : la fenêtre s'ouvre de nouveau, ou on oublie simplement d'écrire.
 */
import type { Gesture, Order } from "@o27/data";
import { noteGesture } from "./gestures";

type Shelf = Pick<Storage, "getItem" | "setItem">;

export const AUTO_HARVEST_UNDERSTOOD_KEY = "o27.recolte-auto.comprise.v1";

/** Ce dont les décisions ont besoin : le stockage de l'appareil et le compte des gestes. */
export interface NoticeDevice {
  readonly storage: Shelf | null;
  readonly note: (gesture: Gesture) => void;
}

/** Vrai si le joueur a déjà coché « J'ai compris » sur cet appareil. */
export function readUnderstood(storage: Shelf | null): boolean {
  if (storage === null) return false;
  try {
    return storage.getItem(AUTO_HARVEST_UNDERSTOOD_KEY) === "1";
  } catch {
    return false;
  }
}

/** Retient « J'ai compris » ; `false` si l'appareil refuse d'écrire. */
export function saveUnderstood(storage: Shelf | null): boolean {
  if (storage === null) return false;
  try {
    storage.setItem(AUTO_HARVEST_UNDERSTOOD_KEY, "1");
    return true;
  } catch {
    return false;
  }
}

/**
 * La fenêtre s'ouvre seulement quand le joueur active la récolte (pas quand il l'arrête), si
 * l'ordre est accepté et tant qu'il n'a pas coché « J'ai compris ».
 */
export function showsNotice(toggle: {
  readonly on: boolean;
  readonly accepted: boolean;
  readonly understood: boolean;
}): boolean {
  return toggle.on && toggle.accepted && !toggle.understood;
}

/**
 * Un toucher sur le bouton : l'ordre demande l'état contraire. Renvoie vrai si la fenêtre
 * s'ouvre, et compte alors `autoHarvestNotice`.
 */
export function toggleAutoHarvest(
  on: boolean,
  send: (order: Order) => boolean,
  device: NoticeDevice,
): boolean {
  const next = !on;
  const accepted = send({ type: "setAutoHarvest", on: next });
  const opens = showsNotice({ on: next, accepted, understood: readUnderstood(device.storage) });
  if (opens) device.note("autoHarvestNotice");
  return opens;
}

/**
 * La fenêtre se ferme. « J'ai compris » coché : l'appareil le retient et `autoHarvestUnderstood`
 * est compté (seulement s'il a pu l'écrire). Non coché : rien.
 */
export function closeNotice(understood: boolean, device: NoticeDevice): void {
  if (understood && saveUnderstood(device.storage)) device.note("autoHarvestUnderstood");
}

/** Le stockage de l'appareil, ou `null` s'il n'y en a pas (rendu hors navigateur, accès refusé). */
export function deviceShelf(): Shelf | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function noticeDevice(): NoticeDevice {
  return { storage: deviceShelf(), note: noteGesture };
}
