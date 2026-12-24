import type { OrderResult } from "@o27/core";
import type { Order } from "@o27/data";
import { isValidElement } from "react";
import type { ReactNode } from "react";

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

export function spy(ok: boolean) {
  const sent: Order[] = [];
  const send = (order: Order): OrderResult => {
    sent.push(order);
    return (ok ? { ok: true } : { ok: false, error: "noHero" }) as OrderResult;
  };
  return { sent, send };
}
