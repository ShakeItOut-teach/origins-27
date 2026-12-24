import { pageCovered } from "./screenBusy";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";
import { TABS } from "./tabs";
import type { Tab } from "./tabs";
import { tokenMs } from "./tokens";

const HOLD: readonly Tab[] = ["cell"];

export const TABS_MET_V1_KEY = "o27.onglets.v1";
export const TABS_MET_KEY = "o27.onglets.v2";

const KEPT_FROM_V1: readonly Tab[] = ["cell", "map", "stories"];

function readTabs(shelf: Shelf | null, key: string): Tab[] | null {
  const saved = readJson(shelf, key);
  return Array.isArray(saved) ? TABS.filter((tab) => saved.includes(tab)) : null;
}

function readTabsV1(shelf: Shelf | null, open: readonly Tab[]): Tab[] | null {
  const saved = readJson(shelf, TABS_MET_V1_KEY);
  if (!Array.isArray(saved)) return null;
  return TABS.filter((tab) =>
    KEPT_FROM_V1.includes(tab) ? saved.includes(tab) : saved.includes("more") && open.includes(tab),
  );
}

export function readTabsMet(shelf: Shelf | null, open: readonly Tab[], fresh: boolean): Tab[] {
  const kept = readTabs(shelf, TABS_MET_KEY) ?? readTabsV1(shelf, open);
  return kept ?? (fresh ? [] : [...open]);
}

/** Garde les onglets visités ; un appareil qui refuse d'écrire ne bloque rien. */
export function saveTabsMet(shelf: Shelf | null, met: readonly Tab[]): void {
  writeJson(shelf, TABS_MET_KEY, met);
}

export function newTab(
  open: readonly Tab[],
  met: readonly Tab[],
  hold = false,
  told: readonly Tab[] = [],
): Tab | null {
  const order = hold ? HOLD : [...told, ...TABS];
  return order.find((tab) => open.includes(tab) && !met.includes(tab)) ?? null;
}

export function shownTabs(
  open: readonly Tab[],
  met: readonly Tab[],
  hold = false,
  need: readonly Tab[] = [],
  told: readonly Tab[] = [],
): Tab[] {
  const kept = [...met, ...need, ...told, newTab(open, met, hold, told)];
  return open.filter((tab) => kept.includes(tab));
}

/** L'onglet visité rejoint ceux qu'on a vus ; déjà vu, rien ne change. */
export function meet(met: readonly Tab[], tab: Tab): readonly Tab[] {
  return met.includes(tab) ? met : TABS.filter((entry) => met.includes(entry) || entry === tab);
}

export const TABS_TOLD_KEY = "o27.onglets-annonces.v1";

const LOOK_MS = 250;
const TOLD_MS = 1000;

export function readTabsTold(shelf: Shelf | null): Tab[] {
  return readTabs(shelf, TABS_TOLD_KEY) ?? [];
}

export function tabTold(shelf: Shelf | null, tab: Tab): boolean {
  return readTabsTold(shelf).includes(tab);
}

export function tellTab(shelf: Shelf | null, tab: Tab): void {
  writeJson(shelf, TABS_TOLD_KEY, meet(readTabsTold(shelf), tab));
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
