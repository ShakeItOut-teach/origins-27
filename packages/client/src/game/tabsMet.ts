/**
 * Les onglets qui apparaissent un à un (lot 5 de la refonte v3, ADR 0147) : un onglet ouvert par
 * la table de déblocage, mais jamais visité sur cet appareil, est « nouveau ». Il se montre seul,
 * annoncé et mis en lumière ; le suivant attend qu'on l'ait visité. Jamais un onglet avant son
 * palier (la table décide), jamais un piège : l'onglet nouveau est toujours là, à toucher.
 */
import type { Tab } from "./tabs";

/** L'ordre où les onglets se présentent : les héros d'abord (les coffres d'arrivée), Plus en dernier. */
export const REVEAL_ORDER: readonly Tab[] = ["heroes", "cell", "map", "stories", "more"];

/** Tant que les coffres d'arrivée sont fermés, seul l'onglet qui les garde se présente. */
const HOLD_ORDER: readonly Tab[] = ["heroes"];

/** Où l'appareil retient les onglets déjà visités. */
export const TABS_MET_KEY = "o27.onglets.v1";

type Shelf = Pick<Storage, "getItem" | "setItem">;

/**
 * Les onglets déjà visités. Rien de gardé : un joueur d'avant cette règle a déjà vu tous ses
 * onglets ouverts (`open`), une partie neuve n'en a vu aucun.
 */
export function readTabsMet(storage: Shelf, open: readonly Tab[], fresh: boolean): Tab[] {
  try {
    const saved: unknown = JSON.parse(storage.getItem(TABS_MET_KEY) ?? "null");
    if (Array.isArray(saved)) return REVEAL_ORDER.filter((tab) => saved.includes(tab));
  } catch {
    // Illisible : comme rien de gardé.
  }
  return fresh ? [] : [...open];
}

/** Garde les onglets visités ; un appareil qui refuse d'écrire ne bloque rien. */
export function saveTabsMet(storage: Shelf, met: readonly Tab[]): void {
  try {
    storage.setItem(TABS_MET_KEY, JSON.stringify(met));
  } catch {
    // Le stockage bloqué ou plein : on le reverra nouveau, rien de plus.
  }
}

/**
 * L'onglet nouveau du moment : le premier ouvert et pas encore visité, dans l'ordre. `hold` : les
 * coffres d'arrivée sont encore fermés ; seuls les Héros, qui les gardent, peuvent être nouveaux.
 */
export function newTab(open: readonly Tab[], met: readonly Tab[], hold = false): Tab | null {
  const order = hold ? HOLD_ORDER : REVEAL_ORDER;
  return order.find((tab) => open.includes(tab) && !met.includes(tab)) ?? null;
}

/**
 * Les onglets montrés, dans l'ordre de la barre : ceux déjà visités, le seul nouveau, et ceux où
 * mène le tuto en cours (`need`). Tant que les coffres d'arrivée sont fermés, les Héros restent
 * toujours là, même si l'arrivée n'a pas pu se montrer et que la cellule a été vue d'abord.
 */
export function shownTabs(
  open: readonly Tab[],
  met: readonly Tab[],
  hold = false,
  need: readonly Tab[] = [],
): Tab[] {
  const fresh = newTab(open, met, hold);
  return open.filter((tab) => met.includes(tab) || tab === fresh || need.includes(tab));
}

/** L'onglet visité rejoint ceux qu'on a vus ; déjà vu, rien ne change. */
export function meet(met: readonly Tab[], tab: Tab): readonly Tab[] {
  return met.includes(tab)
    ? met
    : REVEAL_ORDER.filter((entry) => met.includes(entry) || entry === tab);
}
