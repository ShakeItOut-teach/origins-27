import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { keptQuests, lootOf, openAllChests } from "../game/chestLoot";
import { noteGesture } from "../game/gestures";
import type { ChestLoot } from "../game/chestLoot";
import type { GameStore } from "../game/store";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { ChestOverlay } from "./ChestOverlay";
import type { ChestTone } from "./ChestOverlay";

/** Ce que le joueur ouvre : un coffre en attente, le coffre d'une quête finie, le cadeau d'alliance. */
export type Opening =
  | { readonly kind: "reward" }
  | { readonly kind: "quest"; readonly index: number }
  | { readonly kind: "gift" };

export interface ChestOpening {
  /** Le coffre que le joueur est en train d'ouvrir, s'il y en a un. */
  readonly opening: Opening | null;
  /** Montre un coffre fermé, à toucher. */
  readonly present: (next: Opening) => void;
  /** La scène du coffre, à poser dans la page : rien quand aucun coffre n'est ouvert. */
  readonly overlay: ReactNode;
}

/** Le titre et la couleur du coffre montré : ils disent d'où il vient. */
function chestTitle(
  state: PlayerState,
  opening: Opening | null,
  t: (key: TextKey) => string,
): { title: string; tone: ChestTone } {
  if (opening?.kind === "gift") return { title: t("chest.kind.gift"), tone: "gift" };
  if (opening?.kind === "quest") {
    const tone = state.quests?.items[opening.index]?.challenge === true ? "challenge" : "quest";
    return { title: t(`chest.kind.${tone}`), tone };
  }
  const first = state.chests[0];
  if (first === undefined) return { title: t("chest.title"), tone: "quest" };
  const league =
    first.kind === "league" ? ` · ${t(`league.${String(first.level)}.name` as TextKey)}` : "";
  return { title: `${t(`chest.kind.${first.kind}`)}${league}`, tone: first.kind };
}

/** L'ordre qui ouvre ce coffre. */
function orderOf(opening: Opening): Order {
  if (opening.kind === "reward") return { type: "openReward", index: 0 };
  return opening.kind === "quest"
    ? { type: "claimQuest", index: opening.index }
    : { type: "claimGift" };
}

/**
 * L'ouverture d'un coffre : lequel est montré, l'ordre qui l'ouvre, et sa scène. Un compteur fait
 * repartir la scène d'un coffre fermé quand le joueur passe au suivant.
 */
export function useChestOpening(store: GameStore, state: PlayerState, lang: Lang): ChestOpening {
  const t = (key: TextKey): string => translate(lang, key);
  const [opening, setOpening] = useState<Opening | null>(null);
  const [count, setCount] = useState(0);
  // QV-10 : mesurer les quêtes oubliées que le moteur a gardées en coffres.
  useEffect(
    () =>
      store.onEvents((events) => {
        const kept = keptQuests(events);
        if (kept > 0) noteGesture("questKept", kept);
      }),
    [store],
  );
  const present = (next: Opening): void => {
    setOpening(next);
    setCount((before) => before + 1);
  };
  const open = (): ChestLoot | null => {
    if (opening === null) return null;
    const result = store.send(orderOf(opening));
    return result.ok ? lootOf(result.events) : null;
  };
  // QV-09 : tous les coffres qui attendent, chacun par son propre ordre, et un seul récapitulatif.
  const openAll = (): ChestLoot | null => {
    const total = openAllChests(store.send, state.chests.length);
    if (total !== null) noteGesture("chestAll");
    return total;
  };
  const overlay =
    opening === null ? null : (
      <ChestOverlay
        key={count}
        lang={lang}
        {...chestTitle(state, opening, t)}
        waiting={state.chests.length}
        onOpen={open}
        {...(opening.kind === "reward" ? { onOpenAll: openAll } : {})}
        onNext={() => {
          present({ kind: "reward" });
        }}
        onClose={() => {
          setOpening(null);
        }}
      />
    );
  return { opening, present, overlay };
}
