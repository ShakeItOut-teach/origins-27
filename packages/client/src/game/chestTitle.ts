/**
 * Le titre et la couleur du coffre montré à l'ouverture : ils disent d'où il vient. Sorti de
 * `ui/useChestOpening.tsx` pour être testé hors de l'écran (règle F-01). Le nom vient de
 * `chestName`, comme dans le stock : sur la terre ferme, le nom de terre.
 */
import { onLand } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";
import { chestName } from "./stock";

/**
 * Ce que le joueur ouvre : un coffre en attente, le cadeau d'alliance. Le coffre d'une tâche du
 * jour se prend dans Héros › Coffres (ADR 0139).
 */
export type Opening = { readonly kind: "reward" } | { readonly kind: "gift" };

/** La couleur du coffre : elle dit d'où il vient. */
export type ChestTone =
  "quest" | "challenge" | "league" | "leviathan" | "contest" | "apex" | "gift";

/** Le titre et la couleur du coffre montré : ils disent d'où il vient. */
export function chestTitle(
  state: PlayerState,
  opening: Opening | null,
  t: (key: TextKey) => string,
): { title: string; tone: ChestTone } {
  if (opening?.kind === "gift") return { title: t("chest.kind.gift"), tone: "gift" };
  const first = state.chests[0];
  if (first === undefined) return { title: t("chest.title"), tone: "quest" };
  // Sur la terre ferme, le coffre porte son nom de terre (ADR 0115, décision 5).
  return { title: chestName(first, t, onLand(state)), tone: first.kind };
}
