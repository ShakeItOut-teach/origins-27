import type { EvolutionId } from "@o27/data";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { walk } from "./heldHooks.fixture";
import { MissingEvolution } from "./MissingEvolution";

afterEach(() => {
  countGesturesOn(null);
});

describe("le lien de la case manquante (C-17)", () => {
  it("la montre, et compte `missingEvolutionLink`", () => {
    const items = new Map<string, string>();
    const shelf = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => {
        items.set(key, value);
      },
    };
    countGesturesOn(shelf);
    const chosen: EvolutionId[] = [];
    const tree = MissingEvolution({
      lang: "fr",
      need: { evolution: "venom", level: 3 },
      onChoose: (id) => chosen.push(id),
    });
    const link = walk(tree).find(
      ({ props }) => (props as { "data-testid"?: string })["data-testid"] === "need-venom",
    );
    (link?.props as { onClick?: () => void } | undefined)?.onClick?.();
    expect(chosen).toEqual(["venom"]);
    expect(pendingGestures(shelf)).toEqual({ missingEvolutionLink: 1 });
  });
});
