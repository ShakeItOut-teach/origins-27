import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Detail } from "../game/battleDetail";
import { line } from "../game/facts";
import type { Fact } from "../game/facts";
import { BattleDetail } from "./BattleDetail";

/** Un détail sans camps ni tableau : seul le butin et la réserve pleine comptent ici. */
function detail(loot: Fact | null, overflow: Fact | null): Detail {
  return { share: [], attackShare: 50, sides: [], loot, overflow, simulated: false };
}

const FULL: Fact = {
  label: "4 perdus, réserve pleine",
  parts: [{ icon: line("full"), text: "4" }],
};
const LOOT: Fact = { label: "Butin : 12", parts: [{ icon: line("sugar"), text: "12" }] };

const render = (shown: Detail): string =>
  renderToStaticMarkup(
    createElement(BattleDetail, { lang: "fr", detail: shown, mine: "attacker", foe: "pvp" }),
  );

describe("le détail d'un combat : le butin et la réserve pleine", () => {
  it("toutes les réserves pleines : rien de gagné, mais la réserve pleine se voit (G-60)", () => {
    const html = render(detail(null, FULL));
    expect(html).toContain('data-icon="full"');
    expect(html).toContain(">4<");
    expect(html).not.toContain('data-testid="battle-loot"');
  });

  it("un butin et une réserve pleine : les deux se voient", () => {
    const html = render(detail(LOOT, FULL));
    expect(html).toContain('data-testid="battle-loot"');
    expect(html).toContain('data-icon="full"');
  });

  it("ni butin ni réserve pleine : aucune part du butin", () => {
    const html = render(detail(null, null));
    expect(html).not.toContain("battle-loot");
    expect(html).not.toContain('data-icon="full"');
  });
});
