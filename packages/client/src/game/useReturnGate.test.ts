import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountLive } from "./liveHooks.fixture";
import { useReturnGate } from "./useReturnNews";
import type { ReturnNews } from "./useReturnNews";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("./liveHooks.fixture")).liveHooks({ ...real }) };
});

const nothing = (): void => undefined;

describe("la carte d'un combat et le bilan attendent un écran libre (G-18)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  for (const [what, selector] of [
    ["un petit menu ouvert", '[role="menu"]'],
    ["une fenêtre ouverte", '[role="dialog"]'],
    ["une question posée", '[role="alertdialog"]'],
    ["une fiche demandée, pas encore arrivée,", "[data-sheet-wait]"],
  ] as const) {
    it(`${what} les retient ; ensuite, ils s'ouvrent au pas de jeu suivant`, () => {
      let present = true;
      vi.stubGlobal("document", {
        querySelector: (asked: string) => (present && asked.includes(selector) ? {} : null),
      });
      const open = vi.fn();
      const news: ReturnNews = {
        pending: true,
        shown: false,
        settled: true,
        card: null,
        boosts: 0,
        more: false,
        summary: null,
        raider: null,
        cardShown: () => false,
        next: nothing,
        detail: nothing,
        done: nothing,
        raiderDone: nothing,
        open,
      };
      const gate = mountLive<number>((now) => {
        useReturnGate(news, false, now);
      }, 0);
      gate.set(1);
      expect(open).not.toHaveBeenCalled();
      present = false;
      gate.set(2);
      expect(open).toHaveBeenCalledTimes(1);
    });
  }
});
