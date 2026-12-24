import type { ReactElement } from "react";
import { expect, it, vi } from "vitest";
import type { PartGap } from "../game/lazyPart";
import { walk } from "./heldHooks.fixture";
import { SlideLayer } from "./SlideParts";

const still = (gap: PartGap): unknown => {
  const part = SlideLayer({ lang: "fr" } as Parameters<typeof SlideLayer>[0]);
  return (part.props as { readonly still: (gap: PartGap) => unknown }).still(gap);
};
const parts = (gap: PartGap): ReactElement<Record<string, unknown>>[] =>
  walk(still(gap)) as ReactElement<Record<string, unknown>>[];

it("les organites de la lame ne viennent pas : la panne se dit, et Réessayer les redemande", () => {
  const retry = vi.fn();
  const [block, text, button] = parts({ kind: "missing", tries: 1, retry });
  expect(block?.props.role).toBe("alert");
  expect(text?.props.children).toBe("Cette planche n’est pas arrivée");
  expect(button?.props.children).toBe("Réessayer");
  (button?.props.onClick as () => void)();
  expect(retry).toHaveBeenCalledOnce();
  expect(parts({ kind: "missing", tries: 2, retry })[2]?.props.children).toBe("Recharger");
  expect(still({ kind: "waiting" })).toBeNull();
  expect(still({ kind: "crashed" })).toBeNull();
});
