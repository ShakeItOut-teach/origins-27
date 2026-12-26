import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { isValidElement } from "react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { cutTargets } from "../game/cutTargets";
import type { CutTarget } from "../game/cutTargets";
import { LEADER, PARTY, PREYS, at, troopPlayer } from "../game/sorties.fixture";
import { CutTargetSheet } from "./CutTargetSheet";

const PREY = at(PREYS, 0);
const CHOSEN: Order = { type: "assignHero", slot: "offense", hero: LEADER };
const SENT: Order = { type: "sendHunt", prey: PREY, party: PARTY };

function prey(state: PlayerState): CutTarget {
  const found = cutTargets(state, { prey: true, world: false, predators: false }).find(
    ({ kind }) => kind === "prey",
  );
  if (found === undefined) throw new Error("aucune proie");
  return found;
}

function closes(order: Order, accepted: boolean): number {
  const onClose = vi.fn();
  const state = troopPlayer();
  const sheet: unknown = CutTargetSheet({
    ...{ state, lang: "fr", target: prey(state), onClose },
    onOrder: () => accepted,
  });
  if (!isValidElement(sheet)) throw new Error("aucune fiche");
  const { onOrder } = (sheet as ReactElement<{ onOrder: (order: Order) => boolean }>).props;
  expect(onOrder(order)).toBe(accepted);
  return onClose.mock.calls.length;
}

describe("la fiche d'une cible de la carte", () => {
  it("choisir le héros la laisse ouverte ; le départ la ferme (ADR 0208)", () => {
    expect(closes(CHOSEN, true)).toBe(0);
    expect(closes(SENT, true)).toBe(1);
    expect(closes(SENT, false)).toBe(0);
  });
});
