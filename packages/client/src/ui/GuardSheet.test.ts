import { partyOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { bestGuards, marchViews } from "@o27/core/marches-page";
import type { Order } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { marchShort, plannedStatus } from "../game/marchFacts";
import { troopPlayer } from "../game/sorties.fixture";
import { formatCount } from "../game/text";
import type { Lang } from "../game/text";
import { GuardSheet } from "./GuardSheet";
import { MarchSheet } from "./MarchSheet";
import { PartyShortcuts } from "./PartyPicker";
import { SaveDock } from "./SaveDock";
import { SendSheet } from "./SendSheet";
import { propsOf, walk } from "./heldHooks.fixture";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

interface Touched {
  readonly "data-testid"?: string;
  readonly onClick?: () => void;
}

function placing(state: PlayerState, lang: Lang = "fr", isAccepted = true) {
  const orders: Order[] = [];
  const onClose = vi.fn();
  const live = mountLive(GuardSheet, {
    ...{ state, lang, onClose },
    onOrder: (order: Order) => orders.push(order) > 0 && isAccepted,
  });
  const sheet = () => propsOf(live.tree(), SendSheet);
  const quick = () => propsOf(sheet()?.quick, PartyShortcuts);
  const dock = () => propsOf(sheet()?.dock, SaveDock);
  const best = (): void => {
    (walk(quick()?.more) as ReactElement<Touched>[])
      .find(({ props }) => props["data-testid"] === "guard-best")
      ?.props.onClick?.();
  };
  return { orders, onClose, quick, dock, best };
}

function planned(hunters: number, plans: readonly number[], kept = 0): PlayerState {
  return {
    ...troopPlayer(),
    troops: partyOf({ hunter: hunters }),
    guards: partyOf({ hunter: kept }),
    marches: {
      custom: true,
      plans: plans.map((hunter) => ({ hero: null, party: partyOf({ hunter }) })),
    },
  };
}

describe("placer des cellules à la Paroi (ADR 0280)", () => {
  it("« Les meilleures » puis « Enregistrer » : l'ordre part, la fiche se ferme s'il passe", () => {
    const state = troopPlayer();
    for (const isAccepted of [true, false]) {
      const sheet = placing(state, "fr", isAccepted);
      sheet.best();
      sheet.dock()?.onSave();
      expect(sheet.orders).toEqual([{ type: "placeGuards", party: bestGuards(state) }]);
      expect(sheet.onClose).toHaveBeenCalledTimes(isAccepted ? 1 : 0);
    }
  });

  it("le réglage d'une marche et les gardes se posent à droite sur un écran large (G-16)", () => {
    const props = { state: troopPlayer(), lang: "fr", march: 0 } as const;
    const acts = { onClose: () => undefined, onOrder: () => true };
    for (const sheet of [
      createElement(MarchSheet, { ...props, ...acts }),
      createElement(GuardSheet, { ...props, ...acts }),
    ])
      expect(renderToStaticMarkup(sheet)).toContain('class="veil veil-bottom sheet-side"');
  });

  it("les nombres des marches et de la garde s'écrivent avec leur séparateur de milliers", () => {
    for (const lang of ["fr", "en"] as const) {
      const shown = formatCount(2400, lang);
      const short = planned(2400, [4800, 0, 0]);
      const [view] = marchViews(short);
      if (view === undefined) throw new Error("marche attendue");
      const guards = placing(planned(4800, [2400, 0, 0]), lang);
      guards.quick()?.pick.choose("all");
      const page = renderToStaticMarkup(
        createElement(MarchSheet, {
          ...{ state: planned(7200, [2400, 2400, 0], 2400), lang, march: 1 },
          ...{ onClose: () => undefined, onOrder: () => true },
        }),
      );
      const elsewhere = /party-elsewhere-hunter"[^>]*>([^<]*)</.exec(page)?.[1] ?? "";
      expect(elsewhere.split(shown)).toHaveLength(3);
      for (const text of [
        plannedStatus(lang, short, view),
        marchShort(lang, view, view.party),
        guards.dock()?.note,
      ])
        expect(text).toContain(shown);
    }
  });
});
