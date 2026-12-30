import { RHYTHM, RhythmReadSchema } from "@o27/data/rhythm";
import type { RhythmRead, RhythmTable } from "@o27/data/rhythm";
import { guardScreenText } from "./guardText";
import type { GuardKey } from "./guardText";
import { fillText, formatCount, localeOf } from "./text";
import type { Lang } from "./text";

export type AskRhythms = () => Promise<Response>;
export type RhythmView = RhythmRead | "failed";

export interface RhythmRow {
  readonly name: string;
  readonly count: number;
}

export interface RhythmList {
  readonly id: "pauses" | "equal" | "played";
  readonly rows: readonly RhythmRow[];
}

export async function readRhythms(ask: AskRhythms): Promise<RhythmView> {
  try {
    const response = await ask();
    if (!response.ok) return "failed";
    const { rythmes } = (await response.json()) as { readonly rythmes?: unknown };
    const read = RhythmReadSchema.safeParse(rythmes);
    return read.success ? read.data : "failed";
  } catch {
    return "failed";
  }
}

const dayText = (day: string, lang: Lang): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(localeOf(lang), {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

export function rhythmSummary(read: RhythmRead, lang: Lang): string {
  const say = (key: GuardKey, holes: Readonly<Record<string, string>>): string =>
    fillText(guardScreenText(lang, key), holes);
  if ("attendu" in read) return say("rhythm.expected", { a: dayText(read.attendu, lang) });
  const holes = {
    a: dayText(read.premier, lang),
    b: dayText(read.dernier, lang),
    n: formatCount(read.comptes, lang),
  };
  const span = read.premier === read.dernier ? "day" : "days";
  if (read.comptes === 0) return say(`rhythm.empty.${span}`, holes);
  return say(`rhythm.${span}.${read.comptes === 1 ? "one" : "many"}`, holes);
}

function ranges(
  unit: "hours" | "share",
  bounds: readonly number[],
  counts: readonly number[],
  lang: Lang,
): RhythmRow[] {
  return counts.map((count, at) => {
    const [from, to] = [bounds[at - 1], bounds[at]];
    const place = from === undefined ? "below" : to === undefined ? "above" : "between";
    const text = guardScreenText(lang, `rhythm.${unit}.${place}`);
    return { name: fillText(text, { a: from ?? "", b: to ?? "" }), count };
  });
}

export function rhythmLists(read: RhythmTable, lang: Lang): readonly RhythmList[] {
  const t = (key: GuardKey): string => guardScreenText(lang, key);
  return [
    {
      id: "pauses",
      rows: [
        ...ranges("hours", RHYTHM.pauseHours, read.pauses, lang),
        { name: t("rhythm.pauses.away"), count: read.absents },
        { name: t("rhythm.pauses.new"), count: read.nouveaux },
      ],
    },
    {
      id: "equal",
      rows: [
        ...ranges("share", RHYTHM.equalShares, read.egaux, lang),
        { name: t("rhythm.equal.few"), count: read.peu },
      ],
    },
    { id: "played", rows: ranges("hours", RHYTHM.playedHours, read.heures, lang) },
  ];
}
