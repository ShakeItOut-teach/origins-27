import type * as React from "react";
import type { ComponentProps, MouseEvent, ReactElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { LinkArrival } from "../game/api";
import { answersIn, mountLive } from "../game/liveHooks.fixture";
import { Dialog } from "./Dialog";
import { walk } from "./heldHooks.fixture";
import { LinkArrivalSheet } from "./LinkArrivalSheet";
import type { OnDemand } from "./OnDemand";
import { LinkArrivalSheet as LinkArrivalOnDemand } from "./OnDemandViews";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

type Sheet = ReactElement<ComponentProps<typeof Dialog>>;

async function openSheet(arrival: LinkArrival) {
  const onDone = vi.fn<() => void>();
  const sheet = mountLive(LinkArrivalSheet, {
    ...({ lang: "fr", onDone, onRetry: () => undefined } as const),
    link: Promise.resolve(arrival),
  });
  await answersIn();
  return { onDone, tree: () => sheet.tree() as Sheet | null };
}

describe("la fiche du lien laisse la place à la suivante", () => {
  it.each(["none", "opened"] as const)("rien à dire (%s) : tout de suite", async (arrival) => {
    const { onDone, tree } = await openSheet(arrival);
    expect(tree()?.type).not.toBe(Dialog);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it.each(["linked", "notHere", "expired", "failed"] as const)(
    "quelque chose à dire (%s) : quand le joueur la ferme, et pas avant",
    async (arrival) => {
      const { onDone, tree } = await openSheet(arrival);
      expect(tree()?.props.isFront).toBe(true);
      expect(onDone).not.toHaveBeenCalled();
      tree()?.props.close?.onClose();
      expect(onDone).toHaveBeenCalledTimes(1);
      const inside = tree()?.props.children as (titleId: string) => ReactNode;
      const buttons = walk(inside("titre")) as ReactElement<ComponentProps<"button">>[];
      const last = buttons.filter(({ type }) => type === "button").at(-1);
      last?.props.onClick?.({} as MouseEvent<HTMLButtonElement>);
      expect(onDone).toHaveBeenCalledTimes(2);
    },
  );

  it("tant que le lien n'a pas répondu, l'écran la sait en route : rien ne passe devant (G-18)", async () => {
    let answer: (arrival: LinkArrival) => void = () => undefined;
    const link = new Promise<LinkArrival>((resolve) => {
      answer = resolve;
    });
    const props = { lang: "fr", onDone: vi.fn<() => void>(), onRetry: () => undefined } as const;
    const sheet = mountLive(LinkArrivalSheet, { ...props, link });
    await answersIn();
    expect(sheet.tree()).toHaveProperty(["props", "data-sheet-wait"]);
    answer("expired");
    await answersIn();
    expect(sheet.tree()).toHaveProperty("type", Dialog);
  });

  it("son morceau ne vient pas : fermer la panne laisse aussi la place", () => {
    const onDone = vi.fn<() => void>();
    const props = { lang: "fr", onDone, onRetry: () => undefined } as const;
    const element = LinkArrivalOnDemand({ ...props, link: Promise.resolve("expired") });
    const { onDismiss } = (element as ReactElement<ComponentProps<typeof OnDemand>>).props;
    onDismiss?.();
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
