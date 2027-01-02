import { HEROES, HERO_IDS } from "@o27/data";
import type { HeroId } from "@o27/data";
import { HERO_NEWS } from "@o27/data/hero-news";
import { NAME_MAX } from "./crowd";
import { isCount, isRecord } from "./save-guards";
import type { PlayerState } from "./types";

export interface HeroNews {
  readonly name: string;
  readonly hero: HeroId;
  readonly at: number;
}

type Heroes = Pick<PlayerState, "heroes">;

const isMythic = (hero: HeroId): boolean => HEROES.heroes[hero].rarity === "mythic";
const isLegendary = (hero: HeroId): boolean => HEROES.heroes[hero].rarity === "legendary";

export function heroesToAnnounce(before: Heroes, after: Heroes): readonly HeroId[] {
  const had = (hero: HeroId): boolean => before.heroes.owned[hero] !== undefined;
  const gained = HERO_IDS.filter((hero) => after.heroes.owned[hero] !== undefined && !had(hero));
  const first = HERO_IDS.some((hero) => isLegendary(hero) && had(hero))
    ? undefined
    : gained.find(isLegendary);
  return gained.filter((hero) => isMythic(hero) || hero === first);
}

function readOne(raw: unknown): HeroNews | null {
  if (!isRecord(raw)) return null;
  const { name } = raw;
  const hero = HERO_IDS.find((id) => id === raw.hero);
  const at = typeof raw.at === "string" ? Number(raw.at) : raw.at;
  if (typeof name !== "string" || name.length === 0 || name.length > NAME_MAX) return null;
  if (hero === undefined || !(isMythic(hero) || isLegendary(hero)) || !isCount(at)) return null;
  return { name, hero, at };
}

export function readHeroNews(raw: unknown): readonly HeroNews[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, HERO_NEWS.read).flatMap((one) => readOne(one) ?? []);
}

export function freshHeroNews(list: readonly HeroNews[], now: number): readonly HeroNews[] {
  return list
    .filter(({ at }) => now - at < HERO_NEWS.keepMinutes * 60_000)
    .sort((one, other) => one.at - other.at);
}
