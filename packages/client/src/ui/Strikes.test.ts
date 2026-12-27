import { advance, rivalName, sortieAt } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order } from "@o27/data";
import { createElement, isValidElement } from "react";
import type { ComponentProps, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { humanCard } from "../game/human.fixture";
import { organismName } from "../game/organismName";
import { PREYS, RIVALS, at, hunt, raid, sent, trip, troopPlayer } from "../game/sorties.fixture";
import { translate } from "../game/text";
import { LazyStrikes } from "./LazyStrikes";
import { OnDemand } from "./OnDemand";
import { HuntStrike, RaidStrike, Strikes } from "./Strikes";

type StrikesProps = ComponentProps<typeof Strikes>;

const html = (state: PlayerState): string =>
  renderToStaticMarkup(createElement(Strikes, { state, lang: "fr", onOrder: () => undefined }));

function fighting(...orders: readonly Order[]): PlayerState {
  const state = sent(troopPlayer(), ...orders);
  const first = Math.min(
    ...state.sorties.map((out) => (out.type === "expedition" ? Infinity : out.arrivesAt)),
  );
  return advance(state, first).state;
}

function together(): PlayerState {
  const state = sent(troopPlayer(), hunt(0), raid(0));
  const now = state.now + 60_000;
  return {
    ...state,
    now,
    sorties: state.sorties.map((out) =>
      out.type === "expedition" ? out : { ...out, arrivesAt: now - 1000, resolveAt: now + 7000 },
    ),
  };
}

function struck(state: PlayerState, part: typeof HuntStrike | typeof RaidStrike): Order | null {
  let order: Order | null = null;
  const tree = part({
    state,
    lang: "fr",
    onOrder: (given) => {
      order = given;
    },
  });
  if (!isValidElement<{ children: ReactNode; onClick?: () => void }>(tree)) return null;
  const nodes: ReactNode[] = [tree, tree.props.children].flat();
  for (const node of nodes) {
    if (!isValidElement<{ onClick?: () => void; onCatch?: () => void }>(node)) continue;
    node.props.onClick?.();
    node.props.onCatch?.();
  }
  return order;
}

describe("frapper pendant un combat, à plusieurs sorties", () => {
  it("personne au combat : rien à l'écran", () => {
    expect(html(troopPlayer())).toBe("");
  });

  it("le morceau des frappes se demande dès qu'un groupe part, avant son combat", () => {
    const part = (state: PlayerState): ReactNode =>
      LazyStrikes({ state, lang: "fr", onOrder: () => undefined });
    expect(part(troopPlayer())).toBeNull();
    expect(part(sent(troopPlayer(), trip(0)))).toBeNull();
    expect(isValidElement(part(sent(troopPlayer(), hunt(0))))).toBe(true);
  });

  it("le morceau des frappes ne vient pas : la panne se voit, avec Réessayer", () => {
    const state = sent(troopPlayer(), hunt(0));
    const asked = LazyStrikes({ state, lang: "fr", onOrder: () => undefined });
    if (asked === null) throw new Error("morceau attendu");
    const props = asked.props as ComponentProps<typeof OnDemand<StrikesProps>>;
    const failed: typeof props.part = {
      read: () => ({ status: "failed", tries: 1 }),
      subscribe: () => () => undefined,
      start: () => Promise.resolve(),
    };
    const page = renderToStaticMarkup(
      createElement(OnDemand<StrikesProps>, { ...props, part: failed }),
    );
    expect(page).toContain('data-testid="on-demand-failed"');
    expect(page).toContain('data-testid="on-demand-retry"');
  });

  it("une attaque seule garde son repère", () => {
    const state = together();
    const alone = { ...state, sorties: state.sorties.filter((out) => out.type === "raid") };
    expect(html(alone)).toMatch(/data-testid="strike-raid".*Votre groupe attaque [^{}<]+ · 7 s</);
  });

  it("un invité dont la vitrine a disparu : « un rival », jamais un blanc", () => {
    const state = together();
    const sorties = state.sorties
      .filter((out) => out.type === "raid")
      .map((out) => ({ ...out, rival: "o:503" }));
    const gone = { ...state, sorties };
    expect(html(gone)).toContain(
      `Votre groupe attaque ${translate("fr", "reports.someone")} · 7 s`,
    );
  });

  it("un joueur arrivé pendant le trajet n'est pas nommé, sauf dans un duel", () => {
    const state = together();
    const target = at(RIVALS, 0);
    const slot = Number(target.slice(2));
    const card = { ...humanCard(slot), name: "Nova recens", since: state.now };
    const taken = (versus: object): PlayerState => ({
      ...state,
      crowd: { cards: [card] },
      sorties: state.sorties
        .filter((out) => out.type === "raid")
        .map((out) => ({ ...out, ...versus })),
    });
    expect(html(taken({}))).toContain(
      `Votre groupe attaque ${organismName("fr", rivalName(state, target))} · 7 s`,
    );
    expect(html(taken({ versus: slot }))).toContain("Votre groupe attaque Nova recens · 7 s");
    expect(html({ ...taken({ versus: slot }), crowd: { cards: [] } })).toContain(
      "Votre groupe attaque un rival · 7 s",
    );
  });

  it("une chasse et une attaque en même temps : le bouton de la chasse n'est pas recouvert", () => {
    const both = html(together());
    expect(both).toContain('data-testid="strike"');
    expect(both).not.toContain('data-testid="strike-raid"');
  });

  it("chaque frappe vise la sienne", () => {
    const state = together();
    expect(struck(state, HuntStrike)).toMatchObject({ type: "strikeHunt" });
    expect(struck(state, RaidStrike)).toMatchObject({ type: "strikeRaid" });
    const two = fighting(hunt(0), hunt(1));
    const order = struck(two, HuntStrike);
    expect(order).toMatchObject({ type: "strikeHunt" });
    const target = order !== null && "target" in order ? String(order.target) : "";
    expect([at(PREYS, 0), at(PREYS, 1)]).toContain(target);
    expect(sortieAt(two, "hunt", target)?.arrivesAt).toBeLessThanOrEqual(two.now);
    expect(at(RIVALS, 0)).not.toBe(target);
  });

  it("deux attaques en route : la frappe nomme celle qui se bat", () => {
    const state = sent(troopPlayer(), raid(0), raid(1));
    const now = state.now + 60_000;
    const second = at(RIVALS, 1);
    const sorties = state.sorties.map((out) =>
      out.type === "raid" && out.rival === second
        ? { ...out, arrivesAt: now - 1000, resolveAt: now + 7000 }
        : out,
    );
    expect(struck({ ...state, now, sorties }, RaidStrike)).toEqual({
      type: "strikeRaid",
      target: second,
    });
  });
});
