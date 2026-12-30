import type * as React from "react";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Account } from "../game/api";
import { startBackKey } from "../game/backKey";
import { phone } from "../game/backKey.fixture";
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
  return { body, press, tree: live.tree };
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

  it("elle est devant tout : la question aussi passe avant ce qui s'ouvre dessous (ADR 0269)", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const sheet = openSheet({});
    expect(propsOf(sheet.tree(), Dialog)?.isFront).toBe(true);
    sheet.press("session-lost-new");
    expect(renderToStaticMarkup(sheet.body())).toContain("session-lost-yes");
    const under = vi.fn();
    device.key.hold({ leave: () => under, steps: () => 1, isPage: false });
    device.back();
    expect(under).not.toHaveBeenCalled();
    expect(renderToStaticMarkup(sheet.body())).not.toContain("session-lost-yes");
  });

  it("devant « nouvelle partie ? », le retour vaut « Non, revenir » (ADR 0269)", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    const onStartOver = vi.fn();
    const sheet = openSheet({ onStartOver });
    const html = (): string => renderToStaticMarkup(sheet.body());
    sheet.press("session-lost-new");
    expect(html()).toContain("session-lost-yes");
    device.back();
    expect(html()).not.toContain("session-lost-yes");
    expect(html()).toContain("session-lost-new");
    expect(onStartOver).not.toHaveBeenCalled();
  });

  it("la session retrouvée oublie la question posée", () => {
    const device = phone([], true, startBackKey);
    device.touch();
    let isLost = true;
    let tell = (): void => undefined;
    const session = {
      lost: () => isLost,
      subscribe: (listener: () => void) => {
        tell = listener;
        return () => undefined;
      },
    } as unknown as Props["session"];
    const sheet = openSheet({ session });
    sheet.press("session-lost-new");
    expect(renderToStaticMarkup(sheet.body())).toContain("session-lost-yes");
    isLost = false;
    tell();
    expect(sheet.tree()).toBeNull();
    device.back();
    expect(device.key.isLast()).toBe(true);
    isLost = true;
    tell();
    expect(renderToStaticMarkup(sheet.body())).toContain("session-lost-email");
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
