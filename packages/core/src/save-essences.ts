import { ESSENCE_SOURCES, HERO_IDS } from "@o27/data";
import type { EssenceSource, HeroId } from "@o27/data";
import { isCount, isRecord } from "./save-guards";
import type { EssenceGain, HeroEssences, Heroes } from "./types";

type Sums = Partial<Record<EssenceSource, number>>;

function invalid(): never {
  throw new TypeError("sauvegarde invalide : essences");
}

function writeSums(sums: Sums): Sums {
  return Object.fromEntries(
    ESSENCE_SOURCES.flatMap((source) => {
      const count = sums[source];
      return count === undefined ? [] : [[source, count]];
    }),
  );
}

function readSums(value: unknown): Sums {
  if (!isRecord(value)) return invalid();
  const sums: Sums = {};
  for (const [key, count] of Object.entries(value)) {
    const source = ESSENCE_SOURCES.find((id) => id === key) ?? invalid();
    sums[source] = isCount(count) && count > 0 ? count : invalid();
  }
  return sums;
}

function readFollowed(value: unknown): HeroId | null {
  return value === null ? null : (HERO_IDS.find((id) => id === value) ?? invalid());
}

function readAttackers(value: unknown): Readonly<Record<string, number>> {
  if (!isRecord(value)) return invalid();
  return Object.fromEntries(
    Object.entries(value).map(([mark, at]) => [mark, mark !== "" && isCount(at) ? at : invalid()]),
  );
}

function readMarks(value: unknown): readonly string[] {
  if (!Array.isArray(value)) return invalid();
  const marks = value.map((mark: unknown) =>
    typeof mark === "string" && mark !== "" ? mark : invalid(),
  );
  const sorted = [...new Set(marks)].sort();
  return sorted.length === marks.length && sorted.every((mark, index) => mark === marks[index])
    ? marks
    : invalid();
}

function readFormed(value: unknown): readonly HeroId[] {
  return readMarks(value).map((mark) => HERO_IDS.find((id) => id === mark) ?? invalid());
}

export function writeEssences({ essences }: Heroes): Pick<Heroes, "essences"> {
  if (essences === undefined) return {};
  const { followed, waiting, day, paid, attackers, repelled, formed } = essences;
  return {
    essences: {
      ...{ followed, waiting, day, paid: writeSums(paid) },
      attackers: Object.fromEntries(
        Object.entries(attackers).sort(([one], [other]) => (one < other ? -1 : 1)),
      ),
      repelled: [...repelled],
      formed: [...formed],
    },
  };
}

export function readEssences(value: unknown, version: number): Pick<Heroes, "essences"> {
  if (version < 51 || value === undefined) return {};
  if (!isRecord(value) || !isCount(value.waiting) || !isCount(value.day)) return invalid();
  const essences: HeroEssences = {
    followed: readFollowed(value.followed),
    waiting: value.waiting,
    day: value.day,
    paid: readSums(value.paid),
    attackers: readAttackers(value.attackers),
    repelled: readMarks(value.repelled),
    formed: readFormed(value.formed),
  };
  return { essences };
}

export function writeGain(gain: EssenceGain | undefined): { readonly essences?: EssenceGain } {
  if (gain === undefined) return {};
  return { essences: { hero: gain.hero, gains: writeSums(gain.gains), waiting: gain.waiting } };
}

export function readGain(value: unknown): { readonly essences?: EssenceGain } {
  if (value === undefined) return {};
  if (!isRecord(value) || !isCount(value.waiting)) return invalid();
  const gains = readSums(value.gains);
  if (Object.keys(gains).length === 0) return invalid();
  return { essences: { hero: readFollowed(value.hero), gains, waiting: value.waiting } };
}
