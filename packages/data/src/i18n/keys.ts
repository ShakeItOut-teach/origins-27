/** Des clés de texte construites sans collage : chaque clé est écrite en entier et vérifiée. */
import type { RewardChestKind, StatId, TroopId, ZoneEventKind } from "../ids";
import type { HeroId, HeroRarity, HeroRole, HeroSlot } from "../heroes";
import type { TextKey } from "./fr";

/** Le nom de chaque zone de l'océan, de la plus profonde (0) à la terre ferme (la dernière). */
export const ZONE_NAME_KEYS = [
  "zone.0.name",
  "zone.1.name",
  "zone.2.name",
  "zone.3.name",
  "zone.4.name",
] as const satisfies readonly TextKey[];

export const ZONE_TOWARD_KEYS = [
  "zone.0.toward",
  "zone.1.toward",
  "zone.2.toward",
  "zone.3.toward",
] as const satisfies readonly TextKey[];

export function zoneTowardKey(zone: number): TextKey {
  return ZONE_TOWARD_KEYS[zone] ?? ZONE_TOWARD_KEYS[0];
}

/** Le nom savant de chaque zone, de la plus profonde (0) à la terre ferme (la dernière). */
export const ZONE_SCIENCE_KEYS = [
  "zone.0.science",
  "zone.1.science",
  "zone.2.science",
  "zone.3.science",
  "zone.4.science",
] as const satisfies readonly TextKey[];

/** La clé du nom savant d'une zone ; hors des bornes, la plus proche. */
export function zoneScienceKey(zone: number): TextKey {
  const last = ZONE_SCIENCE_KEYS.length - 1;
  const index = Math.max(0, Math.min(last, Math.trunc(zone)));
  return ZONE_SCIENCE_KEYS[index] ?? ZONE_SCIENCE_KEYS[0];
}

/** La clé du nom d'une zone ; hors des bornes, la plus proche. */
export function zoneNameKey(zone: number): TextKey {
  const last = ZONE_NAME_KEYS.length - 1;
  const index = Math.max(0, Math.min(last, Math.trunc(zone)));
  return ZONE_NAME_KEYS[index] ?? ZONE_NAME_KEYS[0];
}

/** Le nom de chaque chapitre des tutos, un par palier : « Naître » (0) à « La terre ferme ». */
export const CHAPTER_NAME_KEYS = [
  "chapter.0.name",
  "chapter.1.name",
  "chapter.2.name",
  "chapter.3.name",
  "chapter.4.name",
  "chapter.5.name",
  "chapter.6.name",
  "chapter.7.name",
  "chapter.8.name",
  "chapter.9.name",
  "chapter.10.name",
  "chapter.11.name",
  "chapter.12.name",
] as const satisfies readonly TextKey[];

/** La clé du nom d’un chapitre ; hors des bornes, le plus proche. */
export function chapterNameKey(chapter: number): TextKey {
  const last = CHAPTER_NAME_KEYS.length - 1;
  const index = Math.max(0, Math.min(last, Math.trunc(chapter)));
  return CHAPTER_NAME_KEYS[index] ?? CHAPTER_NAME_KEYS[0];
}

/** Le nom de chaque ligue, de la plus haute (0) à la plus basse. */
export const LEAGUE_NAME_KEYS = [
  "league.0.name",
  "league.1.name",
  "league.2.name",
  "league.3.name",
  "league.4.name",
  "league.5.name",
] as const satisfies readonly TextKey[];

/** La clé du nom d'une ligue ; hors des bornes, la plus proche. */
export function leagueNameKey(league: number): TextKey {
  const last = LEAGUE_NAME_KEYS.length - 1;
  const index = Math.max(0, Math.min(last, Math.trunc(league)));
  return LEAGUE_NAME_KEYS[index] ?? LEAGUE_NAME_KEYS[0];
}

/**
 * Le nom et le texte de chaque événement de zone, sous la mer et sur la terre ferme : une lignée
 * sortie des eaux les lit sous leur nom de terre (ADR 0115, décision 5).
 */
export const ZONE_EVENT_KEYS = {
  eruption: {
    sea: { name: "event.eruption.name", text: "event.eruption.text" },
    land: { name: "event.eruption.landName", text: "event.eruption.landText" },
  },
  bloom: {
    sea: { name: "event.bloom.name", text: "event.bloom.text" },
    land: { name: "event.bloom.landName", text: "event.bloom.landText" },
  },
  leviathan: {
    sea: { name: "event.leviathan.name", text: "event.leviathan.text" },
    land: { name: "event.leviathan.landName", text: "event.leviathan.landText" },
  },
  anoxia: {
    sea: { name: "event.anoxia.name", text: "event.anoxia.text" },
    land: { name: "event.anoxia.landName", text: "event.anoxia.landText" },
  },
} as const satisfies Record<
  ZoneEventKind,
  Record<"sea" | "land", { readonly name: TextKey; readonly text: TextKey }>
>;

/**
 * Les mots de la mer qu'une lignée sortie des eaux lit sous leur forme de terre (ADR 0115,
 * décision 5) : tout ce qui parle d'un événement de zone, hors de son nom et de son texte
 * (`ZONE_EVENT_KEYS`). Une clé absente se lit pareil sur la terre ferme.
 */
export const LAND_WORD_KEYS = {
  "state.anoxic": "land.state.anoxic",
  "state.weakened": "land.state.weakened",
  "state.leviathanNear": "land.state.leviathanNear",
  "event.leviathan.struck": "land.event.leviathan.struck",
  "event.leviathan.repelled": "land.event.leviathan.repelled",
  "reports.leviathan.won": "land.reports.leviathan.won",
  "reports.leviathan.lost": "land.reports.leviathan.lost",
  "reports.beast.won": "land.reports.beast.won",
  "reports.beast.lost": "land.reports.beast.lost",
  "chest.kind.leviathan": "land.chest.kind.leviathan",
  "label.blooming": "land.label.blooming",
  "battle.line.weakened": "land.battle.line.weakened",
  "news.event.eruption": "land.news.event.eruption",
  "news.event.bloom": "land.news.event.bloom",
  "news.event.leviathan": "land.news.event.leviathan",
  "news.event.anoxia": "land.news.event.anoxia",
} as const satisfies Partial<Record<TextKey, TextKey>>;

/** Le nom de chaque sorte de coffre. */
export const CHEST_KIND_KEYS = {
  quest: "chest.kind.quest",
  challenge: "chest.kind.challenge",
  league: "chest.kind.league",
  leviathan: "chest.kind.leviathan",
  contest: "chest.kind.contest",
  apex: "chest.kind.apex",
} as const satisfies Record<RewardChestKind, TextKey>;

/** Le nom de chaque statistique qu'un bonus peut modifier. */
export const STAT_NAME_KEYS = {
  storage: "stat.storage",
  sugarProduction: "stat.sugarProduction",
  bricksProduction: "stat.bricksProduction",
  buildTime: "stat.buildTime",
  buildCost: "stat.buildCost",
  defense: "stat.defense",
  upkeep: "stat.upkeep",
  travelTime: "stat.travelTime",
  huntProteins: "stat.huntProteins",
  carry: "stat.carry",
  trainTime: "stat.trainTime",
  attack: "stat.attack",
  gather: "stat.gather",
  losses: "stat.losses",
  heroAttack: "stat.heroAttack",
  heroDefense: "stat.heroDefense",
  heroSpeed: "stat.heroSpeed",
} as const satisfies Record<StatId, TextKey>;

/** Le rôle de chaque cellule fille, en une phrase ; celles de niveau 1 n'en ont pas. */
export const TROOP_ROLE_KEYS = {
  hunter: null,
  armored: null,
  swift: null,
  toxic: "troop.toxic.role",
  guardian: "troop.guardian.role",
  scout: "troop.scout.role",
  carrier: "troop.carrier.role",
  rotifer: "troop.rotifer.role",
  tardigrade: "troop.tardigrade.role",
  copepod: "troop.copepod.role",
  salp: "troop.salp.role",
  chaetognath: "troop.chaetognath.role",
  ostracod: "troop.ostracod.role",
  krill: "troop.krill.role",
  larvacean: "troop.larvacean.role",
  eurypterid: "troop.eurypterid.role",
  trilobite: "troop.trilobite.role",
  conodont: "troop.conodont.role",
  nautiloid: "troop.nautiloid.role",
  diatom: "troop.diatom.role",
  beggiatoa: "troop.beggiatoa.role",
  metopus: "troop.metopus.role",
  nauplius: "troop.nauplius.role",
  erythropsidinium: "troop.erythropsidinium.role",
  foraminifer: "troop.foraminifer.role",
  coccolithophore: "troop.coccolithophore.role",
  volvox: "troop.volvox.role",
  ctenophore: "troop.ctenophore.role",
} as const satisfies Record<TroopId, TextKey | null>;

/** Le nom de chaque héros (ADR 0135). */
export const HERO_NAME_KEYS = {
  "heros-ammonite": "hero.heros-ammonite.name",
  "heros-limule": "hero.heros-limule.name",
  "heros-bothriolepis": "hero.heros-bothriolepis.name",
  "heros-coelacanthe": "hero.heros-coelacanthe.name",
  "heros-tiktaalik": "hero.heros-tiktaalik.name",
  "heros-archelon": "hero.heros-archelon.name",
  "heros-helicoprion": "hero.heros-helicoprion.name",
  "heros-ichtyosaure": "hero.heros-ichtyosaure.name",
  "heros-plesiosaure": "hero.heros-plesiosaure.name",
  "heros-dunkleosteus": "hero.heros-dunkleosteus.name",
  "heros-basilosaurus": "hero.heros-basilosaurus.name",
  "heros-liopleurodon": "hero.heros-liopleurodon.name",
  "heros-mosasaure": "hero.heros-mosasaure.name",
  "heros-megalodon": "hero.heros-megalodon.name",
  "heros-xiphactinus": "hero.heros-xiphactinus.name",
  "heros-sarcosuchus": "hero.heros-sarcosuchus.name",
  "heros-jaekelopterus": "hero.heros-jaekelopterus.name",
  "heros-livyatan": "hero.heros-livyatan.name",
  "heros-spinosaure": "hero.heros-spinosaure.name",
  "heros-leedsichthys": "hero.heros-leedsichthys.name",
} as const satisfies Readonly<Record<HeroId, TextKey>>;

/** Le nom de chaque rareté de héros (ADR 0135). */
export const HERO_RARITY_KEYS = {
  common: "heroRarity.common",
  uncommon: "heroRarity.uncommon",
  rare: "heroRarity.rare",
  epic: "heroRarity.epic",
  legendary: "heroRarity.legendary",
  mythic: "heroRarity.mythic",
} as const satisfies Readonly<Record<HeroRarity, TextKey>>;

/** Le nom de chaque rôle de héros : ce que sa force renforce (ADR 0135). */
export const HERO_ROLE_KEYS = {
  attack: "heroRole.attack",
  defense: "heroRole.defense",
  mixed: "heroRole.mixed",
  movement: "heroRole.movement",
} as const satisfies Readonly<Record<HeroRole, TextKey>>;

/** Le nom de chaque place de héros (ADR 0135). */
export const HERO_SLOT_KEYS = {
  offense: "heroSlot.offense",
  defense: "heroSlot.defense",
} as const satisfies Readonly<Record<HeroSlot, TextKey>>;
