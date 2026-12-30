/**
 * Les notes de mise à jour, groupées par jour pour la page « Nouveautés » (ADR 0100, point 8) :
 * le jour le plus récent d'abord, chaque jour avec ses notes dans l'ordre de la liste. Une note
 * dont l'élément n'est pas encore débloqué n'existe pas pour le joueur (règle F-03).
 */
import { organelleOpen } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, HEROES, PORTRAIT, TUTORIAL_VALUES } from "@o27/data";
import { RHYTHM } from "@o27/data/rhythm";
import {
  UPDATES,
  enUpdates,
  enUpdatesScience,
  frUpdates,
  frUpdatesScience,
} from "@o27/data/updates";
import type { UpdateId, UpdateTextKey } from "@o27/data/updates";
import { formatEnergy } from "./energyText";
import { noteGesture } from "./gestures";
import { fillText, formatCount, isScience, pickText, translate } from "./text";
import type { Lang, WordSets } from "./text";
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
export function updateDays(
  lang: Lang,
  player: Pick<PlayerState, "tier" | "troopRank">,
): UpdateDay[] {
  const days: UpdateDay[] = [];
  for (const note of UPDATES) {
    if (!isVisible(note.shows, player.tier)) continue;
    if (note.organelle !== undefined && !organelleOpen(player, note.organelle)) continue;
    const last = days.at(-1);
    if (last?.date === note.date) {
      days[days.length - 1] = { ...last, ids: [...last.ids, note.id] };
    } else {
      days.push({ label: updateDayLabel(note.date, lang), date: note.date, ids: [note.id] });
    }
  }
  return days;
}

const NOTES = new Map(UPDATES.map((note) => [note.id, note] as const));

const NOTE_TEXTS: WordSets<UpdateTextKey> = {
  fr: { simple: frUpdates, terms: frUpdatesScience },
  en: { simple: enUpdates, terms: enUpdatesScience },
};

const FIGURES = {
  rhythmDays: RHYTHM.keepDays,
  marches: BALANCE.sorties.places,
  repelled: PORTRAIT.cuirassRepelled,
  revengeHours: BALANCE.rivals.raid.restHours + BALANCE.rivals.grudgeHours,
  human: HEROES.experience.timesHuman,
  giant: HEROES.experience.timesLeviathan,
  leagueHours: BALANCE.leagueReward.productionHours,
  contestDays: TUTORIAL_VALUES.contestDays ?? 0,
  ...{ contestTop: 50, contestLow: 2, contestHigh: 8, contestChestTop: 9, contestMost: 10 },
  ...{ contestEndDay: 1, contestEndHour: 16, contestEndMinute: 54, contestFormerDay: 5 },
  ...{ slainFrom: 7, slainTo: 10, slainWins: 5 },
  dearFrom: BALANCE.organelles.nucleus.maxLevel + 1,
  slowFrom: BALANCE.higherRanks.late?.fromLevel ?? BALANCE.higherRanks.maxLevel,
  boostStart: BALANCE.boost.startMinutes,
  autoAway: BALANCE.expedition.autoAwayHours,
  hourWithin: BALANCE.energy.firstRefillWithinSeconds / 3600,
  meal: `1/${String(HEROES.devourLevelDivisor)}`,
};

const TOP_RANK = BALANCE.troopRanks.at(-1);

const figuresIn = (lang: Lang): Readonly<Record<string, string>> => ({
  energyKept: formatEnergy(BALANCE.energy.autoKept, lang),
  energyMax: formatEnergy(BALANCE.energy.max, lang),
  energyStep: formatEnergy(1, lang),
  huntEnergy: formatEnergy(Math.max(...BALANCE.hunt.bands.map((band) => band.energy)), lang),
  raidEnergy: formatEnergy(BALANCE.rivals.raid.energy, lang),
  topRank: formatCount(TOP_RANK?.rank ?? 1, lang),
  topRankProteins: formatCount(TOP_RANK?.cost.proteins ?? 0, lang),
});

const LANG_FIGURES: Readonly<Record<Lang, Readonly<Record<string, string>>>> = {
  fr: figuresIn("fr"),
  en: figuresIn("en"),
};

/**
 * Le texte d'une note. Celle qui présente un organite le nomme par sa clé `organelle.<id>.name`,
 * dans le mode de mots du joueur : « Réticulum » ou « Réticulum rugueux » (G-34).
 */
export function updateText(lang: Lang, id: UpdateId, real: boolean = isScience()): string {
  const text = fillText(pickText(NOTE_TEXTS, lang, `update.${id}`, real), {
    ...FIGURES,
    ...LANG_FIGURES[lang],
  });
  const organelle = NOTES.get(id)?.organelle;
  if (organelle === undefined) return text;
  return text.replace("{organelle}", translate(lang, `organelle.${organelle}.name`, real));
}

/** Ouvre la page « Nouveautés » depuis le menu, et compte l'ouverture (règle C-17). */
export function openUpdates(open: (panel: "updates") => void): void {
  noteGesture("updatesOpen");
  open("updates");
}
