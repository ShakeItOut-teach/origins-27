/**
 * Le compte des gestes faits à l'écran (règle C-17), par exemple « Aller à » sur la carte de
 * l'océan. L'appareil les compte, puis les envoie avec sa visite suivante ; le serveur n'en garde
 * que des totaux par jour et par palier. Rien de personnel : des nombres.
 */
import { GESTURE_MAX, GESTURES, GestureCountSchema } from "@o27/data";
import type { Gesture, Gestures } from "@o27/data";

/** Où l'appareil garde les gestes pas encore envoyés. */
export const GESTURES_KEY = "o27.gestes.v1";

type Shelf = Pick<Storage, "getItem" | "setItem">;

/** Les gestes pas encore envoyés. Une valeur absente, ancienne ou abîmée ne casse rien. */
export function pendingGestures(storage: Shelf): Gestures {
  let saved: unknown;
  try {
    saved = JSON.parse(storage.getItem(GESTURES_KEY) ?? "{}");
  } catch {
    return {};
  }
  if (typeof saved !== "object" || saved === null || Array.isArray(saved)) return {};
  const counts = new Map(Object.entries(saved));
  const found: Gestures = {};
  for (const gesture of GESTURES) {
    const parsed = GestureCountSchema.safeParse(counts.get(gesture));
    if (parsed.success) found[gesture] = parsed.data;
  }
  return found;
}

function save(storage: Shelf, gestures: Gestures): void {
  try {
    storage.setItem(GESTURES_KEY, JSON.stringify(gestures));
  } catch {
    // Stockage bloqué ou plein : le compte se perd, le jeu continue.
  }
}

/** Un geste de plus, sans dépasser le plafond. */
export function addGesture(storage: Shelf, gesture: Gesture): void {
  const gestures = pendingGestures(storage);
  gestures[gesture] = Math.min(GESTURE_MAX, (gestures[gesture] ?? 0) + 1);
  save(storage, gestures);
}

/** Le serveur a reçu ces gestes : ils partent ; ceux faits entre-temps restent. */
export function gesturesSent(storage: Shelf, sent: Gestures): void {
  const before = pendingGestures(storage);
  const left: Gestures = {};
  for (const gesture of GESTURES) {
    const count = (before[gesture] ?? 0) - (sent[gesture] ?? 0);
    if (count > 0) left[gesture] = count;
  }
  save(storage, left);
}

/** L'appareil où compter ; sans serveur (l'essai accéléré), rien n'est compté. */
let counting: Shelf | null = null;

export function countGesturesOn(storage: Shelf | null): void {
  counting = storage;
}

/** Note un geste du joueur, si le jeu en compte sur cet appareil. */
export function noteGesture(gesture: Gesture): void {
  if (counting !== null) addGesture(counting, gesture);
}
