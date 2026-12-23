import { useEffect, useEffectEvent, useState } from "react";
import type { ChestLoot } from "./chestLoot";
import { reducedMotion } from "./motion";
import { tokenMs } from "./tokens";

type Opener = () => ChestLoot | null;

interface Shake {
  readonly opener: Opener;
  readonly count: number | null;
}

export interface ChestShake {
  readonly shaking: boolean;
  readonly loot: ChestLoot | null;
  readonly all: number | null;
  readonly touch: (opener: Opener, count: number | null) => void;
}

export function useChestShake(onRefused: () => void): ChestShake {
  const [shake, setShake] = useState<Shake | null>(null);
  const [loot, setLoot] = useState<ChestLoot | null>(null);
  const [all, setAll] = useState<number | null>(null);

  const reveal = ({ opener, count }: Shake): void => {
    setShake(null);
    const found = opener();
    if (found === null) onRefused();
    else {
      setLoot(found);
      setAll(count);
    }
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
  const touch = (opener: Opener, count: number | null): void => {
    if (loot !== null) return;
    if (shake !== null) reveal(shake);
    else if (reducedMotion()) reveal({ opener, count });
    else setShake({ opener, count });
  };
  return { shaking: shake !== null, loot, all, touch };
}
