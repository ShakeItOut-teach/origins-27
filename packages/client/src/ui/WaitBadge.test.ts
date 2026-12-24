import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { Waiting } from "../game/tabs";
import { WaitBadge } from "./WaitBadge";

it.each(["tab", "page", "slot", "help", "button", "line"] as const)(
  "une récompense est un point sans nombre, une tâche une pilule avec son nombre (%s, G-57)",
  (on) => {
    const draw = (tone: Waiting["tone"]): string =>
      renderToStaticMarkup(createElement(WaitBadge, { waiting: { count: 2, tone }, on }));
    expect(draw("reward")).toBe(`<span class="wait-dot on-${on}" aria-hidden="true"></span>`);
    expect(draw("alert")).toBe(
      `<span class="wait-badge is-alert on-${on}" aria-hidden="true">2</span>`,
    );
  },
);
