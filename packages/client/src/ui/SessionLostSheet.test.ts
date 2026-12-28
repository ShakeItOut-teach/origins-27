import type * as React from "react";
import type { ComponentProps, ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import type { Account } from "../game/api";
import type { KeptDesk } from "../game/keptDesk";
import type { KeptGame } from "../game/keptGames";
import { mountLive } from "../game/liveHooks.fixture";
import { Dialog } from "./Dialog";
import { propsOf, walk } from "./heldHooks.fixture";
import { KeptGameBack } from "./OnDemandViews";
import { SessionLostSheet } from "./SessionLostSheet";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const GAME: KeptGame = { session: { access: "a", refresh: "r" }, since: 5, told: true };
const OLDER: KeptGame = { session: { access: "b", refresh: "s" }, since: 1, told: true };

type Props = ComponentProps<typeof SessionLostSheet>;

function lostWith(games: readonly KeptGame[]) {
  const kept = {
    onOpened: () => undefined,
    games: { list: () => games, subscribe: () => () => undefined },
  } as unknown as KeptDesk;
  const live = mountLive(SessionLostSheet, {
    ...{ kept, lang: "fr", account: {} as Account, onStartOver: () => undefined },
    session: { lost: () => true, subscribe: () => () => undefined } as unknown as Props["session"],
  });
  const body = () => {
    const children = propsOf(live.tree(), Dialog)?.children;
    return typeof children === "function" ? children("titre", "texte") : null;
  };
  const offered = () => {
    const other = walk(body()).find((node) => "desk" in (node.props as object));
    if (other === undefined) return null;
    const shown = mountLive(other.type as (props: unknown) => unknown, other.props).tree();
    return propsOf(shown, KeptGameBack)?.game ?? null;
  };
  const press = (id: string): void => {
    const button = walk(body()).find(
      (node) => (node.props as { "data-testid"?: string })["data-testid"] === id,
    ) as ReactElement<{ onClick: () => void }> | undefined;
    button?.props.onClick();
  };
  return { offered, press };
}

describe("la fiche de la session perdue", () => {
  it("session perdue avec une partie gardée : la fiche propose de la rouvrir", () => {
    expect(lostWith([OLDER, GAME]).offered()).toBe(GAME);
  });

  it("sans partie gardée, rien de plus ; et la confirmation reste seule", () => {
    expect(lostWith([]).offered()).toBeNull();
    const one = lostWith([GAME]);
    one.press("session-lost-new");
    expect(one.offered()).toBeNull();
  });
});
