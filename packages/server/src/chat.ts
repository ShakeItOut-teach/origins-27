/**
 * La discussion d'alliance : du texte libre, entre espèces humaines d'un même banc seulement
 * (demande du propriétaire du 28/11/2026). Le bilan des jeux comparables (partie 4.4) demande
 * des garde-fous ; les voici :
 * - des messages courts (`BALANCE.alliance.chat.maxLength`) ;
 * - quelques messages par minute, pas plus ;
 * - un filtre de grossièretés, en français et en anglais : les mots sont masqués ;
 * - pas de lien cliquable : une adresse devient « [lien] » ;
 * - un bouton « signaler » ; un message signalé par plusieurs membres est masqué ;
 * - les messages sont gardés une semaine, puis effacés ;
 * - chacun peut masquer, pour lui seul, les messages d'un joueur du banc (QV-14), et retirer
 *   son propre message peu après l'avoir écrit (QV-15) ;
 * - aucun texte libre ne sort du banc.
 */
import { BALANCE, CHAT_COMFORT, ChatRequestSchema } from "@o27/data";

const RULES = BALANCE.alliance.chat;

/** Les limites de la discussion, pour la base : palier des alliances, rythme, mémoire, masquage. */
export const CHAT_LIMITS = {
  tier: BALANCE.alliance.tier,
  perMinute: RULES.perMinute,
  keepDays: RULES.keepDays,
  hideAfterReports: RULES.hideAfterReports,
  hideMax: CHAT_COMFORT.hideMax,
  takeBackSeconds: CHAT_COMFORT.takeBackSeconds,
} as const;

/** Un joueur masqué : sa place et son nom, jamais son compte (règle B-18). */
export interface HiddenPlayer {
  readonly slot: number;
  readonly name: string;
}

/** Un message tel que le joueur le lit. */
export interface ChatMessage {
  readonly id: number;
  /** La place de l'auteur dans l'océan, et le nom de son espèce. */
  readonly slot: number;
  readonly name: string;
  readonly text: string;
  readonly at: number;
  readonly mine: boolean;
  /** Le joueur l'a déjà signalé. */
  readonly reported: boolean;
}

export interface ChatRepository {
  /** Les messages de son banc ; `null` s'il n'a pas (encore) de banc. */
  readonly read: (playerId: string) => Promise<ChatMessage[] | null>;
  /** Écrit un message ; « tooMany » au-delà du nombre permis par minute. */
  readonly write: (playerId: string, text: string) => Promise<"done" | "noBench" | "tooMany">;
  /** Signale un message de son banc. Faux s'il n'existe pas ou n'est pas de son banc. */
  readonly report: (playerId: string, id: number) => Promise<boolean>;
  /** Les joueurs qu'il a masqués, dans l'ordre où il l'a fait. */
  readonly hidden: (playerId: string) => Promise<HiddenPlayer[]>;
  /** Masque l'auteur d'un message de son banc ; « full » au-delà de `hideMax` joueurs. */
  readonly hide: (playerId: string, id: number) => Promise<"done" | "full" | "no">;
  /** Ne masque plus le joueur de cette place. */
  readonly unhide: (playerId: string, slot: number) => Promise<boolean>;
  /** Retire son propre message, pendant `takeBackSeconds` après l'avoir écrit. */
  readonly takeBack: (playerId: string, id: number) => Promise<boolean>;
}

/**
 * Les mots masqués. Une liste courte et franche, comparée sans accents ni majuscules, mot par
 * mot : un mot qui en contient un autre (« concours ») n'est pas touché.
 */
export const BLOCKED = [
  // Français
  "con",
  "cons",
  "conne",
  "connard",
  "connards",
  "connasse",
  "salope",
  "salopes",
  "salaud",
  "pute",
  "putes",
  "putain",
  "encule",
  "enculer",
  "enfoire",
  "batard",
  "batards",
  "merde",
  "merdes",
  "bite",
  "couille",
  "couilles",
  "nique",
  "niquer",
  "ntm",
  "fdp",
  "pd",
  "pede",
  "tapette",
  "negre",
  "bougnoule",
  "youpin",
  "chienne",
  "abruti",
  "debile",
  "gogol",
  "mongol",
  // Anglais
  "fuck",
  "fucking",
  "fucker",
  "shit",
  "bitch",
  "bitches",
  "asshole",
  "bastard",
  "cunt",
  "dick",
  "slut",
  "whore",
  "fag",
  "faggot",
  "nigger",
  "nigga",
  "retard",
  "wanker",
  "twat",
  "motherfucker",
];

const BLOCKED_SET = new Set(BLOCKED);

/** Un mot ramené à sa forme simple : sans accents, en minuscules, chiffres « leet » remplacés. */
function plain(word: string): string {
  return word
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/@/g, "a")
    .replace(/\$/g, "s")
    .replace(/(.)\1+/g, "$1$1");
}

function blocked(word: string): boolean {
  const simple = plain(word);
  // « coooonnard » : on essaie aussi avec les lettres doublées ramenées à une seule.
  return BLOCKED_SET.has(simple) || BLOCKED_SET.has(simple.replace(/(.)\1/g, "$1"));
}

const LINK =
  /\b(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:com|fr|net|org|io|gg|ly|me|co|xyz|ru)\b\S*/giu;

/**
 * Un message propre à publier, ou `null` s'il est vide ou trop long. Les espaces sont
 * resserrés, les caractères invisibles retirés, les liens et les grossièretés masqués.
 */
export function cleanMessage(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const text = raw
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
  if (text.length === 0 || text.length > RULES.maxLength) return null;
  const unlinked = text.replace(LINK, "[lien]");
  return unlinked.replace(/[\p{L}\p{N}@$]+/gu, (word) =>
    blocked(word) ? "•".repeat(Math.min(6, word.length)) : word,
  );
}

export type ChatReply =
  | {
      readonly status: "done";
      readonly messages: readonly ChatMessage[];
      readonly hidden: readonly HiddenPlayer[];
      readonly quest?: true;
    }
  /** Pas de banc : pas de discussion. */
  | { readonly status: "closed" }
  | { readonly status: "invalid" }
  | { readonly status: "tooMany" };

/**
 * Lire, écrire, signaler, masquer ou retirer. `body` vient du client : `{ texte }` pour écrire,
 * `{ signaler }`, `{ masquer }` ou `{ retirer }` avec l'identifiant d'un message,
 * `{ demasquer }` avec une place, rien pour lire. On renvoie toujours la discussion à jour ; un
 * masque refusé (plus de `hideMax` joueurs) se voit à la liste des masqués, déjà pleine.
 */
export async function handleChat(
  chat: ChatRepository,
  playerId: string,
  body: unknown,
  onRead?: (messages: readonly ChatMessage[]) => Promise<boolean>,
): Promise<ChatReply> {
  const parsed = ChatRequestSchema.safeParse(body ?? {});
  if (!parsed.success) return { status: "invalid" };
  const request = parsed.data;
  if ("texte" in request) {
    const text = cleanMessage(request.texte);
    if (text === null) return { status: "invalid" };
    const written = await chat.write(playerId, text);
    if (written === "noBench") return { status: "closed" };
    if (written === "tooMany") return { status: "tooMany" };
  } else if ("signaler" in request) {
    await chat.report(playerId, request.signaler);
  } else if ("masquer" in request) {
    await chat.hide(playerId, request.masquer);
  } else if ("demasquer" in request) {
    await chat.unhide(playerId, request.demasquer);
  } else if ("retirer" in request) {
    await chat.takeBack(playerId, request.retirer);
  }
  const messages = await chat.read(playerId);
  if (messages === null) return { status: "closed" };
  const hidden = await chat.hidden(playerId);
  const moved = Object.keys(request).length === 0 && (await onRead?.(messages)) === true;
  return { status: "done", messages, hidden, ...(moved ? { quest: true } : {}) };
}

/** Les masques de la discussion en mémoire (QV-14) : pour chacun, les auteurs qu'il a masqués. */
function memoryMasks() {
  const masks = new Map<string, { author: string; slot: number; name: string }[]>();
  const of = (playerId: string): { author: string; slot: number; name: string }[] =>
    masks.get(playerId) ?? [];
  return {
    hides: (playerId: string, author: string): boolean =>
      of(playerId).some((mask) => mask.author === author),
    hidden: (playerId: string): HiddenPlayer[] =>
      of(playerId).map(({ slot, name }) => ({ slot, name })),
    add(playerId: string, mask: { author: string; slot: number; name: string }): "done" | "full" {
      const list = of(playerId);
      if (list.some((entry) => entry.author === mask.author)) return "done";
      if (list.length >= CHAT_COMFORT.hideMax) return "full";
      masks.set(playerId, [...list, mask]);
      return "done";
    },
    remove(playerId: string, slot: number): boolean {
      const list = of(playerId);
      const kept = list.filter((mask) => mask.slot !== slot);
      masks.set(playerId, kept);
      return kept.length < list.length;
    },
  };
}

/** Un message gardé par la discussion en mémoire. */
interface Stored {
  readonly id: number;
  readonly banner: string;
  readonly author: string;
  readonly slot: number;
  readonly name: string;
  readonly text: string;
  readonly at: number;
  readonly reports: Set<string>;
}

/** Un message en mémoire tel que `playerId` le lit. */
function asRead(entry: Stored, playerId: string): ChatMessage {
  return {
    id: entry.id,
    slot: entry.slot,
    name: entry.name,
    text: entry.text,
    at: entry.at,
    mine: entry.author === playerId,
    reported: entry.reports.has(playerId),
  };
}

type Bench = { readonly banner: string; readonly slot: number; readonly name: string } | null;

/** Une discussion en mémoire, avec les mêmes règles que la base. Sert aux tests. */
export function createMemoryChat(
  benchOf: (playerId: string) => Bench,
  clock: () => number,
): ChatRepository & { readonly all: () => readonly (ChatMessage & { readonly banner: string })[] } {
  const messages: Stored[] = [];
  const masks = memoryMasks();
  let next = 1;
  const keepMs = RULES.keepDays * 86_400_000;
  /** Le message d'un autre joueur de son banc, ou `undefined`. */
  const othersMessage = (playerId: string, id: number): Stored | undefined => {
    const bench = benchOf(playerId);
    const found = messages.find((entry) => entry.id === id);
    return bench !== null && found?.banner === bench.banner && found.author !== playerId
      ? found
      : undefined;
  };
  return {
    all: () => messages.map((entry) => ({ ...asRead(entry, ""), banner: entry.banner })),
    read(playerId) {
      const bench = benchOf(playerId);
      if (bench === null) return Promise.resolve(null);
      const seen = messages.filter(
        (entry) =>
          entry.at > clock() - keepMs &&
          entry.banner === bench.banner &&
          entry.reports.size < RULES.hideAfterReports &&
          !masks.hides(playerId, entry.author),
      );
      return Promise.resolve(seen.map((entry) => asRead(entry, playerId)));
    },
    write(playerId, text) {
      const bench = benchOf(playerId);
      if (bench === null) return Promise.resolve("noBench");
      const recent = messages.filter(
        (entry) => entry.author === playerId && entry.at > clock() - 60_000,
      ).length;
      if (recent >= RULES.perMinute) return Promise.resolve("tooMany");
      const { banner, slot, name } = bench;
      messages.push({
        id: next++,
        banner,
        author: playerId,
        slot,
        name,
        text,
        at: clock(),
        reports: new Set(),
      });
      return Promise.resolve("done");
    },
    report(playerId, id) {
      const found = othersMessage(playerId, id);
      found?.reports.add(playerId);
      return Promise.resolve(found !== undefined);
    },
    hidden: (playerId) => Promise.resolve(masks.hidden(playerId)),
    hide(playerId, id) {
      const found = othersMessage(playerId, id);
      if (found === undefined) return Promise.resolve("no");
      const { author, slot, name } = found;
      return Promise.resolve(masks.add(playerId, { author, slot, name }));
    },
    unhide: (playerId, slot) => Promise.resolve(masks.remove(playerId, slot)),
    takeBack(playerId, id) {
      const at = messages.findIndex(
        (entry) =>
          entry.id === id &&
          entry.author === playerId &&
          entry.at > clock() - CHAT_COMFORT.takeBackSeconds * 1000,
      );
      if (at !== -1) messages.splice(at, 1);
      return Promise.resolve(at !== -1);
    },
  };
}
