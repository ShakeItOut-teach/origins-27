import type { HeroId } from "@o27/data";
import { useContext, useEffect, useState } from "react";
import { OrderRefusals } from "./orderRefusals";

export const FOLLOW_REASONS = { tooRare: "essence.mythic", maxStars: "essence.full" } as const;

export function useFollowRefused(
  hero: HeroId,
): readonly [boolean, (order: HeroId, accepted: boolean) => void] {
  const listen = useContext(OrderRefusals);
  const [refused, setRefused] = useState<HeroId | null>(null);
  useEffect(
    () =>
      listen("followHero", (order) => {
        if (order.hero !== hero) return false;
        setRefused(hero);
        return true;
      }),
    [listen, hero],
  );
  return [
    refused === hero,
    (order, accepted) => {
      setRefused(accepted ? null : order);
    },
  ];
}
