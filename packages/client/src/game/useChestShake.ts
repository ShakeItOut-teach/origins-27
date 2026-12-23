import { useEffect, useEffectEvent, useState } from "react";
import type { ChestLoot, OpenedChests } from "./chestLoot";
import { reducedMotion } from "./motion";
import { tokenMs } from "./tokens";

export type ChestOpener = () => OpenedChests | null;

interface Ask {
  readonly opener: ChestOpener;
}

export interface ChestShake {
  readonly shaking: boolean;
  readonly loot: ChestLoot | null;
  readonly all: number | null;
  readonly refused: boolean;
  readonly touch: (opener: ChestOpener, all: boolean) => void;
}

export function useChestShake(): ChestShake {
  const [shake, setShake] = useState<Ask | null>(null);
  const [opened, setOpened] = useState<OpenedChests | null>(null);
  const [refused, setRefused] = useState(false);

  const reveal = ({ opener }: Ask): void => {
    setShake(null);
    const found = opener();
    if (found === null) setRefused(true);
    else setOpened(found);
  };
  const onShaken = useEffectEvent(reveal);
  useEffect(() => {
    if (shake === null) return undefined;
    const timer = window.setTimeout(() => {
      onShaken(shake);
    }, tokenMs("--dur-chest-shake"));
    return () => {
      window.clearTimeout(timer);
    };
  }, [shake]);
  const touch = (opener: ChestOpener, all: boolean): void => {
    if (opened !== null || refused) return;
    if (shake !== null) reveal(all ? { opener } : shake);
    else if (reducedMotion()) reveal({ opener });
    else setShake({ opener });
  };
  const count = opened?.count ?? 1;
  return {
    shaking: shake !== null,
    loot: opened?.loot ?? null,
    all: count > 1 ? count : null,
    refused,
    touch,
  };
}
