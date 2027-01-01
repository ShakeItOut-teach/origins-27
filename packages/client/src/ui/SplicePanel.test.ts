import { MICRO, advance, maxLevelOf } from "@o27/core";
import { BALANCE, RESOURCE_IDS, UNDO } from "@o27/data";
import type { Order } from "@o27/data";
import { createElement } from "react";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { spliceView } from "../game/splice";
import { LAST_BIRTH_KEY } from "../game/birthMemory";
import { escorting, ordered, splicer, transform } from "../game/splice.fixture";
import { ArmyPicker } from "./ArmyPicker";
import { CentrosomePanel } from "./CentrosomePanel";
import { PartyRows } from "./PartyPicker";
import { SpliceList, SpliceQueue } from "./SpliceQueue";
import { SplicePanel } from "./SplicePanel";
import { heldLegend } from "./legend.fixture";

type State = ComponentProps<typeof SplicePanel>["state"];
const nothing = (): undefined => undefined;

const centrosome = (state: State, help = false): string => {
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => (key === LAST_BIRTH_KEY ? JSON.stringify("hunter") : null),
      setItem: nothing,
    },
  });
  return page(CentrosomePanel, state, help);
};

afterEach(() => {
  vi.unstubAllGlobals();
});

const page = (
  Panel: typeof SplicePanel | typeof CentrosomePanel,
  state: State,
  help = false,
  lang: "fr" | "en" = "fr",
): string =>
  renderToStaticMarkup(
    createElement(Panel, {
      ...{ state, lang, legend: heldLegend(help), notes: null, children: null },
      ...{ onOrder: nothing, onResearch: nothing, onOpen: nothing, onGo: nothing },
    }),
  );
const panel = (state: State, help = false, lang: "fr" | "en" = "fr"): string =>
  page(SplicePanel, state, help, lang);
const button = (html: string, id: string): string =>
  new RegExp(`<button[^>]*data-testid="${id}"[^>]*>.*?</button>`, "s").exec(html)?.[0] ?? "";
const words = (html: string): string => html.replace(/<[^>]*>/g, " ");
const PAIR = { troop: "hunter", into: "toxic" } as const;
const lot = (count: number): Order => transform("hunter", "toxic", count);

describe("la page du Spliceosome (ADR 0197)", () => {
  it("montre d'où l'on part, où l'on va, et ce que cela change", () => {
    const html = panel(splicer({ hunter: 40 }));
    expect(html).toContain('aria-label="Phagocyte devient Dinoflagellé venimeux"');
    expect(html).toMatch(/data-testid="splice-from-hunter"[^]*data-testid="splice-into-toxic"/);
    const { hunter, toxic } = BALANCE.troops;
    expect(html).toContain(
      `aria-label="Attaque\u00A0: ${String(hunter.power)}, puis ${String(toxic.power)}"`,
    );
  });

  it("dit la quantité, le prix, l'entretien et la durée avant de payer (G-20)", () => {
    const html = panel(splicer({ hunter: 40 }));
    expect(html).toContain('value="40"');
    const go = button(html, "splice-hunter");
    expect(go).toContain("Transformer × 40");
    expect(go).toMatch(/aria-label="Durée\u00A0: \d/);
    expect(go).not.toContain("disabled");
    expect(html).toMatch(/data-testid="troop-cost-sugar"/);
    expect(html).toMatch(/data-testid="tray-hunger"[^]*\+\d/);
  });

  it("la voix dit la durée du lot, pas l'échéance", () => {
    const said = (state: State): string =>
      /aria-label="Durée\u00A0: ([^"]+)"/.exec(button(panel(state), "splice-hunter"))?.[1] ?? "?";
    const alone = said(splicer({ hunter: 1 }));
    expect(alone).toMatch(/\d/);
    expect(said(ordered(splicer({ hunter: 41 }), [lot(40)]))).toBe(alone);
  });

  it("un prix à virgule s'affiche et se dit arrondi au-dessus", () => {
    const [cost] = /<[^>]*data-testid="troop-cost-proteins"[^]*?4<\/span>/.exec(
      panel(splicer({ hunter: 1 })),
    ) ?? [""];
    expect(spliceView(splicer({ hunter: 1 }), PAIR, 1, "fr").cost.proteins % MICRO).not.toBe(0);
    expect(words(`<${cost}`).trim()).toBe("4");
    expect(cost).toMatch(/aria-label="[^"]*\b4\b/);
  });

  it("« Lvl max » n'existe qu'avec un deuxième pas, et n'est pas choisi d'avance", () => {
    const top = button(panel(splicer()), "splice-top");
    expect(top).toContain('aria-pressed="false"');
    expect(words(top).trim()).toBe("Lvl max");
    expect(button(panel(splicer({ hunter: 4 }, { troopRank: 2 })), "splice-top")).toBe("");
  });

  it("aucun bouton n'ajoute une cellule à la fois", () => {
    expect(panel(splicer())).not.toMatch(/troop-one-|troop-tray-one/);
  });

  it("un seul niveau à transformer : pas de rangée de niveaux", () => {
    expect(panel(splicer({ hunter: 4 }, { troopRank: 2 }))).not.toContain("army-levels");
    expect(panel(splicer({ hunter: 4 }))).toContain("army-levels");
  });

  it("le même choix de troupes qu'au Centrosome", () => {
    const html = panel(splicer({ hunter: 4, armored: 2 }));
    expect(html).toMatch(/data-testid="troop-role-frappe"[^]*data-testid="troop-role-defend"/);
    expect(ArmyPicker).toBeTypeOf("function");
  });

  it("rien à transformer : la page ne lève pas d'erreur", () => {
    expect(panel(splicer({}, { troopRank: 1 }))).toBe("");
  });
});

describe("chaque refus montre un chemin", () => {
  const broke = { resources: { sugar: 0, bricks: 0, proteins: 0 } };
  const full = Array.from({ length: BALANCE.splicing.queueSize + 1 }, () => lot(1));

  it.each([
    ["le prix", splicer({ hunter: 4 }, broke), "birth-missing", "birth-path-"],
    ["aucune à la maison", splicer({}), "splice-why-none", "splice-way-none"],
    [
      "toutes enfermées",
      ordered(splicer({ hunter: 4 }), [lot(4)]),
      "splice-why-locked",
      "splice-way-locked",
    ],
    [
      "toutes en route ou enfermées",
      { ...ordered(splicer({ hunter: 4 }), [lot(4)]), ...escorting(300) },
      "splice-why-both",
      "splice-way-both",
    ],
    [
      "toutes en route",
      { ...splicer({}), ...escorting(300) },
      "splice-why-away",
      "splice-way-away",
    ],
    ["la file pleine", ordered(splicer(), full), "splice-why-busy", "undo-splicing"],
  ])("%s", (_, state, why, way) => {
    const html = panel(state);
    expect(html).toContain(`data-testid="${why}"`);
    expect(html).toContain(`data-testid="${way}`);
    expect(html).not.toContain("slider-range");
    const go = button(html, "splice-hunter");
    const reason = /aria-describedby="([^"]+)"/.exec(go)?.[1] ?? "?";
    expect(go).toContain("disabled");
    expect(html).toContain(`id="${reason}"`);
    expect(words(html)).not.toMatch(/\{\w+\}/);
  });
});

describe("l'aide dit ce que veut dire chaque signe de la page (G-60)", () => {
  const hungry = splicer({ hunter: 5000 });
  const top = splicer({ hunter: 40 });
  const best = {
    ...top,
    organelles: { ...top.organelles, nucleus: 20, spliceosome: maxLevelOf(top, "spliceosome") },
  };
  const row = (html: string, id: string): string =>
    new RegExp(`<div data-testid="centro-help-${id}">.*?</div>`, "s").exec(html)?.[0] ?? "";

  it("la famine que montre le panneau est nommée dans l'aide", () => {
    expect(panel(hungry)).toMatch(/data-testid="tray-hunger"[^]*data-icon="famine"/);
    expect(row(panel(hungry, true), "short")).toContain('data-icon="famine"');
    const mill = { ...hungry.organelles, mitochondrion: 5 };
    const calm = panel(splicer({ hunter: 1 }, { organelles: mill }), true);
    expect(row(calm, "short")).toBe("");
    expect(row(calm, "upkeep")).toContain('data-icon="upkeep"');
    expect(row(panel(splicer({}), true), "upkeep")).toBe("");
  });

  it("chaque ressource du lot est nommée une fois dans l'aide, même au niveau maximum", () => {
    for (const state of [top, best]) {
      const { cost } = spliceView(state, PAIR, 40, "fr");
      const help = /<dl[^]*<\/dl>/.exec(panel(state, true))?.[0] ?? "";
      for (const id of RESOURCE_IDS.filter((one) => cost[one] > 0))
        expect(help.split(`data-icon="${id}"`), id).toHaveLength(2);
    }
  });

  it("l'aide dit ce que veut dire la flèche de la scène, même au niveau maximum", () => {
    for (const state of [top, best]) {
      const said = row(panel(state, true), "then");
      expect(said).toContain('data-icon="then"');
      expect(said).toContain("après la transformation");
      expect(row(panel(state, true, "en"), "then")).toContain("after the transformation");
    }
  });
});

describe("la file des transformations", () => {
  const state = ordered(splicer({ hunter: 40, armored: 9 }), [
    lot(25),
    transform("armored", "tardigrade", 9),
  ]);
  const queue = (now: State): string =>
    renderToStaticMarkup(
      createElement(SpliceQueue, {
        ...{ state: now, lang: "fr", open: false },
        ...{ onOpen: nothing, onOrder: nothing },
      }),
    );

  it("« Annuler » marque juste son mot, une minute ou une heure après", () => {
    for (const after of [0, UNDO.seconds * 1000 + 1, 3_600_000]) {
      const later = advance(state, state.now + after).state;
      expect(button(queue(later), "undo-splicing"), String(after)).toMatch(/>Annuler<\/button>$/);
    }
  });

  it("ni la page ni son aide ne parlent de la moitié rendue", () => {
    expect(words(panel(state) + panel(state, true))).not.toMatch(/moitié|\brendu/i);
    expect(words(panel(state, true, "en"))).not.toMatch(/half|refund/i);
  });

  it("commence par le lot qu'« Annuler » retire, avec le temps qui reste", () => {
    expect(queue(state)).toMatch(/data-troop-glyph="tardigrade"[^]*data-troop-glyph="toxic"/);
    expect(queue(state)).toContain('data-icon="time"');
    expect(queue(splicer())).toMatch(/^<div[^>]*><\/div>$/);
  });

  it("dépliée, elle dit de quoi en quoi", () => {
    const list = renderToStaticMarkup(createElement(SpliceList, { state, lang: "fr" }));
    expect(list).toMatch(/aria-label="Phagocyte en Dinoflagellé venimeux × 25, /);
    expect(list).toMatch(
      /data-troop-glyph="hunter"[^]*data-icon="then"[^]*data-troop-glyph="toxic"/,
    );
  });
});

describe("les cellules enfermées se voient là où l'on compte ses troupes", () => {
  const state = ordered(splicer({ hunter: 40 }), [lot(25)]);

  it("au Spliceosome, à côté des libres", () => {
    expect(button(panel(state), "troop-pick-hunter")).toMatch(
      /Libres\u00A0: 15"[^]*En transformation\u00A0: 25"/,
    );
  });

  it("le nombre d'enfermées reste écrit, même très grand", () => {
    const { splicing } = state;
    if (splicing === null) throw new Error("rien en transformation");
    const lots = splicing.lots.map((one) => ({ ...one, count: 98_700, remaining: 98_700 }));
    const many = { ...splicer({ hunter: 42 }), splicing: { ...splicing, lots } };
    expect(panel(many)).toMatch(/data-testid="splice-locked"[^]*?98,7k</);
    expect(panel(splicer({ hunter: 42 }))).not.toContain("splice-locked");
  });

  it("au Centrosome : la troupe, son niveau et le total de l'aide", () => {
    const html = centrosome(state);
    expect(html).toMatch(
      /data-testid="stage-owned"[^]*?>15<[^]*?data-testid="stage-locked"[^]*?>25</,
    );
    expect(button(html, "troop-pick-hunter")).toContain("En transformation\u00A0: 25");
    const help = centrosome(state, true);
    expect(help).toMatch(
      /data-testid="troops-count"[^]*?>15<[^]*?data-testid="troops-locked"[^]*?>25</,
    );
    expect(help).toContain('data-testid="centro-help-locked"');
    expect(centrosome(splicer())).not.toContain("En transformation");
  });

  it("au moment d'envoyer des troupes", () => {
    const pick = { party: state.troops, set: nothing } as unknown as ComponentProps<
      typeof PartyRows
    >["pick"];
    const rows = (now: State): string =>
      renderToStaticMarkup(createElement(PartyRows, { state: now, lang: "fr", pick }));
    expect(rows(state)).toMatch(/data-testid="party-locked"[^]*>25</);
    expect(rows(splicer())).not.toContain("party-locked");
  });
});

describe("le chemin depuis le Centrosome", () => {
  it("n'existe que si le Spliceosome est bâti et la troupe transformable", () => {
    const way = button(centrosome(splicer({ hunter: 4 })), "stage-splice");
    expect(way).toMatch(/class="link-button /);
    expect(way).not.toMatch(/button-quiet|button-small/);
    const base = splicer({ hunter: 4 });
    const unbuilt = { ...base, organelles: { ...base.organelles, spliceosome: 0 } };
    expect(centrosome(unbuilt)).not.toContain("stage-splice");
  });
});
