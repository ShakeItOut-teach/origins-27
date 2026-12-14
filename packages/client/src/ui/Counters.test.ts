import { createPlayer } from "@o27/core";
import { isValidElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { countGesturesOn, pendingGestures } from "../game/gestures";
import { translate } from "../game/text";
import { Counter } from "./Counters";

function memory() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  };
}

const props = {
  state: createPlayer(1, 0, 1000),
  lang: "fr" as const,
  t: (key: Parameters<typeof translate>[1]) => translate("fr", key),
  ids: ["sugar"] as const,
  rates: true,
  energy: false,
  taps: [],
  wall: 1000,
  fullFlash: 0,
  attack: null,
};

afterEach(() => {
  countGesturesOn(null);
});

describe("un compteur de ressource qu'on touche (ADR 0098)", () => {
  it("ouvre la fiche de sa ressource et compte le geste `resourceSheet` (règle C-17)", () => {
    const shelf = memory();
    countGesturesOn(shelf);
    const opened: string[] = [];
    const button: unknown = Counter({ id: "sugar", props, onOpen: (id) => opened.push(id) });
    if (!isValidElement<{ onClick: () => void }>(button)) throw new Error("pas un bouton");
    button.props.onClick();
    expect(opened).toEqual(["sugar"]);
    expect(pendingGestures(shelf)).toEqual({ resourceSheet: 1 });
  });
});
