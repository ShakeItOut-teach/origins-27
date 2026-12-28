import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Account } from "../game/api";
import type { KeptDesk } from "../game/keptDesk";
import type { KeptGame } from "../game/keptGames";
import { mountLive } from "../game/liveHooks.fixture";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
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

function openSheet(given: Partial<Props>) {
  const live = mountLive(SessionLostSheet, {
    ...{ kept: null, moving: false, lang: "fr", onStartOver: () => undefined },
    account: {} as Account,
    session: { lost: () => true, subscribe: () => () => undefined } as unknown as Props["session"],
    ...given,
  });
  const body = (): ReactNode => {
    const children = propsOf(live.tree(), Dialog)?.children;
    return typeof children === "function" ? children("titre", "texte") : null;
  };
  const press = (id: string): void => {
    const button = walk(body()).find(
      (node) => (node.props as { "data-testid"?: string })["data-testid"] === id,
    ) as ReactElement<{ onClick: () => void }> | undefined;
    button?.props.onClick();
  };
  return { body, press };
}

function lostWith(games: readonly KeptGame[]) {
  const kept = {
    onOpened: () => undefined,
    games: { list: () => games, subscribe: () => () => undefined },
  } as unknown as KeptDesk;
  const { body, press } = openSheet({ kept });
  const offered = () => {
    const other = walk(body()).find((node) => "desk" in (node.props as object));
    if (other === undefined) return null;
    const shown = mountLive(other.type as (props: unknown) => unknown, other.props).tree();
    return propsOf(shown, KeptGameBack)?.game ?? null;
  };
  return { offered, press };
}

function movingIn(moving: boolean, lang: Lang) {
  const { body, press } = openSheet({ moving, lang });
  return { html: () => renderToStaticMarkup(body()), press };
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

describe("la session perdue, pendant qu'un déménagement attend", () => {
  it.each(["fr", "en"] as const)("la fiche le dit, jusque dans la confirmation (%s)", (lang) => {
    const waits = translate(lang, "session.lost.moving");
    const sheet = movingIn(true, lang);
    expect(sheet.html()).toContain(waits);
    expect(sheet.html()).toContain("session-lost-email");
    sheet.press("session-lost-new");
    expect(sheet.html()).toContain(waits);
    expect(sheet.html()).toContain("session-lost-yes");
  });

  it("la phrase nomme une partie de l'ancienne adresse, dans les deux langues", () => {
    expect(movingIn(true, "fr").html()).toContain("partie de l’ancienne adresse");
    expect(movingIn(true, "en").html()).toContain("game from the old address");
  });

  it("sans déménagement qui attend, rien n'en parle", () => {
    expect(movingIn(false, "fr").html()).not.toContain("session-lost-moving");
  });
});
