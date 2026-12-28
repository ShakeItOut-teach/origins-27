import { createPlayer, rivalName } from "@o27/core";
import type { Quest } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { organismName } from "../game/organismName";
import type { Lang } from "../game/text";
import { HeroTasks } from "./HeroTasks";

const born = createPlayer(7, 0, 1000, { worldSeed: 27, slot: 4 });
const toward = { slot: 212, x: 10, y: 10, fromX: 0, fromY: 0 };

function shown(lang: Lang, change: Partial<Quest> = {}): string {
  const quest = { target: 6, progress: 2, challenge: false, claimed: false, toward, ...change };
  const state = { ...born, tier: 9, quests: { day: 1, items: [{ id: "nearAlly", ...quest }] } };
  const props = { state, lang, taken: null, takes: 0, onClaim: () => null };
  return renderToStaticMarkup(createElement(HeroTasks, props as never));
}

describe("la quête « avancez vers un allié » (ADR 0244)", () => {
  it("dit le nombre de cases et le nom, et mène à l'allié sur la carte", () => {
    const name = (lang: Lang) => organismName(lang, rivalName(born, "o:212"));
    expect(name("fr")).not.toBe("");
    expect(shown("fr")).toContain(`<strong>Avancez de 6 cases vers ${name("fr")}</strong>`);
    expect(shown("en")).toContain(`<strong>Move 6 cells closer to ${name("en")}</strong>`);
    expect(shown("fr")).toContain('data-testid="quest-ally"');
  });

  it("finie, elle ne montre plus que son coffre", () => {
    expect(shown("fr", { progress: 6 })).not.toContain('data-testid="quest-ally"');
  });
});
