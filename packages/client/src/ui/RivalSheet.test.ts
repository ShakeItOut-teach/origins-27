import { STRONG_AGAINST, TROOP_IDS, BALANCE } from "@o27/data";
import { forceAgainst, partyOf, spyCapacity } from "@o27/core";
import type { HumanIntel, PlayerState, Rival } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { allied, neighbour, withHuman } from "../game/neighbours.fixture";
import { noProbeText } from "../game/sendText";
import { duel } from "../game/sorties.fixture";
import { translate } from "../game/text";
import { RivalSheet } from "./RivalSheet";

const REVEAL = BALANCE.rivals.spy.reveal;
const HOUR = 3_600_000;

const sheet = (state: PlayerState, rival: Rival): string =>
  renderToStaticMarkup(
    createElement(RivalSheet, {
      state,
      rival,
      lang: "fr",
      onOrder: () => false,
      onClose: () => undefined,
    }),
  );

const ready = (more: Partial<PlayerState> = {}, receptor = 3): PlayerState => {
  const base = allied();
  return {
    ...base,
    energy: 100,
    troops: partyOf({ hunter: 20 }),
    organelles: { ...base.organelles, receptor },
    spies: 2,
    spiesAt: base.now,
    ...more,
  };
};

const seenAt = (state: PlayerState, rival: Rival, level: number): PlayerState => ({
  ...state,
  spiedUntil: { [rival.id]: state.now + HOUR },
  spyLevels: { [rival.id]: level },
});

const tag = (html: string, id: string): string =>
  new RegExp(`<[a-z]+[^>]*data-testid="${id}"[^>]*>`).exec(html)?.[0] ?? "";

describe("espionner depuis la fiche d'un rival", () => {
  it("les sondes restantes se lisent dans l'en-tête", () => {
    const state = ready();
    const rival = neighbour(state);
    const some = sheet(state, rival);
    expect(some).toMatch(
      new RegExp(`data-testid="rival-probes"[^]*?>2\\s/\\s${String(spyCapacity(state))}<`),
    );
    expect(tag(some, "rival-probes")).not.toContain("is-missing");
    const none = sheet({ ...state, spies: 0 }, rival);
    expect(tag(none, "rival-probes")).toContain("is-missing");
    expect(sheet(seenAt(state, rival, 3), rival)).not.toContain('data-testid="rival-probes"');
  });

  it("plus de sonde : la fiche le dit et « Espionner » est éteint ; une sonde prête, la ligne disparaît", () => {
    const strong = ready({ spies: 0, troops: partyOf({ hunter: 5000 }) });
    const rival = neighbour(strong);
    const none = sheet(strong, rival);
    expect(none).toContain(noProbeText(strong, "fr"));
    expect(tag(none, "rival-spy")).toContain("disabled");
    const one = { ...strong, spies: 1 };
    expect(sheet(one, rival)).not.toContain(noProbeText(strong, "fr"));
    expect(tag(sheet(one, rival), "rival-spy")).not.toBe("");
    expect(tag(sheet(one, rival), "rival-spy")).not.toContain("disabled");
  });

  it("pendant une attaque en route, « Espionner » éteint dit aussi pourquoi", () => {
    const away = duel();
    const [attack] = away.sorties;
    if (attack?.type !== "raid") throw new Error("attaque attendue");
    const state = {
      ...away,
      organelles: { ...away.organelles, receptor: 1 },
      spies: 0,
      spiesAt: away.now,
    };
    const rival = neighbour(state);
    expect(rival.id).toBe(attack.rival);
    const html = sheet(state, rival);
    expect(tag(html, "rival-spy")).toContain("disabled");
    expect(html).toContain(noProbeText(state, "fr"));
  });

  it("rien à espionner de plus : la fiche ne le conseille pas", () => {
    const state = ready({ troops: partyOf({ hunter: 1 }) });
    const rival = neighbour(state);
    expect(sheet(state, rival)).toContain("espionnez");
    const seen = sheet(seenAt(state, rival, 3), rival);
    expect(seen).toContain('data-testid="forecast-short"');
    expect(seen).not.toContain("espionnez");
    expect(seen).not.toContain('data-testid="rival-spy"');
  });

  it("la fiche d'une espèce trop jeune n'offre pas d'espionner", () => {
    const state = ready({}, 5);
    const young = withHuman(state, neighbour(state), { tier: 5 });
    const html = sheet(young.state, young.rival);
    expect(html).not.toContain('data-testid="rival-spy"');
    expect(html).toContain(translate("fr", "versus.newcomer"));
    const grown = withHuman(state, neighbour(state));
    expect(sheet(grown.state, grown.rival)).toContain('data-testid="rival-spy"');
  });
});

describe("choisir son groupe contre un rival", () => {
  const army = partyOf(Object.fromEntries(TROOP_IDS.map((id) => [id, 5])));

  it("contre un vrai joueur, espionné ou non, la fiche n'a ni « Juste assez » ni « ×2 »", () => {
    const state = ready({ troops: army });
    const near = neighbour(state);
    expect(sheet(state, near)).toContain('data-testid="forecast-just"');
    const human = withHuman(state, near, { troops: army });
    const intel: HumanIntel = {
      at: state.now,
      level: REVEAL.everything,
      total: 0,
      sugar: 0,
      bricks: 0,
      proteins: 0,
      defense: 40,
      troopsLow: 20,
      troopsHigh: 20,
      troops: partyOf({ hunter: 20 }),
      shieldUntil: 0,
    };
    const seen = {
      ...seenAt(human.state, human.rival, REVEAL.everything),
      intel: { [near.id]: intel },
    };
    for (const one of [human.state, seen]) {
      const html = sheet(one, human.rival);
      expect(html).toContain('data-testid="party-all"');
      expect(html).toContain('data-testid="party-third"');
      expect(html).not.toContain('data-testid="forecast-just"');
      expect(html).not.toContain('data-testid="party-counter-');
    }
  });

  it("le « ×2 » n'apparaît contre un rival simulé qu'avec un rapport qui dit ses troupes", () => {
    const state = ready({ troops: army });
    const rival = neighbour(state);
    const strong = TROOP_IDS.find((id) => STRONG_AGAINST[id] === rival.kind);
    if (strong === undefined) throw new Error("une cellule forte attendue");
    expect(forceAgainst(state, rival, partyOf({ [strong]: 1 }), false)).toBeGreaterThan(0);
    const counter = 'data-testid="party-counter-';
    expect(sheet(state, rival)).not.toContain(counter);
    expect(sheet(seenAt(state, rival, REVEAL.troopsRough - 1), rival)).not.toContain(counter);
    const known = sheet(seenAt(state, rival, REVEAL.troopsRough), rival);
    expect(known).toContain(`${counter}${strong}"`);
  });
});
