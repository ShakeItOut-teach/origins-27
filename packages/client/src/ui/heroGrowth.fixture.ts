import { createPlayer, newHeroes } from "@o27/core";
import type { Heroes, OrderResult, OwnedHero, PlayerState } from "@o27/core";
import type { HeroId, Order } from "@o27/data";
import { isValidElement } from "react";
import type { ReactNode } from "react";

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

type Clickable = { readonly onClick: () => void };

export function button(node: ReactNode, testId: string): Clickable | null {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) {
      const found = button(child, testId);
      if (found) return found;
    }
    return null;
  }
  if (!isValidElement<{ children?: ReactNode; onClick?: () => void; "data-testid"?: string }>(node))
    return null;
  const { onClick } = node.props;
  if (node.type === "button" && node.props["data-testid"] === testId && onClick) return { onClick };
  return button(node.props.children, testId);
}
