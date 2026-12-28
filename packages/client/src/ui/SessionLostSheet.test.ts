import type * as React from "react";
import type { ComponentProps, MouseEvent, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mountLive } from "../game/liveHooks.fixture";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { walk } from "./heldHooks.fixture";
import { SessionLostSheet } from "./SessionLostSheet";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

type Sheet = ReactElement<{ readonly children: (titleId: string) => ReactNode }>;

function openSheet(moving: boolean, lang: Lang) {
  const sheet = mountLive(SessionLostSheet, {
    ...{ lang, moving, onStartOver: () => undefined },
    session: { lost: () => true, subscribe: () => () => undefined },
    account: {},
  } as unknown as ComponentProps<typeof SessionLostSheet>);
  const inside = (): ReactNode => (sheet.tree() as Sheet).props.children("titre");
  return {
    html: () => renderToStaticMarkup(inside()),
    startOver: () => {
      const buttons = walk(inside()) as ReactElement<ComponentProps<"button">>[];
      const last = buttons.filter(({ type }) => type === "button").at(-1);
      last?.props.onClick?.({} as MouseEvent<HTMLButtonElement>);
    },
  };
}

describe("la session perdue, pendant qu'un déménagement attend", () => {
  it.each(["fr", "en"] as const)("la fiche le dit, jusque dans la confirmation (%s)", (lang) => {
    const waits = translate(lang, "session.lost.moving");
    const sheet = openSheet(true, lang);
    expect(sheet.html()).toContain(waits);
    expect(sheet.html()).toContain("session-lost-email");
    sheet.startOver();
    expect(sheet.html()).toContain(waits);
    expect(sheet.html()).toContain("session-lost-yes");
  });

  it("la phrase nomme une partie de l'ancienne adresse, dans les deux langues", () => {
    expect(openSheet(true, "fr").html()).toContain("partie de l’ancienne adresse");
    expect(openSheet(true, "en").html()).toContain("game from the old address");
  });

  it("sans déménagement qui attend, rien n'en parle", () => {
    expect(openSheet(false, "fr").html()).not.toContain("session-lost-moving");
  });
});
