import { createPlayer, oceanRivals, playerCell, rivalName } from "@o27/core";
import type { IncomingRaid, PlayerState } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MoveMarks } from "./MoveMarks";

/** Le groupe d'un rival qui vient attaquer, sur la carte de l'océan (ADR 0105). */
const T0 = 1_800_000_000_000;
const DAY = 86_400_000;
const base = createPlayer(7, T0, T0 + 20 * DAY);
const home = playerCell(base);
const [rival] = oceanRivals(base);

function coming(id: string): PlayerState {
  if (rival === undefined) throw new Error("aucun rival");
  const incoming: IncomingRaid = {
    rival: id,
    from: { x: rival.x, y: rival.y },
    departsAt: base.now - 300_000,
    arrivesAt: base.now + 312_000,
  };
  return { ...base, nextRaidAt: incoming.arrivesAt, incoming };
}

const marks = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(MoveMarks, {
      state,
      camera: { x: home.x, y: home.y, span: 60 },
      aspect: 1,
      lang: "fr",
      picked: null,
      waters: [],
      named: false,
    }),
  );

describe("le groupe qui vient attaquer, sur la carte (ADR 0105)", () => {
  it("un cercle couleur de l'ennemi, avec le nom du rival et le temps avant l'arrivée", () => {
    if (rival === undefined) throw new Error("aucun rival");
    const html = marks(coming(rival.id));
    expect(html).toContain('class="move-mark is-foe"');
    expect(html).toContain('data-testid="attack-mark"');
    expect(html).toContain(
      `<span class="move-mark-foe-name">${rivalName(base, rival.id)}</span> 5 min 12`,
    );
  });

  it("rien sans attaque annoncée, ni pour un voisin de la goutte", () => {
    expect(marks(base)).not.toContain("attack-mark");
    expect(marks(coming("r:1:2"))).not.toContain("attack-mark");
  });
});
