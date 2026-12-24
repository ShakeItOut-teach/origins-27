import { createPlayer, newHeroes } from "@o27/core";
import type { Heroes, OrderResult, OwnedHero, PlayerState } from "@o27/core";
import type { HeroId, Order } from "@o27/data";
import type { ReactElement, ReactNode } from "react";
import { walk } from "./heldHooks.fixture";

export const grown = (level: number, stars = 0, experience = 0): OwnedHero => ({
  level,
  stars,
  experience,
});

export function growing(patch: Partial<Heroes>, tier = 9): PlayerState {
  const heroes = { ...newHeroes(), ...patch };
  return { ...createPlayer(7, 0, 1000), tier, heroes };
}

export function rich(hero: HeroId, owned: OwnedHero, cells: number, amber: number): PlayerState {
  return growing({
    owned: { [hero]: owned },
    cells: { ...newHeroes().cells, [hero]: cells },
    amber,
  });
}

export function spy(ok: boolean) {
  const sent: Order[] = [];
  const send = (order: Order): OrderResult => {
    sent.push(order);
    return (ok ? { ok: true } : { ok: false, error: "noHero" }) as OrderResult;
  };
  return { sent, send };
}

interface Tapped {
  readonly "data-testid"?: string;
  readonly onClick: () => void;
}

export function button(node: ReactNode, testId: string): Tapped {
  const found = (walk(node) as ReactElement<Tapped>[]).find(
    (one) => one.type === "button" && one.props["data-testid"] === testId,
  );
  if (found === undefined) throw new Error(`bouton absent : ${testId}`);
  return found.props;
}
