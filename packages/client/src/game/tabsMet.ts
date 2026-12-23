/**
 * Les onglets qui apparaissent un à un (lot 5 de la refonte v3, ADR 0147) : un onglet ouvert par
 * la table de déblocage, mais jamais visité sur cet appareil, est « nouveau ». Il se montre seul,
 * annoncé et mis en lumière ; le suivant attend qu'on l'ait visité. Jamais un onglet avant son
 * palier (la table décide), jamais un piège : l'onglet nouveau est toujours là, à toucher.
 */
import { pageCovered } from "./screenBusy";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";
import type { Tab } from "./tabs";
import { tokenMs } from "./tokens";

/** L'ordre où les onglets se présentent : les héros d'abord (les coffres d'arrivée), Plus en dernier. */
export const REVEAL_ORDER: readonly Tab[] = ["heroes", "cell", "map", "stories", "more"];

/** Tant que les coffres d'arrivée sont fermés, seul l'onglet qui les garde se présente. */
const HOLD_ORDER: readonly Tab[] = ["heroes"];

/** Où l'appareil retient les onglets déjà visités. */
export const TABS_MET_KEY = "o27.onglets.v1";

function readTabs(shelf: Shelf | null, key: string): Tab[] | null {
  const saved = readJson(shelf, key);
  return Array.isArray(saved) ? REVEAL_ORDER.filter((tab) => saved.includes(tab)) : null;
}

/**
 * Les onglets déjà visités. Rien de gardé : un joueur d'avant cette règle a déjà vu tous ses
 * onglets ouverts (`open`), une partie neuve n'en a vu aucun.
 */
export function readTabsMet(shelf: Shelf | null, open: readonly Tab[], fresh: boolean): Tab[] {
  return readTabs(shelf, TABS_MET_KEY) ?? (fresh ? [] : [...open]);
}

/** Garde les onglets visités ; un appareil qui refuse d'écrire ne bloque rien. */
export function saveTabsMet(shelf: Shelf | null, met: readonly Tab[]): void {
  writeJson(shelf, TABS_MET_KEY, met);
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

export const TABS_TOLD_KEY = "o27.onglets-annonces.v1";

const LOOK_MS = 250;
const TOLD_MS = 1000;

function readTold(shelf: Shelf | null): Tab[] {
  return readTabs(shelf, TABS_TOLD_KEY) ?? [];
}

export function tabTold(shelf: Shelf | null, tab: Tab): boolean {
  return readTold(shelf).includes(tab);
}

export function tellTab(shelf: Shelf | null, tab: Tab): void {
  writeJson(shelf, TABS_TOLD_KEY, meet(readTold(shelf), tab));
}

export function runTabNew(
  shelf: Shelf | null,
  tab: Tab,
  onSeen: () => void,
  onEnd: () => void,
): () => void {
  const length = tokenMs("--dur-story");
  let seen = 0;
  const timer = setInterval(() => {
    if (pageCovered(document)) return;
    if (seen === 0) onSeen();
    seen += LOOK_MS;
    if (seen === TOLD_MS) tellTab(shelf, tab);
    if (seen < length) return;
    clearInterval(timer);
    onEnd();
  }, LOOK_MS);
  return () => {
    clearInterval(timer);
  };
}
