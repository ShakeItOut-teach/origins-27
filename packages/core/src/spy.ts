/**
 * L'espionnage. Les Récepteurs logent des sondes, qui se reforment avec le temps ; chaque
 * espionnage en coûte une. Le niveau des Récepteurs fixe ce que le rapport révèle, et un
 * organisme dont les Récepteurs sont plus hauts déjoue l'espion : la sonde est perdue.
 * L'Œil des 27 chemins (l'Ocelle) espionne avec deux niveaux de plus, et déjoue de même.
 * Aucun hasard (règle du propriétaire du 26/11/2026).
 */
import { BALANCE, ORGANELLE_IDS, SEASON_DAYS } from "@o27/data";
import { heldAt, occupantSince } from "./crowd";
import { pathSpyLevels } from "./paths";
import { raidOffer } from "./rivals";
import type { Rival } from "./rivals";
import { foePower } from "./stats";
import type { GameEvent, HumanIntel, OrderErrorCode, PlayerState, SpySeen, Step } from "./types";

const RULES = BALANCE.rivals.spy;
const HOUR_MS = 3_600_000;
export const SPIED_MS = RULES.hours * HOUR_MS;

/** Combien de sondes chaque niveau de Récepteurs loge. */
function spiesPerLevel(): number {
  for (const id of ORGANELLE_IDS) {
    const effect = BALANCE.organelles[id].effect;
    if (effect.kind === "spy") return effect.spiesPerLevel;
  }
  return 0;
}

/** Le niveau des Récepteurs du joueur : c'est aussi celui de ses sondes. */
export function receptorLevel(state: PlayerState): number {
  return state.organelles.receptor;
}

/**
 * Le niveau d'espion du joueur : ses Récepteurs, plus ce que sa branche y ajoute (l'Œil). C'est
 * lui qui fixe ce qu'un rapport révèle, et qui déjoue les espions d'en face.
 */
export function spyPower(state: PlayerState): number {
  const level = receptorLevel(state);
  return level <= 0 ? 0 : level + pathSpyLevels(state);
}

/** Combien de sondes les Récepteurs peuvent loger. */
export function spyCapacity(state: PlayerState): number {
  return receptorLevel(state) * spiesPerLevel();
}

export interface Spies {
  readonly spies: number;
  readonly spiesAt: number;
}

/** Les sondes à cet instant : une de plus toutes les deux heures, jusqu'à la capacité. */
export function spiesAt(state: PlayerState, now: number): Spies {
  const max = spyCapacity(state);
  if (state.spies >= max) return { spies: Math.min(state.spies, max), spiesAt: now };
  const regenMs = RULES.regenHours * HOUR_MS;
  const gained = Math.floor(Math.max(0, now - state.spiesAt) / regenMs);
  if (state.spies + gained >= max) return { spies: max, spiesAt: now };
  return { spies: state.spies + gained, spiesAt: state.spiesAt + gained * regenMs };
}

export function nextSpyAt(state: PlayerState): number | null {
  const { spies, spiesAt: since } = spiesAt(state, state.now);
  return spies >= spyCapacity(state) ? null : since + RULES.regenHours * HOUR_MS;
}

/**
 * Les Récepteurs d'un organisme simulé : ils montent avec la saison et son tempérament, et
 * s'arrêtent au dernier jour.
 */
export function rivalReceptors(rival: Rival, day: number): number {
  const days = Math.min(Math.max(0, day), SEASON_DAYS);
  return Math.floor((days * rival.temper) / (100 * RULES.rivalDaysPerLevel));
}

/** Ce qu'un rapport d'espionnage de ce niveau révèle. */
export interface SpyReveal {
  /** Le total de ses ressources. */
  readonly total: boolean;
  /** Ce qu'une attaque peut emporter, ressource par ressource. */
  readonly available: boolean;
  /** Sa garde exacte : on sait alors si l'attaque gagne. */
  readonly power: boolean;
  /** Ses troupes (sa force d'attaque) : à ± 50 %, puis à ± 15 %, puis exactes ; 100 = rien. */
  readonly troopsMargin: number | null;
  /** Tout : troupes exactes et point faible. */
  readonly everything: boolean;
}

export function spyReveal(level: number): SpyReveal {
  const reveal = RULES.reveal;
  const everything = level >= reveal.everything;
  return {
    total: level >= reveal.total,
    available: level >= reveal.available,
    power: level >= reveal.power,
    troopsMargin: everything
      ? 0
      : level >= reveal.troopsClose
        ? RULES.closePercent
        : level >= reveal.troopsRough
          ? RULES.roughPercent
          : null,
    everything,
  };
}

/**
 * La garde d'un organisme qu'on n'a pas espionné, à peu près : une fourchette à ± `guardMarginPercent`,
 * jamais sous 1.
 */
export function guardEstimate(guard: number): { readonly low: number; readonly high: number } {
  const low = Math.floor(guard * ((100 - RULES.guardMarginPercent) / 100));
  return {
    low: Math.max(1, low),
    high: Math.ceil(guard * ((100 + RULES.guardMarginPercent) / 100)),
  };
}

/**
 * Ce que voit la sonde chez un organisme simulé (ADR 0146) : sa garde exacte, si le niveau la
 * révèle, telle que le joueur la rencontre (ses bonus d'attaque l'affaiblissent), comme sa fiche
 * et comme la garde que le moteur fige au départ d'une attaque. C'est la seule chose que
 * l'espionnage change à sa fiche.
 */
export function rivalSeen(state: PlayerState, rival: Rival, level: number): SpySeen {
  if (!spyReveal(level).power) return { level };
  return { level, defense: foePower(state, raidOffer(state, rival, state.now).guard) };
}

/**
 * Ce que voit la sonde chez un humain (ADR 0146) : la photo de sa partie, réduite à ce que le
 * niveau révèle. Sans sa partie (une prévision sur l'appareil), le niveau seul.
 */
export function humanSeen(level: number, intel: HumanIntel | null): SpySeen {
  if (intel === null) return { level };
  const reveal = spyReveal(level);
  const { sugar, bricks, proteins } = intel;
  return {
    level,
    ...(reveal.power ? { defense: intel.defense } : {}),
    ...(reveal.total ? { total: intel.total } : {}),
    ...(reveal.available ? { loot: { sugar, bricks, proteins } } : {}),
    ...(reveal.troopsMargin === null || intel.troops !== null
      ? {}
      : { cells: { low: intel.troopsLow, high: intel.troopsHigh } }),
    ...(intel.troops === null ? {} : { troops: intel.troops }),
    ...(reveal.everything ? { shieldUntil: intel.shieldUntil } : {}),
  };
}

/** L'espionnage réussi, avec ce que la sonde a vu : le journal en fait un rapport (ADR 0146). */
function spiedEvent(at: number, rival: string, level: number, seen: SpySeen): GameEvent {
  return { type: "rivalSpied", at, rival, level, seen };
}

/** L'espionnage réussi d'un humain, avec la photo de sa partie quand le serveur l'a. */
export function humanSpied(
  at: number,
  rival: string,
  level: number,
  intel: HumanIntel | null,
): GameEvent {
  return spiedEvent(at, rival, level, humanSeen(level, intel));
}

export function spyHolds(state: PlayerState, rivalId: string, now: number): boolean {
  const until = state.spiedUntil[rivalId] ?? 0;
  const spiedAt = Math.max(0, until - SPIED_MS);
  return until > now && heldAt(occupantSince(state, rivalId), spiedAt);
}

/** Le niveau du renseignement qu'on a sur un rival ; 0 s'il n'est pas (ou plus) espionné. */
export function spiedLevel(state: PlayerState, rivalId: string): number {
  return spyHolds(state, rivalId, state.now) ? (state.spyLevels[rivalId] ?? 0) : 0;
}

/**
 * Espionner un rival : une sonde part. Si ses Récepteurs sont plus hauts que les siens,
 * l'espionnage échoue et la sonde est perdue ; sinon le rapport vaut pour quelques heures.
 */
export function spyOn(
  state: PlayerState,
  rival: Rival,
  day: number,
): Step | { readonly error: OrderErrorCode } {
  if (receptorLevel(state) <= 0) return { error: "notBuilt" };
  const level = spyPower(state);
  if (spiedLevel(state, rival.id) >= level) return { error: "alreadySpied" };
  const now = spiesAt(state, state.now);
  if (now.spies <= 0) return { error: "noSpies" };
  const spent: PlayerState = { ...state, spies: now.spies - 1, spiesAt: now.spiesAt };
  if (rivalReceptors(rival, day) > level) {
    const failed: GameEvent = { type: "rivalSpyFailed", at: state.now, rival: rival.id };
    return { state: spent, events: [failed] };
  }
  return {
    state: {
      ...spent,
      spiedUntil: { ...state.spiedUntil, [rival.id]: state.now + SPIED_MS },
      spyLevels: { ...state.spyLevels, [rival.id]: level },
    },
    events: [spiedEvent(state.now, rival.id, level, rivalSeen(state, rival, level))],
  };
}
