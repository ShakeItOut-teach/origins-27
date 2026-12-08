/**
 * La discussion d'alliance, vue du client : la demande au serveur et la relecture de sa
 * réponse, champ par champ (sortie de community.ts).
 */
import { isRecord, num, rows, text } from "./read";

/** Un message de la discussion d'alliance. */
export interface ChatLine {
  readonly id: number;
  readonly slot: number;
  readonly name: string;
  readonly text: string;
  readonly at: number;
  readonly mine: boolean;
  readonly reported: boolean;
}

/** Ce que répond la discussion : les messages, ou pourquoi elle refuse. */
export type ChatResult =
  | { readonly status: "done" | "closed"; readonly messages: readonly ChatLine[] }
  | { readonly status: "invalid" | "tooMany" | "failed" };

/** Relit les messages envoyés par le serveur ; une ligne mal formée est écartée. */
export function readChat(payload: unknown): readonly ChatLine[] {
  if (!isRecord(payload)) return [];
  return rows(payload.messages)
    .filter((row) => typeof row.id === "number" && typeof row.text === "string")
    .map((row) => ({
      id: num(row.id),
      slot: num(row.slot),
      name: text(row.name),
      text: text(row.text),
      at: num(row.at),
      mine: row.mine === true,
      reported: row.reported === true,
    }));
}

/** Ce qu'on demande à la discussion : lire (`{}`), écrire (`{ texte }`), signaler (`{ signaler }`). */
export type ChatRequest = Readonly<
  { texte: string } | { signaler: number } | Record<string, never>
>;

/** Pose une demande à la discussion ; une panne ou une réponse inattendue donne « failed ». */
export async function askChat(
  call: (path: string, body: unknown) => Promise<Response>,
  request: ChatRequest,
): Promise<ChatResult> {
  try {
    const response = await call("discussion", request);
    if (response.status === 400) return { status: "invalid" };
    if (response.status === 429) return { status: "tooMany" };
    if (response.status === 403) return { status: "closed", messages: [] };
    if (!response.ok) return { status: "failed" };
    return { status: "done", messages: readChat(await response.json()) };
  } catch {
    return { status: "failed" };
  }
}
