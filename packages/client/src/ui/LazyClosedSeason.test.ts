import { createPlayer } from "@o27/core";
import type { ComponentProps } from "react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClosedSeason, closedSeason } from "./LazyClosedSeason";

const props = {
  ...{ state: createPlayer(7, 0, 0), lang: "fr", chat: null, scene: null },
  ...{ loadPodium: null, loadTournament: null },
  top: createElement("button", { type: "button", "data-testid": "account-open" }),
} as unknown as ComponentProps<typeof ClosedSeason>;
const shown = (): string => renderToStaticMarkup(createElement(ClosedSeason, props));

describe("l'écran de fermeture, chargé à la demande (F-15)", () => {
  it("le temps qu'il vienne, le compte et le champ de la cellule sont déjà là", () => {
    const html = shown();
    expect(html).toContain("page-closed");
    expect(html).toContain('data-testid="account-open"');
    expect(html).toContain('data-testid="still-plate-waiting"');
  });

  it("venu, il prend toute la place", async () => {
    await closedSeason.start();
    expect(closedSeason.read().status).toBe("ready");
  });
});
