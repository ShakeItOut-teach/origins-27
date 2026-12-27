import { BALANCE, SEASON_DAYS } from "@o27/data";
import { enArrivalFilm, frArrivalFilm } from "@o27/data/arrival-film";
import type { ArrivalFilmTextKey } from "@o27/data/arrival-film";
import { countOf, fillText, formatCount } from "./text";
import type { Lang } from "./text";

export const FILM_FILES = {
  film: "/film/arrivee-01864d40.mp4",
  wait: "/film/attente-8959801c.jpg",
  still: "/film/image-fixe-c95e5c00.jpg",
} as const;

export const FILM_WIDTH = 720;
export const FILM_HEIGHT = 1560;

const FILM_CLEAR = 0.94;

export function filmFit(wide: number, room: number): number {
  return Math.min(1, (room * FILM_CLEAR) / wide);
}

interface FilmMoment {
  readonly from: number;
  readonly to: number;
  readonly key: ArrivalFilmTextKey;
}

export const FILM_STEPS: readonly FilmMoment[] = [
  { from: 6.25, to: 11.75, key: "film.base" },
  { from: 12.25, to: 16.55, key: "film.harvest" },
  { from: 17.05, to: 21.35, key: "film.army" },
  { from: 21.85, to: 27.35, key: "film.hero" },
  { from: 27.75, to: 32.15, key: "film.zone" },
  { from: 32.55, to: 36.95, key: "film.world" },
];

interface FilmTitle extends FilmMoment {
  readonly part: number;
  readonly sizes: Readonly<Record<Lang, readonly number[]>>;
}

export const FILM_TITLES: readonly FilmTitle[] = [
  { from: 38.1, to: 40.75, key: "film.free", part: 0, sizes: { fr: [190], en: [250] } },
  { from: 41.7, to: 44.35, key: "film.fair", part: 0, sizes: { fr: [132, 132], en: [132, 132] } },
  { from: 45.3, to: 47.95, key: "film.nights", part: 0, sizes: { fr: [116, 116], en: [112, 112] } },
  { from: 48.9, to: 51.55, key: "film.goal", part: 0, sizes: { fr: [98, 98], en: [124, 124] } },
  { from: 52.5, to: 55.15, key: "film.goal", part: 1, sizes: { fr: [92, 210], en: [92, 150] } },
  { from: 56.1, to: 58.75, key: "film.goal", part: 2, sizes: { fr: [104, 160], en: [104, 166] } },
  { from: 59.7, to: 63, key: "film.goal", part: 3, sizes: { fr: [96, 96], en: [96, 96] } },
];

const MOMENTS: readonly FilmMoment[] = [...FILM_STEPS, ...FILM_TITLES];

export const FILM_LAST_MOMENT = MOMENTS.length - 1;

export function filmMomentAt(seconds: number): number | null {
  for (let index = 0; index < MOMENTS.length; index += 1) {
    const moment = MOMENTS[index];
    if (moment !== undefined && seconds >= moment.from && seconds < moment.to) return index;
  }
  return null;
}

const TEXTS = { fr: frArrivalFilm, en: enArrivalFilm } as const;

function partsOf(lang: Lang, key: ArrivalFilmTextKey): string[] {
  return fillText(TEXTS[lang][key], {
    days: formatCount(SEASON_DAYS, lang),
    others: formatCount(BALANCE.world.organisms - 1, lang),
  }).split("|");
}

const onOneLine = (text: string): string => text.replaceAll("\n", " ");

export interface FilmStepText {
  readonly rank: string;
  readonly text: string;
}

export function filmSteps(lang: Lang): FilmStepText[] {
  return FILM_STEPS.map(({ key }, index) => ({
    rank: countOf(lang, index + 1, FILM_STEPS.length),
    text: TEXTS[lang][key],
  }));
}

export function filmStepAt(lang: Lang, moment: number | null): FilmStepText | null {
  return moment === null ? null : (filmSteps(lang)[moment] ?? null);
}

export interface FilmLine {
  readonly text: string;
  readonly size: number;
}

export function filmTitleAt(lang: Lang, moment: number | null): FilmLine[] {
  const title = moment === null ? undefined : FILM_TITLES[moment - FILM_STEPS.length];
  if (title === undefined) return [];
  const lines = partsOf(lang, title.key)[title.part]?.split("\n") ?? [];
  return lines.map((text, index) => ({ text, size: title.sizes[lang][index] ?? 0 }));
}

export function filmPlay(lang: Lang): string {
  return TEXTS[lang]["film.play"];
}

export function filmNews(lang: Lang, news: { waits: boolean; failed: boolean }): string {
  if (news.waits) return TEXTS[lang]["film.comes"];
  return news.failed ? TEXTS[lang]["film.missed"] : "";
}

export function filmPromises(lang: Lang): string[] {
  return FILM_TITLES.filter(({ key }) => key !== "film.goal").map(({ key }) =>
    onOneLine(TEXTS[lang][key]),
  );
}

export function filmGoal(lang: Lang): string[] {
  return partsOf(lang, "film.goal").map(onOneLine);
}
