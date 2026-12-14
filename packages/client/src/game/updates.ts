/**
 * Les notes de mise à jour, groupées par jour pour la page « Nouveautés » (ADR 0100, point 8) :
 * le jour le plus récent d'abord, chaque jour avec ses notes dans l'ordre de la liste. Une note
 * dont l'élément n'est pas encore débloqué n'existe pas pour le joueur (règle F-03).
 */
import { UPDATES } from "@o27/data";
import type { UpdateId } from "@o27/data";
import { noteGesture } from "./gestures";
import type { Lang } from "./text";
import { isVisible } from "./unlock";

export interface UpdateDay {
  /** Le jour, écrit pour la langue du joueur : « 14 décembre 2026 ». */
  readonly label: string;
  readonly date: string;
  readonly ids: readonly UpdateId[];
}

/** Un jour `AAAA-MM-JJ`, écrit en toutes lettres, sans dépendre du fuseau de l'appareil. */
export function updateDayLabel(date: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

/** Les notes que le joueur peut lire à son palier, un groupe par jour. */
export function updateDays(lang: Lang, tier: number): UpdateDay[] {
  const days: UpdateDay[] = [];
  for (const note of UPDATES) {
    if (!isVisible(note.shows, tier)) continue;
    const last = days.at(-1);
    if (last?.date === note.date) {
      days[days.length - 1] = { ...last, ids: [...last.ids, note.id] };
    } else {
      days.push({ label: updateDayLabel(note.date, lang), date: note.date, ids: [note.id] });
    }
  }
  return days;
}

/** Ouvre la page « Nouveautés » depuis le menu, et compte l'ouverture (règle C-17). */
export function openUpdates(open: (panel: "updates") => void): void {
  noteGesture("updatesOpen");
  open("updates");
}
