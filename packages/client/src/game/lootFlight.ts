/**
 * Le butin d'un coffre qui part vers les compteurs (retour du propriétaire du 13/12/2026, tel
 * qu'il l'a écrit : « Quand on ouvre un coffre l'énergie et les ressources glissent dans. Ltre
 * stock, comme pour les clics vers l'ATP. »). Le coffre s'ouvre sous un voile sombre qui cache
 * les compteurs : le butin part donc quand le joueur referme le coffre, de l'endroit où il était
 * écrit. Ce n'est que de l'affichage : le moteur a déjà tout compté à l'ouverture.
 */
import { MICRO } from "@o27/core";
import type { ResourceId } from "@o27/data";
import type { ChestLoot } from "./chestLoot";
import { grainCount } from "./gains";

type LootKind = ResourceId | "energy";

/** Ce qui vole : une ressource, l'énergie, ou les crédits d'un don. */
export type FlightKind = LootKind | "credits";

/** Un envol : d'où il part, vers quel compteur, et combien de grains. */
export interface LootLaunch {
  readonly kind: FlightKind;
  readonly x: number;
  readonly y: number;
  readonly grains: number;
}

/** Les sortes de butin qui volent, dans l'ordre du coffre. Les accélérateurs vont au stock. */
export const FLYING: readonly LootKind[] = ["sugar", "bricks", "proteins", "energy"];

/**
 * Les envols d'un butin : un par gain, depuis l'endroit où il est écrit (`from`), s'il est
 * encore à l'écran. Les ressources comptent en millionièmes, l'énergie en unités.
 */
export function lootLaunches(
  loot: ChestLoot,
  from: (kind: LootKind) => { readonly x: number; readonly y: number } | null,
): LootLaunch[] {
  const launches: LootLaunch[] = [];
  for (const kind of FLYING) {
    const amount = loot[kind];
    if (amount <= 0) continue;
    const place = from(kind);
    if (place === null) continue;
    const grains = kind === "energy" ? grainCount(amount, 1) : grainCount(amount, MICRO);
    launches.push({ kind, x: place.x, y: place.y, grains });
  }
  return launches;
}

type Listener = (launches: readonly LootLaunch[]) => void;
const listeners = new Set<Listener>();

/** Écoute les envols ; rend de quoi arrêter d'écouter. */
export function onLootHome(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function sendLootFrom(loot: ChestLoot, written: ParentNode | null): void {
  sendLootHome(
    lootLaunches(loot, (kind) => {
      const box = written?.querySelector(`[data-flight="${kind}"]`)?.getBoundingClientRect();
      return box === undefined ? null : { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }),
  );
}

/** Fait partir un butin vers ses compteurs. */
export function sendLootHome(launches: readonly LootLaunch[]): void {
  if (launches.length === 0) return;
  for (const listener of listeners) listener(launches);
}
