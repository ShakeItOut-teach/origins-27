/**
 * Les gestes faits à l'écran (règle C-17), sur l'écran du gardien : combien de fois chaque
 * onglet et chaque rubrique ont été ouverts sur 30 jours (ADR 0062), les tutos (ADR 0068), puis
 * les autres gestes. Que des totaux, sans joueur.
 */
import {
  BOOST_GESTURES,
  DONATION_GESTURES,
  FAQ_IDS,
  AUTO_BACK_GESTURES,
  FIRST_HOUR_GESTURES,
  FIRST_RAID_GESTURES,
  OTHER_QUEST_GESTURE,
  QUEST_GESTURES,
  FRIEND_ARRIVAL_GESTURES,
  FRIEND_CHEST_GESTURES,
  FRIEND_ASK_GESTURES,
  FRIEND_LINK_GESTURES,
  FRIEND_RAIDED_GESTURE,
  GESTURES,
  MARCH_GESTURES,
  PLAYER_NAME_GESTURES,
  SORTIE_GESTURES,
  SPLICING_GESTURES,
  RETIRED_TUTORIALS,
  TUTORIAL_IDS,
  TUTORIAL_TIMING_GESTURES,
} from "@o27/data";
import type {
  BoostGesture,
  DonationGesture,
  AutoBackGesture,
  FirstHourGesture,
  FirstRaidGesture,
  QuestGesture,
  FriendArrivalGesture,
  FriendChestGesture,
  FriendAskGesture,
  FriendLinkGesture,
  Gesture,
  MarchGesture,
  PlayerNameGesture,
  SortieGesture,
  SplicingGesture,
  RetiredTutorial,
  TutorialId,
} from "@o27/data";
import type { GuardKey } from "./guardText";
import { num, rows, text } from "./read";
import { gestureName } from "./tabs";

export interface GestureTotal {
  readonly gesture: string;
  readonly count: number;
  /** Le nom à montrer, en français ou en anglais. */
  readonly label: GuardKey;
}

/** Les gestes comptés qui ne sont ni un onglet ni une rubrique. */
type OtherGesture = Exclude<
  Gesture,
  | `tab${string}`
  | `rub${string}`
  | `tuto${string}`
  | `know${string}`
  | `help${string}`
  | `faq${string}`
>;

type NamedGesture =
  | OtherGesture
  | SortieGesture
  | MarchGesture
  | DonationGesture
  | SplicingGesture
  | BoostGesture
  | FirstRaidGesture
  | QuestGesture
  | FirstHourGesture
  | AutoBackGesture
  | FriendArrivalGesture
  | FriendChestGesture
  | FriendLinkGesture
  | FriendAskGesture
  | PlayerNameGesture
  | typeof FRIEND_RAIDED_GESTURE
  | "tutoSkipAll";

const OTHERS: ReadonlySet<string> = new Set([
  ...GESTURES.filter((gesture) => !/^(tab|rub|tuto|know|help|faq)/.test(gesture)),
  ...SORTIE_GESTURES,
  ...Object.values(MARCH_GESTURES),
  ...DONATION_GESTURES,
  ...SPLICING_GESTURES,
  ...BOOST_GESTURES,
  ...FIRST_RAID_GESTURES,
  ...Object.values(QUEST_GESTURES),
  OTHER_QUEST_GESTURE,
  ...FIRST_HOUR_GESTURES,
  ...AUTO_BACK_GESTURES,
  ...Object.values(FRIEND_ARRIVAL_GESTURES),
  ...FRIEND_CHEST_GESTURES,
  ...FRIEND_LINK_GESTURES,
  ...FRIEND_ASK_GESTURES,
  ...Object.values(PLAYER_NAME_GESTURES),
  FRIEND_RAIDED_GESTURE,
  "tutoSkipAll",
]);

function isOther(gesture: string): gesture is NamedGesture {
  return OTHERS.has(gesture);
}

/** Le nom d'un geste compté ; `null` pour un nom que le jeu ne connaît pas. */
export function gestureLabel(gesture: string): GuardKey | null {
  return gestureName(gesture) ?? (isOther(gesture) ? `gesture.${gesture}` : null);
}

/** Un tuto sur 30 jours : combien de fois commencé, fini, passé. */
export interface TutorialTotal {
  readonly id: TutorialId | RetiredTutorial;
  readonly label: GuardKey;
  readonly started: number;
  readonly done: number;
  readonly skipped: number;
}

export interface GestureStats {
  readonly tabs: readonly GestureTotal[];
  readonly rubrics: readonly GestureTotal[];
  readonly tutorials: readonly TutorialTotal[];
  /** Comment les tutos se passent : l'étape passée, le temps au premier geste, « À savoir ». */
  readonly tutorialTiming: readonly GestureTotal[];
  /** L'aide (la bouée, « ? » avant l'ADR 0089) : ouvert, ouvert pendant un tuto, un tuto rejoué, chaque question ouverte. */
  readonly help: readonly GestureTotal[];
  readonly counts: ReadonlyMap<string, number>;
  readonly others: readonly GestureTotal[];
}

/** Les tutos comptés, dans l'ordre de la table ; un tuto jamais commencé n'est pas montré. */
export function tutorialTotals(counts: ReadonlyMap<string, number>): TutorialTotal[] {
  return [...TUTORIAL_IDS, ...RETIRED_TUTORIALS].flatMap((id) => {
    const started = counts.get(`tutoGo${id}`) ?? 0;
    const done = counts.get(`tutoOk${id}`) ?? 0;
    const skipped = counts.get(`tutoNo${id}`) ?? 0;
    if (started + done + skipped === 0) return [];
    const label: GuardKey = `tuto.${id}.title`;
    return [{ id, label, started, done, skipped }];
  });
}

/** Les gestes de déroulé des tutos, dans l'ordre de la table ; ceux jamais comptés sont omis. */
function tutorialTiming(counts: ReadonlyMap<string, number>): GestureTotal[] {
  return TUTORIAL_TIMING_GESTURES.flatMap((gesture) => {
    const count = counts.get(gesture) ?? 0;
    const label: GuardKey = `gesture.${gesture}`;
    return count > 0 ? [{ gesture, count, label }] : [];
  });
}

const HELP_NAMES: readonly (readonly [Gesture, GuardKey])[] = [
  ["helpOpen", "gesture.helpOpen"],
  ["helpInTuto", "gesture.helpInTuto"],
  ["helpOnBadge", "gesture.helpOnBadge"],
  ["tutoReplay", "gesture.tutoReplay"],
  ["tutoReread", "gesture.tutoReread"],
  ...FAQ_IDS.map((id) => [`faq${id}`, `faq.${id}.q`] as const),
];

/** Les gestes de la page « Aide », dans cet ordre ; ceux jamais comptés sont omis. */
function helpTotals(counts: ReadonlyMap<string, number>): GestureTotal[] {
  return HELP_NAMES.flatMap(([gesture, label]) => {
    const count = counts.get(gesture) ?? 0;
    return count > 0 ? [{ gesture, count, label }] : [];
  });
}

/** Relit les gestes envoyés par le serveur (jour, palier, geste, nombre) ; `null` s'ils manquent. */
export function readGestures(value: unknown): GestureStats | null {
  if (!Array.isArray(value)) return null;
  const counts = new Map<string, number>();
  for (const row of rows(value)) {
    const gesture = text(row.geste);
    if (gesture === "") continue;
    counts.set(gesture, (counts.get(gesture) ?? 0) + num(row.nombre));
  }
  // Un nom inconnu (venu d'une version plus récente, ou abîmé) n'est pas montré.
  const all = [...counts]
    .flatMap(([gesture, count]) => {
      const label = gestureLabel(gesture);
      return label === null ? [] : [{ gesture, count, label }];
    })
    .sort((a, b) => b.count - a.count || a.gesture.localeCompare(b.gesture));
  const place = (total: GestureTotal) => gestureName(total.gesture) !== null;
  return {
    tabs: all.filter((total) => place(total) && total.gesture.startsWith("tab")),
    rubrics: all.filter((total) => place(total) && total.gesture.startsWith("rub")),
    tutorials: tutorialTotals(counts),
    tutorialTiming: tutorialTiming(counts),
    help: helpTotals(counts),
    counts,
    others: all.filter((total) => !place(total)),
  };
}

/** La part d'un total dans sa liste, en pour cent arrondi. */
export function gestureShare(total: GestureTotal, list: readonly GestureTotal[]): number {
  const sum = list.reduce((all, item) => all + item.count, 0);
  return sum > 0 ? Math.round((total.count * 100) / sum) : 0;
}
