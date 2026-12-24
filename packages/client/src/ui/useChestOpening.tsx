import { allianceToday } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, TextKey } from "@o27/data";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { keptQuests, lootOf, openAllChests } from "../game/chestLoot";
import { noteGesture } from "../game/gestures";
import type { OpenedChests } from "../game/chestLoot";
import { chestTitle } from "../game/chestTitle";
import { createPart } from "../game/lazyPart";
import type { Opening } from "../game/chestTitle";
import type { GameStore } from "../game/store";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { OnDemand } from "./OnDemand";

export type { Opening };

const chestOverlay = createPart(() =>
  import("./ChestOverlay").then((module) => module.ChestOverlay),
);

export interface ChestOpening {
  /** Le coffre que le joueur est en train d'ouvrir, s'il y en a un. */
  readonly opening: Opening | null;
  readonly covers: boolean;
  readonly onScene: (open: boolean) => void;
  /** Montre un coffre fermé, à toucher. */
  readonly present: (next: Opening) => void;
  /** La scène du coffre, à poser dans la page : rien quand aucun coffre n'est ouvert. */
  readonly overlay: ReactNode;
}

/** L'ordre qui ouvre ce coffre. */
function orderOf(opening: Opening): Order {
  if (opening.kind === "reward") return { type: "openReward", index: 0 };
  return { type: "claimGift" };
}

/**
 * L'ouverture d'un coffre : lequel est montré, l'ordre qui l'ouvre, et sa scène. Un compteur fait
 * repartir la scène d'un coffre fermé quand le joueur passe au suivant.
 */
export function useChestOpening(store: GameStore, state: PlayerState, lang: Lang): ChestOpening {
  const t = (key: TextKey): string => translate(lang, key);
  const [opening, setOpening] = useState<Opening | null>(null);
  const [heroScene, onScene] = useState(false);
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
  const giftWaits = state.alliance !== null && !allianceToday(state).gift;
  const chestWaits = state.chests.length > 0 || giftWaits;
  useEffect(() => {
    if (chestWaits) void chestOverlay.start();
  }, [chestWaits]);
  const present = (next: Opening): void => {
    setOpening(next);
    setCount((before) => before + 1);
  };
  const open = (): OpenedChests | null => {
    if (opening === null) return null;
    const result = store.send(orderOf(opening));
    const loot = result.ok ? lootOf(result.events) : null;
    return loot === null ? null : { loot, count: 1 };
  };
  // QV-09 : tous les coffres qui attendent, chacun par son propre ordre, et un seul récapitulatif.
  const openAll = (): OpenedChests | null => {
    const opened = openAllChests(store.send, state.chests.length);
    if (opened !== null) noteGesture("chestAll");
    return opened;
  };
  const close = (): void => {
    setOpening(null);
  };
  const overlay =
    opening === null ? null : (
      <OnDemand
        key={count}
        part={chestOverlay}
        sheet
        onDismiss={close}
        props={{
          lang,
          ...chestTitle(state, opening, t),
          waiting: state.chests.length,
          onOpen: open,
          ...(opening.kind === "reward" ? { onOpenAll: openAll } : {}),
          onNext: () => {
            present({ kind: "reward" });
          },
          onClose: close,
        }}
      />
    );
  return { opening, covers: opening !== null || heroScene, onScene, present, overlay };
}
