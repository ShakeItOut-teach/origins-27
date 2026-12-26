/**
 * La fenêtre d'une sanction, vue par le joueur sanctionné (tâche R-142d2 ; spécification R-142,
 * partie 7) : la réponse de `/etat` porte la sanction qu'il n'a pas encore vue ; la fenêtre
 * reste tant qu'il n'a pas touché « J'ai compris ». Aucune fenêtre ne nomme un autre joueur.
 */
import { SanctionNoticeReadSchema } from "@o27/data";
import type { SanctionNoticeRead, TextKey } from "@o27/data";

/** La sanction jointe à la réponse de `/etat` ; `null` s'il n'y en a pas ou si elle ne se lit pas. */
export function readSanctionNotice(payload: unknown): SanctionNoticeRead | null {
  if (typeof payload !== "object" || payload === null || !("sanction" in payload)) return null;
  const parsed = SanctionNoticeReadSchema.safeParse(payload.sanction);
  return parsed.success ? parsed.data : null;
}

/** Le titre et le texte de la fenêtre. */
export interface SanctionTexts {
  readonly title: TextKey;
  readonly text: TextKey;
}

const TEXTS: Readonly<Record<string, SanctionTexts>> = {
  avertissement: { title: "sanction.warning.title", text: "sanction.warning.text" },
  avertissement_pille: { title: "sanction.warning.title", text: "sanction.raided.text" },
};

/**
 * Les textes de la fenêtre ; `null` pour une sorte que ce site ne connaît pas encore (venue d'un
 * serveur plus récent) : pas de fenêtre plutôt qu'une fenêtre fausse. Elle s'ouvrira avec le site
 * qui la connaît, puisque la sanction reste « pas encore vue ».
 */
export function sanctionTexts(notice: SanctionNoticeRead | null): SanctionTexts | null {
  return notice === null ? null : (TEXTS[notice.sorte] ?? null);
}

/** « J'ai compris » : range la sanction (`POST …/sanction`) ; vrai si le serveur l'a entendu. */
export async function sendSanctionSeen(
  call: (path: string, body: unknown) => Promise<Response>,
  id: number,
): Promise<boolean> {
  try {
    return (await call("sanction", { vue: id })).ok;
  } catch {
    return false;
  }
}
