/**
 * La mesure du déménagement vers la nouvelle adresse (ADR 0132, règle C-17), pour un gardien :
 * sur trente jours, les codes faits par l'ancienne adresse, les parties qui ont déménagé, celles
 * qui étaient déjà au même compte, les conflits avec une vraie partie et les codes périmés.
 * Que des totaux.
 */
import { isRecord, num } from "./read";

export interface MoveStats {
  readonly given: number;
  readonly moved: number;
  readonly same: number;
  readonly conflict: number;
  readonly expired: number;
}

/** Relit la mesure envoyée par le serveur ; `null` si elle manque. */
export function readMoveStats(value: unknown): MoveStats | null {
  if (!isRecord(value)) return null;
  return {
    given: num(value.donne),
    moved: num(value.parti),
    same: num(value.meme),
    conflict: num(value.conflit),
    expired: num(value.perime),
  };
}
