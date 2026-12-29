/**
 * Le stock (tâche R-141, ADR 0034 à 0036) : ce que le joueur garde pour plus tard, les coffres
 * pas encore ouverts et les accélérateurs. Un point rouge dit ce qui est nouveau ; il disparaît
 * quand le joueur l'a vu dans la fiche (ADR 0042, section 10). Ce qui a été vu est gardé sur
 * l'appareil : sur un autre appareil, les points reviennent une fois.
 */
import { boostsKept } from "@o27/core";
import type { PlayerState, RewardChest } from "@o27/core";
import { CHEST_KIND_KEYS, leagueNameKey } from "@o27/data";
import type { TextKey } from "@o27/data";
import { landWordKey } from "./eventNames";
import { isOrderOpen } from "./unlock";

/** Où l'appareil garde ce qui a été vu dans le stock. */
export const STOCK_SEEN_KEY = "o27.stockSeen.v1";
/** Au plus, pour la lecture : un stock n'a jamais autant de coffres. */
const SEEN_MAX = 500;

type Shelf = Pick<Storage, "getItem" | "setItem">;

/** Le contenu du stock : les identifiants des coffres et le nombre d'accélérateurs. */
export interface StockItems {
  readonly chests: readonly string[];
  readonly boosts: number;
}

/** Ce qui a été vu : la même forme que le contenu. */
export type StockSeen = StockItems;

/** Ce qui est nouveau, et combien d'objets en tout. */
export interface StockFresh extends StockItems {
  readonly count: number;
}

/** Un identifiant par coffre : sa sorte, son heure et sa ligue ; un rang si deux se ressemblent. */
export function chestIds(chests: readonly RewardChest[]): string[] {
  const met = new Map<string, number>();
  return chests.map((chest) => {
    const base = `${chest.kind}-${String(chest.at)}-${String(chest.level)}`;
    const times = (met.get(base) ?? 0) + 1;
    met.set(base, times);
    return times === 1 ? base : `${base}-${String(times)}`;
  });
}

/** Le contenu du stock. Les accélérateurs n'y sont qu'à partir du palier où ils servent. */
export function stockItems(state: Pick<PlayerState, "tier" | "chests" | "boostMs">): StockItems {
  return {
    chests: chestIds(state.chests),
    boosts: isOrderOpen("useBoost", state.tier) ? boostsKept(state) : 0,
  };
}

/**
 * Le nom d'un coffre ; celui d'une ligue dit laquelle. Sur la terre ferme (`land`), le coffre du
 * Léviathan est celui du grand prédateur (ADR 0115).
 */
export function chestName(chest: RewardChest, t: (key: TextKey) => string, land: boolean): string {
  if (chest.kind === "contest") return t("chest.contestName").replace("{n}", String(chest.level));
  if (chest.kind !== "league") return t(landWordKey(land, CHEST_KIND_KEYS[chest.kind]));
  return t("chest.leagueName").replace("{league}", t(leagueNameKey(chest.level)));
}

/** Ce qui est nouveau dans le stock : ce qui n'a pas encore été vu. */
export function freshInStock(items: StockItems, seen: StockSeen): StockFresh {
  const known = new Set(seen.chests);
  const chests = items.chests.filter((id) => !known.has(id));
  const boosts = Math.max(0, items.boosts - seen.boosts);
  return { chests, boosts, count: chests.length + boosts };
}

export function bothFresh(shown: StockFresh, late: StockFresh): StockFresh {
  return {
    chests: [...shown.chests, ...late.chests],
    boosts: shown.boosts + late.boosts,
    count: shown.count + late.count,
  };
}

/** Rien de vu. */
export const NOTHING_SEEN: StockSeen = { chests: [], boosts: 0 };

/** Ce qui a été vu. Une valeur absente, ancienne ou abîmée ne casse rien. */
export function readSeen(storage: Shelf): StockSeen {
  let saved: unknown;
  try {
    saved = JSON.parse(storage.getItem(STOCK_SEEN_KEY) ?? "null");
  } catch {
    return NOTHING_SEEN;
  }
  if (typeof saved !== "object" || saved === null || Array.isArray(saved)) return NOTHING_SEEN;
  const fields = new Map<string, unknown>(Object.entries(saved));
  const chests = fields.get("chests");
  const boosts = fields.get("boosts");
  return {
    chests: Array.isArray(chests)
      ? chests.slice(0, SEEN_MAX).filter((id): id is string => typeof id === "string")
      : [],
    boosts: typeof boosts === "number" && Number.isInteger(boosts) && boosts > 0 ? boosts : 0,
  };
}

/** Garde ce qui a été vu ; `false` si l'appareil refuse d'écrire (stockage bloqué ou plein). */
export function saveSeen(storage: Shelf, seen: StockSeen): boolean {
  try {
    storage.setItem(STOCK_SEEN_KEY, JSON.stringify({ chests: seen.chests, boosts: seen.boosts }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Remet ce qui a été vu au pas du stock : un coffre ouvert sort de la liste (elle ne grossit
 * pas) ; des accélérateurs dépensés font baisser le compte vu, pour que le prochain gagné soit
 * nouveau. Rend `seen` lui-même s'il n'y a rien à changer.
 */
export function settleSeen(seen: StockSeen, items: StockItems): StockSeen {
  const present = new Set(items.chests);
  const chests = seen.chests.filter((id) => present.has(id));
  const boosts = Math.min(seen.boosts, items.boosts);
  if (chests.length === seen.chests.length && boosts === seen.boosts) return seen;
  return { chests, boosts };
}
