/**
 * La mesure des notifications sur le téléphone (QV-20, ADR 0083), pour un gardien : par sorte,
 * les abonnés du moment et, sur sept jours, les envois, les visites dans l'heure qui suit, les
 * abonnements, les désabonnements, les appareils perdus et les notifications jetées en retard.
 * Que des totaux.
 */
import { NOTIFY_KINDS } from "@o27/data";
import type { NotifyKind } from "@o27/data";
import { isRecord, num, rows } from "./read";

export interface NotifyKindStats {
  readonly kind: NotifyKind;
  readonly subscribers: number;
  readonly sent: number;
  readonly visits: number;
  readonly subscribed: number;
  readonly unsubscribed: number;
  readonly lost: number;
  /** Jetées sans envoi, parce que prises trop tard : la file n'a pas suivi. */
  readonly late: number;
}

/** Relit la mesure envoyée par le serveur, une ligne par sorte ; `null` si elle manque. */
export function readNotifyStats(value: unknown): readonly NotifyKindStats[] | null {
  if (!isRecord(value)) return null;
  const subscribers = isRecord(value.abonnes) ? value.abonnes : {};
  const days = rows(value.jours);
  return NOTIFY_KINDS.map((kind) => {
    const day = days.find((row) => row.sorte === kind) ?? {};
    return {
      kind,
      subscribers: num(subscribers[kind]),
      sent: num(day.envoyees),
      visits: num(day.visites),
      subscribed: num(day.abonnements),
      unsubscribed: num(day.desabonnements),
      lost: num(day.perdues),
      late: num(day.en_retard),
    };
  });
}
