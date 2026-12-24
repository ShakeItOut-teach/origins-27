/**
 * La marque de la bouée, vue (ADR 0137, choix du propriétaire du 19/12/2026 : « Marque vue =
 * effacée ») : ouvrir l'aide efface la pastille. L'appareil retient les tutos qu'elle comptait ;
 * elle revient quand un tuto qu'elle n'a pas encore montré s'ouvre. Une nouvelle saison repart de
 * zéro. Le crochet qui s'en sert est `useHelpBadge.ts`. Un stockage absent, bloqué, plein ou abîmé ne casse rien : la pastille revient, ou on
 * oublie simplement d'écrire.
 */
import { TUTORIALS, tutorialChapter } from "@o27/data";
import type { TutorialId } from "@o27/data";
import { isRecord } from "./read";
import type { Waiting } from "./tabs";
import type { TutorialSession } from "./tutorialRun";
import { isTierOpen } from "./unlock";

type Shelf = Pick<Storage, "getItem" | "setItem">;

export const HELP_SEEN_KEY = "o27.aide.vue.v1";

/** Les tutos que la pastille montrait quand l'aide a été ouverte, et la saison où c'était. */
export interface HelpSeen {
  readonly season: number | null;
  readonly ids: ReadonlySet<TutorialId>;
}

const KNOWN: ReadonlySet<string> = new Set(TUTORIALS.map((tutorial) => tutorial.id));

const isTutorialId = (value: unknown): value is TutorialId =>
  typeof value === "string" && KNOWN.has(value);

/** Ce que l'appareil retient pour cette saison ; rien s'il ne retient rien, ou pour une autre. */
export function readHelpSeen(storage: Shelf, season: number | null): HelpSeen {
  const none = { season, ids: new Set<TutorialId>() };
  try {
    const saved: unknown = JSON.parse(storage.getItem(HELP_SEEN_KEY) ?? "null");
    if (!isRecord(saved) || (saved.season ?? null) !== season || !Array.isArray(saved.ids))
      return none;
    return { season, ids: new Set(saved.ids.filter(isTutorialId)) };
  } catch {
    return none;
  }
}

/**
 * L'aide est ouverte : les tutos montrés s'ajoutent à ceux déjà vus cette saison (une autre
 * saison les oublie). L'appareil retient le tout ; s'il refuse d'écrire, on s'en souvient
 * jusqu'à la fin de la visite.
 */
export function markHelpSeen(
  storage: Shelf,
  seen: HelpSeen,
  now: { readonly season: number | null; readonly shown: readonly TutorialId[] },
): HelpSeen {
  const before = seen.season === now.season ? [...seen.ids] : [];
  const next = { season: now.season, ids: new Set([...before, ...now.shown]) };
  try {
    storage.setItem(
      HELP_SEEN_KEY,
      JSON.stringify({ season: next.season, ids: [...next.ids].sort() }),
    );
  } catch {
    // Un appareil qui refuse d'écrire n'empêche pas d'effacer la pastille pour cette visite.
  }
  return next;
}

/** Les tutos qui attendent et que la pastille n'a pas encore montrés. */
export function unseenLeft(
  left: readonly TutorialId[],
  seen: HelpSeen,
  season: number | null,
): TutorialId[] {
  if (seen.season !== season) return [...left];
  return left.filter((id) => !seen.ids.has(id));
}

export function helpLeft(tier: number, session: TutorialSession): TutorialId[] {
  const running = session.running?.id ?? null;
  return TUTORIALS.filter(
    (tutorial) =>
      isTierOpen(tutorialChapter(tutorial), tier) &&
      !session.memory.done.has(tutorial.id) &&
      tutorial.id !== running,
  ).map((tutorial) => tutorial.id);
}

export function helpShown(tier: number, session: TutorialSession): TutorialId[] {
  const running = session.running?.id;
  return running === undefined ? helpLeft(tier, session) : [...helpLeft(tier, session), running];
}

export function helpWaiting(tier: number, session: TutorialSession, seen: HelpSeen): Waiting {
  const season = session.memory.season ?? null;
  return { count: unseenLeft(helpLeft(tier, session), seen, season).length, tone: "alert" };
}
