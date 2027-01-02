import { BALANCE, RESOURCE_IDS, STRONG_AGAINST, TROOP_IDS } from "@o27/data";
import { advance, forceAgainst, partyOf, spyCapacity } from "@o27/core";
import type { HumanIntel, PlayerState, Rival } from "@o27/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { allied, neighbour, withHuman } from "../game/neighbours.fixture";
import { noProbeText, notEnoughText } from "../game/sendText";
import { duel } from "../game/sorties.fixture";
import { rivalFight } from "../game/targetForecast";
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

const intelAt = (level: number, now: number, more: Partial<HumanIntel> = {}): HumanIntel => ({
  at: now,
  level,
  total: 0,
  sugar: 0,
  bricks: 0,
  proteins: 0,
  defense: 40,
  troopsLow: 20,
  troopsHigh: 20,
  troops: partyOf({ hunter: 20 }),
  shieldUntil: 0,
  ...more,
});

const written = (html: string): string => html.replace(/ aria-label="[^"]*"/g, "");
const spoken = (html: string, id: string): string =>
  /aria-label="([^"]*)"/.exec(tag(html, id))?.[1] ?? "";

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
    const trip = translate("fr", "cut.sort.trip");
    expect(sheet({ ...state, sorties: [] }, rival)).toContain(`aria-label="${trip}`);
    expect(html).not.toContain(`aria-label="${trip}`);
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

describe("la phrase qui encourage", () => {
  it("première attaque : les cellules placées à la Paroi ne comptent pas dans la phrase qui encourage", () => {
    const start = ready({ firstRaidDone: false });
    const rival = neighbour(start);
    const likely = translate("fr", "cut.fore.likely");
    const reason = (hunter: number, kept = 0): string => {
      const armed = { troops: partyOf({ hunter }), guards: partyOf({ hunter: kept }) };
      const html = sheet({ ...start, ...armed }, rival);
      return /data-testid="forecast-short"[^>]*>([^<]*)</.exec(html)?.[1] ?? "";
    };
    const { force, guard, wins } = rivalFight(start, rival);
    if (guard.known !== "range") throw new Error("une fourchette attendue");
    const middle = (guard.low + guard.high) / 2;
    let few = 1;
    while (!wins(force(partyOf({ hunter: few })), middle)) few += 1;
    expect(reason(few)).toBe(likely);
    expect(reason(few, few - 1)).not.toBe("");
    expect(reason(few, few - 1)).not.toBe(likely);
  });
});

describe("qui est ce rival", () => {
  it("un robot dit qu'il en est un, allié ou non ; un vrai joueur ne porte rien de plus", () => {
    const state = ready();
    const tags = (from: PlayerState, rival: Rival): boolean[] =>
      ["rival-ally", "rival-robot"].map((id) => tag(sheet(from, rival), id) !== "");
    const friend = neighbour(state, true);
    expect(tags(state, friend)).toEqual([true, true]);
    const both = withHuman(state, friend, { alliance: state.alliance });
    expect(tags(both.state, both.rival)).toEqual([true, false]);
    const stranger = withHuman(state, neighbour(state));
    expect(tags(stranger.state, stranger.rival)).toEqual([false, false]);
    expect(tags(state, neighbour(state))).toEqual([false, true]);
    const armed = ready({ troops: partyOf({ hunter: 60 }) });
    for (const [from, rival] of [
      [state, friend],
      [state, neighbour(state)],
      [armed, neighbour(armed)],
    ] as const) {
      const facts = sheet(from, rival).split('class="send-facts"')[1] ?? "";
      expect(facts).toMatch(/^><span class="send-note" data-testid="rival-robot">/);
      expect(facts).toMatch(/class="[^"]*send-fact/);
    }
    expect(sheet(state, friend)).toContain("Cellule du jeu, pas un joueur");
    expect(sheet(state, friend)).toMatch(/<h2.*Spécimen\u00A0\d+<\/h2>/);
  });
});

describe("choisir son groupe contre un rival", () => {
  const army = partyOf(Object.fromEntries(TROOP_IDS.map((id) => [id, 5])));

  const player = (level: number, more: Partial<HumanIntel>, mine: Partial<PlayerState> = {}) => {
    const state = ready({ troops: army, ...mine }, 11);
    const human = withHuman(state, neighbour(state), { troops: army });
    const intel = { [human.rival.id]: intelAt(level, state.now, more) };
    const seen = { ...seenAt(human.state, human.rival, level), intel };
    return { ...human, seen, html: sheet(seen, human.rival) };
  };
  const reason = (html: string): string =>
    /data-testid="forecast-short"[^>]*>([^<]*)</.exec(html)?.[1] ?? "";
  const receptors = translate("fr", "organelle.receptor.name");

  it("contre un vrai joueur espionné, « Juste assez » s'allume ; jamais « ×2 »", () => {
    const { html } = player(REVEAL.everything, { defense: 40 });
    expect(tag(html, "forecast-just")).not.toBe("");
    expect(tag(html, "forecast-just")).not.toContain("disabled");
    expect(reason(html)).toBe("");
    expect(html).not.toContain('data-testid="party-counter-');
    expect(html).toContain('class="forecast is-maybe"');
  });

  it("contre un vrai joueur jamais espionné, « Juste assez » est éteint et dit d'espionner", () => {
    const { state, rival } = player(REVEAL.power, {});
    const html = sheet(state, rival);
    expect(tag(html, "forecast-just")).toContain("disabled");
    expect(reason(html)).toBe(translate("fr", "cut.fore.unseen"));
  });

  it("la sonde partie, la fiche attend sa réponse", () => {
    const human = player(REVEAL.power, {});
    const waiting = seenAt(human.state, human.rival, REVEAL.power);
    const organelles = { ...waiting.organelles, receptor: REVEAL.power };
    const html = sheet({ ...waiting, organelles }, human.rival);
    expect(tag(html, "forecast-just")).toContain("disabled");
    expect(reason(html)).toBe(translate("fr", "cut.fore.unseenSent"));
    expect(html).not.toContain("spionnez");
  });

  it("sans Récepteurs, la fiche d'un vrai joueur dit de les construire", () => {
    const state = ready({}, 0);
    const human = withHuman(state, neighbour(state));
    const html = sheet(human.state, human.rival);
    const build = translate("fr", "spy.needReceptors");
    expect(reason(html)).toBe(build);
    expect(html.split(build)).toHaveLength(2);
    const stopped = sheet({ ...human.state, energy: 0, firstRaidDone: true }, human.rival);
    expect(tag(stopped, "rival-spy-locked")).not.toBe("");
    expect(tag(sheet(state, neighbour(state)), "rival-spy-locked")).not.toBe("");
  });

  it("sans Récepteurs, contre un rival simulé, la raison ne suppose pas qu'on en a", () => {
    const state = ready({ troops: partyOf({ hunter: 1 }) }, 0);
    const html = sheet(state, neighbour(state));
    expect(reason(html)).not.toContain("plus hauts");
    expect(reason(html)).toContain(receptors);
    expect(reason(html)).toContain(translate("fr", "organelle.nursery.name"));
    expect(tag(html, "rival-spy-locked")).not.toBe("");
  });

  it("le rapport expiré, « Juste assez » s'éteint de nouveau", () => {
    const { seen, rival } = player(REVEAL.power, {});
    const later = advance(seen, seen.now + HOUR + 1000).state;
    const html = sheet({ ...later, troops: army, energy: 100 }, rival);
    expect(tag(html, "forecast-just")).toContain("disabled");
    expect(reason(html)).toBe(translate("fr", "cut.fore.unseen"));
  });

  it("un rapport trop bas pour dire la garde mène aux Récepteurs, ou à espionner de nouveau", () => {
    const low = REVEAL.power - 1;
    const organelles = { ...ready().organelles, receptor: low };
    const weak = player(low, { defense: 0 }, { organelles });
    expect(tag(weak.html, "forecast-just")).toContain("disabled");
    expect(reason(weak.html)).toContain(receptors);
    expect(reason(weak.html)).not.toContain("spionnez");
    const again = player(low, { defense: 0 });
    expect(reason(again.html)).toBe(translate("fr", "cut.fore.unseen"));
  });

  it("toute l'armée sous la garde du rapport : même raison que contre un rival simulé", () => {
    const { html } = player(REVEAL.power, { defense: 9_000_000 });
    expect(tag(html, "forecast-just")).toContain("disabled");
    expect(reason(html)).toBe(notEnoughText({ known: "exact", value: 1 }, "fr"));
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

describe("le rapport d'espionnage de la fiche", () => {
  const state = ready();
  const near = neighbour(state);
  const spied = (level: number, more: Partial<HumanIntel>) => {
    const human = withHuman(state, near);
    const intel = { [near.id]: intelAt(level, state.now, more) };
    return sheet({ ...seenAt(human.state, human.rival, level), intel }, human.rival);
  };

  it("des icônes et des chiffres, la phrase dite à la voix seulement (G-60)", () => {
    const simulated = sheet(seenAt(state, near, REVEAL.everything), near);
    const human = spied(REVEAL.everything, { total: 9_000_000, shieldUntil: state.now + 2 * HOUR });
    for (const html of [simulated, human]) {
      const report = /data-testid="rival-report"[^]*?<\/div>/.exec(html)?.[0] ?? "";
      expect(tag(report, "rival-seen-level")).not.toBe("");
      for (const word of ["Ressources", "ressources", "À prendre", "Rapport", "Cellules", "force"])
        expect(written(report)).not.toContain(word);
      expect(spoken(html, "rival-seen-total")).toContain("ressources");
      for (const id of RESOURCE_IDS)
        expect(spoken(html, "rival-seen-loot")).toContain(translate("fr", `resource.${id}`));
      expect(report).toContain('data-icon="loot"');
    }
    expect(spoken(simulated, "rival-seen-troops")).toContain("force d’attaque");
    expect(spoken(human, "rival-seen-troops")).toContain(translate("fr", "troop.hunter.name"));
    expect(spoken(human, "rival-seen-shield")).toContain("2 h");
  });

  it("le rapport d'un joueur au niveau 9 compte des cellules, pas une force", () => {
    const html = spied(9, { troops: null, troopsLow: 85, troopsHigh: 115 });
    expect(spoken(html, "rival-seen-troops")).toBe("Cellules filles\u00A0: de 85 à 115.");
    expect(html).toContain("85–115");
    expect(html).not.toContain("force d’attaque");
  });

  it("ne montre que ce que le niveau révèle", () => {
    const low = sheet(seenAt(state, near, 1), near);
    expect(tag(low, "rival-seen-level")).not.toBe("");
    expect(tag(low, "rival-seen-loot")).toBe("");
    expect(tag(low, "rival-seen-troops")).toBe("");
    const rough = sheet(seenAt(state, near, REVEAL.troopsRough), near);
    expect(spoken(rough, "rival-seen-troops")).toContain("entre");
    expect(sheet(state, near)).not.toContain('data-testid="rival-report"');
  });
});
