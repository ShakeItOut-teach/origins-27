import { capacity, createPlayer } from "@o27/core";
import type { TextKey } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { formatShort, translate } from "../game/text";
import { Counters, ResourceCounter } from "./Counters";

const props = {
  state: { ...createPlayer(7, 0, 1000), tier: 4 },
  lang: "fr" as const,
  t: (key: TextKey) => translate("fr", key),
  ids: ["sugar", "bricks"] as const,
  rates: false,
  energy: true,
  taps: [],
  wall: 0,
  fullFlash: 0,
};

describe("un compteur de ressource (retour du 13/12/2026)", () => {
  it("dit ce que la réserve garde au plus", () => {
    const bar = renderToStaticMarkup(createElement(Counters, props));
    for (const id of props.ids) {
      const max = translate("fr", "counter.cap").replace(
        "{n}",
        formatShort(capacity(props.state, id), "fr"),
      );
      expect(bar).toContain(`data-testid="cap-${id}">${max}<`);
    }
  });

  it("est un bouton, qui ouvre la fiche de sa ressource", () => {
    const onOpen = vi.fn();
    const counter = ResourceCounter({ id: "bricks", props, onOpen }) as ReactElement<{
      type: string;
      onClick: () => void;
    }>;
    expect(isValidElement(counter)).toBe(true);
    expect(counter.type).toBe("button");
    expect(counter.props.type).toBe("button");
    counter.props.onClick();
    expect(onOpen).toHaveBeenCalledWith("bricks");
  });
});
