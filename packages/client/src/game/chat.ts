/**
 * La discussion d'alliance, vue du client : la demande au serveur et la relecture de sa
 * réponse, champ par champ (sortie de community.ts).
 */
import { CHAT_COMFORT } from "@o27/data";
import { isRecord, num, rows, text } from "./read";
import { translate } from "./text";
import type { Lang } from "./text";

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

/** Un joueur masqué (QV-14) : sa place et son nom. */
export interface HiddenLine {
  readonly slot: number;
  readonly name: string;
}

/** Ce que répond la discussion : les messages et les masqués, ou pourquoi elle refuse. */
export type ChatResult =
  | {
      readonly status: "done" | "closed";
      readonly messages: readonly ChatLine[];
      readonly hidden: readonly HiddenLine[];
      readonly quest?: boolean;
    }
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

/** Relit les joueurs masqués ; un serveur d'avant n'en envoie pas : la liste est vide. */
export function readHidden(payload: unknown): readonly HiddenLine[] {
  if (!isRecord(payload)) return [];
  return rows(payload.hidden)
    .filter((row) => typeof row.slot === "number" && typeof row.name === "string")
    .map((row) => ({ slot: num(row.slot), name: text(row.name) }));
}

const QUOTE_LANGS: readonly Lang[] = ["fr", "en"];

/**
 * Une espace insécable (fine ou non) lue comme une espace ordinaire, signe pour signe : les
 * citations écrites avant la ponctuation française (ADR 0118) restent reconnues.
 */
const plainSpaces = (text: string): string => text.replace(/[\u00a0\u202f]/g, " ");

/**
 * Ce qui suit une citation déjà là, écrite dans l'une ou l'autre langue (le message vient peut-être
 * d'un joueur qui joue dans l'autre) ; le texte entier s'il n'en commence pas par une.
 */
function afterQuote(said: string): string {
  const plain = plainSpaces(said);
  for (const lang of QUOTE_LANGS) {
    const [open = "", rest = ""] = plainSpaces(translate(lang, "chat.quote")).split("{name}");
    const close = rest.split("{text}")[1] ?? "";
    const at = plain.startsWith(open) ? plain.indexOf(`${close} `, open.length) : -1;
    if (open !== "" && close !== "" && at !== -1) return said.slice(at + close.length + 1);
  }
  return said;
}

/**
 * « Répondre » (QV-15) : le début du message cité, entre les guillemets de la langue du joueur,
 * avant ce qu'on écrit. Une citation déjà là n'est pas recitée : on ne garde que ce qui la suit.
 */
export function quoteOf(line: Pick<ChatLine, "name" | "text">, lang: Lang): string {
  const said = afterQuote(line.text);
  const cut =
    said.length > CHAT_COMFORT.quoteLength
      ? `${said.slice(0, CHAT_COMFORT.quoteLength - 1).trimEnd()}…`
      : said;
  // En un seul passage, par une fonction : ni les « $ » du message ni des accolades dans le nom
  // ne sont lus comme des motifs de remplacement.
  const filled = translate(lang, "chat.quote").replace(/{(name|text)}/g, (_, key: string) =>
    key === "name" ? line.name : cut,
  );
  return `${filled} `;
}

/** « Retirer » (QV-15) : son propre message, pendant la durée permise ; sinon `null`. */
export function takeBackLeft(line: Pick<ChatLine, "mine" | "at">, now: number): number | null {
  if (!line.mine) return null;
  const left = line.at + CHAT_COMFORT.takeBackSeconds * 1000 - now;
  return left > 0 ? Math.ceil(left / 1000) : null;
}

/**
 * Ce qu'on demande à la discussion : lire (`{}`), écrire (`{ texte }`), signaler, masquer
 * l'auteur ou retirer un message (son identifiant), ne plus masquer une place (`{ demasquer }`).
 */
export type ChatRequest = Readonly<
  | { texte: string }
  | { signaler: number }
  | { masquer: number }
  | { demasquer: number }
  | { retirer: number }
  | Record<string, never>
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
    if (response.status === 403) return { status: "closed", messages: [], hidden: [] };
    if (!response.ok) return { status: "failed" };
    const payload: unknown = await response.json();
    const quest = isRecord(payload) && payload.quest === true ? { quest: true } : {};
    return { status: "done", messages: readChat(payload), hidden: readHidden(payload), ...quest };
  } catch {
    return { status: "failed" };
  }
}
