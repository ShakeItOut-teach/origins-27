import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { isValidElement } from "react";
import type * as React from "react";
import type { ComponentProps, ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { cutTargets } from "../game/cutTargets";
import type { CutTarget } from "../game/cutTargets";
import { mountLive } from "../game/liveHooks.fixture";
import { PREYS, at, hunt, sent, troopPlayer } from "../game/sorties.fixture";
import { CutTargetSheet } from "./CutTargetSheet";
import { MarchNow } from "./MarchNow";
import { PartyLeader } from "./PartyPicker";
import { SendDock } from "./SendDock";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

type Kind = CutTarget["kind"];
type Sheet = ReactElement<ComponentProps<typeof CutTargetSheet>>;
type Button = ReactElement<{ readonly "data-testid"?: string; readonly onClick: () => void }>;

function target(state: PlayerState, kind: Kind): CutTarget {
  const seen = cutTargets(state, { prey: true, world: true, predators: true });
  const found = seen.find(
    (one) => one.kind === kind && (one.kind !== "prey" || one.prey.id === at(PREYS, 0)),
  );
  if (found === undefined) throw new Error(`aucune cible : ${kind}`);
  return found;
}

function opened(state: PlayerState, kind: Kind, accepted: boolean) {
  const onClose = vi.fn();
  const orders: Order[] = [];
  const onOrder = (order: Order): boolean => {
    orders.push(order);
    return accepted;
  };
  let part = CutTargetSheet({ state, lang: "fr", target: target(state, kind), onClose, onOrder });
  while (isValidElement(part)) {
    const { type, props } = part as Sheet;
    const shown = mountLive(type as (props: unknown) => unknown, props).tree();
    const { dock, children } = (shown as ReactElement<{ dock?: unknown; children?: unknown }>)
      .props;
    if (children !== undefined) return { onClose, orders, page: [dock, children] };
    part = shown as Sheet;
  }
  throw new Error("aucune fiche");
}

function press(page: unknown, testId: string): void {
  const march = propsOf(page, MarchNow);
  const buttons = walk(march === null ? page : MarchNow(march)) as Button[];
  const button = buttons.find((one) => one.props["data-testid"] === testId);
  if (button === undefined) throw new Error(`bouton absent : ${testId}`);
  button.props.onClick();
}

const depart: Readonly<Record<string, (page: unknown) => void>> = {
  prey: (page) => propsOf(page, SendDock)?.onSend(),
  predator: (page) => propsOf(page, SendDock)?.onSend(),
  place: (page) => {
    press(page, "place-send");
  },
  deposit: (page) => {
    press(page, "deposit-send");
  },
};

describe("la fiche d'une cible de la carte", () => {
  it.each(["prey", "predator", "place", "deposit"] as const)(
    "%s : un départ accepté la ferme, un départ refusé la laisse ouverte",
    (kind) => {
      for (const accepted of [true, false]) {
        const { onClose, orders, page } = opened(troopPlayer(), kind, accepted);
        depart[kind]?.(page);
        expect(orders).toHaveLength(1);
        expect(onClose).toHaveBeenCalledTimes(accepted ? 1 : 0);
      }
    },
  );

  it("rappeler un groupe laisse la fiche de la proie ouverte ; seul le départ la ferme", () => {
    const out = sent(troopPlayer(), hunt(0));
    const { onClose, orders, page } = opened(out, "prey", true);
    press(page, "prey-cancel");
    expect(orders.map(({ type }) => type)).toEqual(["cancelHunt"]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("choisir le héros la laisse ouverte (ADR 0208)", () => {
    const { onClose, orders, page } = opened(troopPlayer(), "prey", true);
    propsOf(page, PartyLeader)?.onOrder({ type: "assignHero", slot: "offense", hero: null });
    expect(orders).toHaveLength(1);
    expect(onClose).not.toHaveBeenCalled();
  });
});
