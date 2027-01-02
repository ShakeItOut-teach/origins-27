import { MICRO, createPlayer, geneRowOffer, modifierPercent } from "@o27/core";
import type { GeneRowOffer, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { GeneFamily, MutationId } from "@o27/data";
import type * as React from "react";
import { createElement } from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApexAnnounce } from "./ApexAnnounce";
import { ApexAnnounceSheet } from "./ApexAnnounceSheet";
import { GeneRowTake } from "./GeneRowTake";
import { GenesPanel } from "./GenesPanel";
import { GeneDetail } from "./GeneDetail";
import { walk } from "./heldHooks.fixture";
import { geneGrid, livePicks } from "../game/geneGrid";
import { mountLive } from "../game/liveHooks.fixture";
import type { MutationShares } from "../game/mutationShares";
import type { GameStore } from "../game/store";
import { formatCount, setScience } from "../game/text";
import type { Lang } from "../game/text";
import { choose, forget } from "../game/treeChoice";

vi.mock("react", async (original) => {
  const real = await original<typeof React>();
  return { ...real, ...(await import("../game/liveHooks.fixture")).liveHooks({ ...real }) };
});

const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

function player(change: Partial<PlayerState> = {}): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  return {
    ...base,
    tier: 4,
    resources: { sugar: 1_000_000 * MICRO, bricks: 0, proteins: 0 },
    ...change,
  };
}

const secondRow = (): PlayerState => player({ tier: 8, mutations: ["swiftCilia", "thickWall"] });
const thirdRow = (): PlayerState =>
  player({ tier: 11, mutations: ["swiftCilia", "thickWall", "thrift", "harpoon"] });

const SURVIVING = { fury: 0, guard: 0, survival: 8, haste: 0 };
const MOBILITY: readonly MutationId[] = ["swiftCilia", "quickDivision", "flagellum"];

function led(base: PlayerState): PlayerState {
  const hero = { level: 1, stars: 0, experience: 0 };
  const owned = { "heros-mosasaure": { ...hero, stars: 4 }, "heros-coelacanthe": hero };
  const slots = { offense: "heros-mosasaure", defense: "heros-coelacanthe" } as const;
  return { ...base, heroes: { ...base.heroes, owned, ...slots } };
}

interface Marked {
  readonly "data-testid"?: string;
  readonly onClick?: () => void;
}

const panel = (state: PlayerState, families = false, lang: Lang = "fr"): string =>
  renderToStaticMarkup(
    createElement(GenesPanel, {
      state,
      lang,
      families,
      community: null,
      title: "Gènes",
      help: { text: "La règle.", gesture: "foldHelpGenes" },
      onOrder: nothing,
      onOpenStore: nothing,
    }),
  );

const detail = (
  id: MutationId,
  over: {
    readonly state?: PlayerState;
    readonly picks?: readonly MutationId[];
    readonly shares?: MutationShares;
    readonly lang?: Lang;
    readonly families?: boolean;
  } = {},
): string => {
  const state = over.state ?? player();
  const picks = livePicks(geneRowOffer(state), over.picks ?? []);
  const cell = geneGrid(state, picks)
    .flatMap((row) => row.cells)
    .find((one) => one.id === id);
  if (cell === undefined) throw new Error(id);
  return renderToStaticMarkup(
    createElement(GeneDetail, {
      state,
      lang: over.lang ?? "fr",
      cell,
      families: over.families ?? false,
      opens: null,
      share: over.shares?.[id],
    }),
  );
};

afterEach(() => {
  forget("genes");
});

function offerOf(state: PlayerState): GeneRowOffer {
  const offer = geneRowOffer(state);
  if (offer === null) throw new Error("aucune ligne");
  return offer;
}

const take = (state: PlayerState, picks: readonly MutationId[]): string =>
  renderToStaticMarkup(
    createElement(GeneRowTake, {
      state,
      lang: "fr",
      offer: offerOf(state),
      picks,
      onPicks: nothing,
      onTake: nothing,
      onOpenStore: nothing,
    }),
  );

describe("la rubrique Gènes : la grille", () => {
  it("trois lignes de quatre médaillons ; la ligne ouverte en haut, les autres au cadenas", () => {
    const html = panel(player());
    expect(html.match(/data-testid="gene-row-\d"/g)).toHaveLength(3);
    expect(html.match(/data-look="/g)).toHaveLength(12);
    // Chaque gène a son icône gravée ; un gène fermé porte le cadenas gravé (G-01, G-07).
    expect(html.match(/data-glyph="gene-[a-zA-Z]+"/g)).toHaveLength(12);
    expect(html.match(/data-glyph="screen-lock"/g)).toHaveLength(8);
    expect(html.match(/data-look="open"/g)).toHaveLength(4);
    expect(html.match(/data-look="locked"/g)).toHaveLength(8);
    expect(html).toContain('data-testid="gene-row-opens-2"');
    expect(html).toContain("S’ouvre au jour");
    expect(html).toContain('data-testid="mutation-take"');
    expect(html).not.toContain("palier");
  });

  it("une ligne prise : deux gènes pris et leur trait, deux écartés, la légende des traits", () => {
    const html = panel(player({ mutations: ["swiftCilia", "thickWall"] }));
    expect(html.match(/data-look="owned"/g)).toHaveLength(2);
    expect(html.match(/data-look="discarded"/g)).toHaveLength(2);
    expect(html.match(/>Écarté</g)).toHaveLength(2);
    expect(html).toContain(">1er trait<");
    expect(html).toContain(">2e trait<");
    expect(html).toContain('data-trait="first"');
    expect(html).toContain('data-trait="second"');
    expect(html).toContain('data-testid="gene-grid-legend"');
    // Rien à prendre avant la ligne suivante.
    expect(html).not.toContain('data-testid="mutation-take"');
  });

  it("les familles en tête de colonne, et la lignée dans le détail, à leur palier seulement", () => {
    const before = panel(player());
    expect(before).not.toContain("gene-family-");
    choose("genes", "swiftCilia");
    const after = panel(player({ tier: 8 }), true);
    expect(after.match(/data-testid="gene-family-/g)).toHaveLength(4);
    expect(after).toContain('data-testid="family-detail-');
    expect(after).toContain("ouvrent sa lignée");
  });

  it("la ligne suivante sans Plasmide : le refus nomme l'organite à bâtir", () => {
    const html = panel(player({ tier: 8, mutations: ["swiftCilia", "thickWall"] }));
    expect(html).toContain('data-testid="need-');
    expect(html).toMatch(/disabled=""[^>]*data-testid="mutation-take"/);
  });
});

describe("prendre une ligne", () => {
  it("un gène retouché ferme la confirmation : elle ne revient que par le bouton (F-13)", () => {
    vi.stubGlobal("document", { activeElement: {}, body: {} });
    const state = player();
    const props = (picks: readonly MutationId[]) => ({
      state,
      lang: "fr" as const,
      offer: offerOf(state),
      picks,
      onPicks: nothing,
      onTake: nothing,
      onOpenStore: nothing,
    });
    const view = mountLive(GeneRowTake, props(["swiftCilia", "thickWall"]));
    const find = (id: string): Marked | undefined =>
      (walk(view.tree()) as ReactElement<Marked>[]).find((one) => one.props["data-testid"] === id)
        ?.props;
    const ask = (): void => find("mutation-take")?.onClick?.();
    ask();
    expect(find("genes-sure")).toBeDefined();
    view.set(props(["swiftCilia"]));
    expect(find("genes-take")).toBeDefined();
    view.set(props(["swiftCilia", "digestivePouch"]));
    expect(find("genes-sure")).toBeUndefined();
    view.set(props(["swiftCilia", "thickWall"]));
    expect(find("genes-sure")).toBeUndefined();
    ask();
    expect(find("genes-sure")).toBeDefined();
    view.set(props(["swiftCilia", "fastMetabolism"]));
    expect(find("genes-sure")).toBeUndefined();
    vi.unstubAllGlobals();
  });

  it("rien de touché : le bouton éteint dit combien de gènes toucher", () => {
    const html = take(player(), []);
    expect(html).toContain("Touchez un gène, ou jusqu’à 2.");
    expect(html).toMatch(/disabled=""[^>]*data-testid="mutation-take"/);
    expect(html).not.toContain('data-testid="genes-swap"');
    expect(html).toContain("Prendre ce gène");
  });

  it("un seul gène touché : le bouton s'allume, l'autre se prendra plus tard (ADR 0279)", () => {
    const html = take(player(), ["swiftCilia"]);
    expect(html).not.toMatch(/disabled=""[^>]*data-testid="mutation-take"/);
    expect(html).toContain("Prendre ce gène");
  });

  it("deux gènes touchés : croiser les traits, le prix, et le bouton allumé", () => {
    const html = take(player(), ["swiftCilia", "thickWall"]);
    expect(html).toContain('data-testid="genes-swap"');
    expect(html).toContain('data-testid="genes-price-sugar"');
    expect(html).not.toMatch(/disabled=""[^>]*data-testid="mutation-take"/);
    expect(html).not.toContain("Touchez encore");
  });

  it("trop pauvre : le prix en garance et ce qui manque, le bouton éteint", () => {
    const poor = player({ resources: { sugar: 0, bricks: 0, proteins: 0 } });
    const html = take(poor, ["swiftCilia", "thickWall"]);
    expect(html).toMatch(/data-testid="genes-price-sugar" data-missing=""/);
    expect(html).toContain('data-testid="missing-hint"');
    expect(html).toMatch(/disabled=""[^>]*data-testid="mutation-take"/);
  });
});

describe("choisir dans la rubrique (ADR 0162)", () => {
  it("avant tout toucher : un ou deux gènes à choisir, la mutation future, et c'est définitif", () => {
    const html = panel(player());
    const intro = html.indexOf('data-testid="genes-intro"');
    expect(intro).toBeGreaterThan(-1);
    expect(intro).toBeLessThan(html.indexOf('data-testid="gene-grid"'));
    expect(html).toContain(`Choisissez un gène, ou jusqu’à ${String(BALANCE.geneGrid.perRow)}.`);
    expect(html).toMatch(/<p[^>]*data-rail-clear=""[^>]*data-testid="genes-intro"/);
    expect(html).toContain("mutation future, votre APEX");
    expect(html).toContain("définitif");
    expect(html).not.toContain('data-testid="gene-detail"');
  });

  it("l'APEX reste une surprise : aucune lignée nommée, aucune famille avant son palier", () => {
    choose("genes", "fastMetabolism");
    const html = panel(player());
    expect(html).not.toMatch(/lineage|family/);
    for (const name of ["Ptérosaure", "Mégalodon", "Métabolisme</", "Prédation"]) {
      expect(html).not.toContain(name);
    }
  });

  it("un seul gène à prendre (une ancienne partie) : la consigne est au singulier", () => {
    const html = panel(player({ mutations: ["thickWall"] }));
    expect(html).toContain("Choisissez un gène.");
  });

  it("aucune ligne à prendre : plus de consigne", () => {
    const html = panel(player({ mutations: ["swiftCilia", "thickWall"] }));
    expect(html).not.toContain('data-testid="genes-intro"');
  });

  it("l'effet de chaque gène à prendre se lit sous lui, en icône et en chiffre du jeu", () => {
    const html = panel(player());
    for (const id of ["fastMetabolism", "digestivePouch", "swiftCilia", "thickWall"] as const) {
      const at = html.indexOf(`data-testid="gene-effect-${id}"`);
      expect(at, id).toBeGreaterThan(-1);
      const fact = html.slice(at, html.indexOf("</button>", at));
      expect(fact).toContain(`+${String(BALANCE.mutations[id].percent)} %`);
      expect(fact).toContain("data-icon=");
    }
    expect(html).toMatch(
      /aria-label="Métabolisme rapide, à prendre\. Production d’ATP \+20\u00A0%"/,
    );
  });

  it("rien en avance : un gène d'une ligne fermée ne montre pas de chiffre dans la grille", () => {
    const html = panel(player());
    expect(html.match(/data-testid="gene-effect-/g)).toHaveLength(4);
  });

  it("le « ? » ouvre la légende des icônes et la règle, sur un seul bouton", () => {
    const html = panel(player());
    expect(html.match(/data-testid="legend-open"/g)).toHaveLength(1);
    expect(html).not.toContain('data-testid="legend"');
  });

  it("le gène touché dit son effet sous sa ligne, avant les lignes fermées", () => {
    choose("genes", "swiftCilia");
    const html = panel(player());
    const at = html.indexOf('data-testid="gene-detail"');
    expect(at).toBeGreaterThan(html.indexOf('data-testid="gene-thickWall"'));
    expect(at).toBeLessThan(html.indexOf('data-testid="gene-row-2"'));
  });

  it("une ligne déjà prise garde ses traits d'un seul tenant : le détail suit la grille", () => {
    const state = player({ mutations: ["swiftCilia", "thickWall"] });
    choose("genes", "swiftCilia");
    const html = panel(state);
    expect(html.indexOf('data-testid="gene-detail"')).toBeGreaterThan(
      html.indexOf('data-testid="gene-row-3"'),
    );
  });
});

describe("le détail d'un gène", () => {
  it("l'effet en chiffre, puis en mots", () => {
    const html = detail("thickWall");
    expect(html).toContain(`+${String(BALANCE.mutations.thickWall.percent)} %`);
    expect(html).toContain(
      "Plus de place dans la réserve, sans compter les heures de production gardées au début de la saison.",
    );
    expect(detail("thickWall", { lang: "en" })).toContain(
      "More room in the store, not counting the hours of production kept at the start of the season.",
    );
  });

  it("le Flagelle dit qu'il épargne des cellules filles au combat, plus rien des trajets", () => {
    const fr = detail("flagellum", { state: thirdRow() });
    expect(fr).toContain('aria-label="Pertes au combat −15\u00A0%"');
    expect(fr).toContain(
      "Vous perdez moins de cellules filles au combat, à la chasse comme en attaque et en défense.",
    );
    expect(fr).not.toMatch(/trajet/i);
    const en = detail("flagellum", { state: thirdRow(), lang: "en" });
    expect(en).toContain(
      "You lose fewer daughter cells in combat, whether hunting, attacking or defending.",
    );
    expect(en).not.toMatch(/trip|travel/i);
  });

  it("une baisse garde son signe", () => {
    expect(detail("thrift", { state: secondRow() })).toContain("−10 %");
  });

  it("rien en avance : le détail d'un gène d'une ligne fermée ne montre ni chiffre ni icône", () => {
    choose("genes", "harpoon");
    const html = panel(player());
    const shown = html.slice(html.indexOf('data-testid="gene-detail"'));
    expect(shown).toContain("Vos cellules filles rapportent plus de butin.");
    expect(shown).toContain("S’ouvre au jour");
    expect(shown.slice(0, shown.indexOf("</p>"))).not.toMatch(/data-icon=|\d %/);
    const taken = player({ tier: 4, mutations: ["swiftCilia", "thickWall"] });
    expect(detail("digestivePouch", { state: taken })).toContain("+25 %");
  });

  it("au plancher d'une statistique, le détail d'un gène dit qu'il n'apporte rien de plus", () => {
    const at = (frenzy: number): string => {
      const base = thirdRow();
      const organelles = { ...base.organelles, nucleus: 20 };
      const evolutions = { ...base.evolutions, frenzy };
      return detail("swarming", { state: { ...base, organelles, evolutions } });
    };
    expect(at(20)).toContain("Plancher atteint\u00A0: ce gène n’apporte rien de plus");
    expect(at(15)).toContain("−73 % → −75 %");
    expect(at(15)).not.toContain("Plancher atteint");
    expect(at(11)).not.toContain("gene-floor");
  });

  it("le Flagelle épargne toujours des cellules ; coupé par le plancher, son détail dit le total", () => {
    const base = thirdRow();
    const organelles = { ...base.organelles, nucleus: 20 };
    const alone = { ...base, organelles, drills: SURVIVING };
    expect(detail("flagellum", { state: alone })).not.toContain("gene-floor");
    const full = detail("flagellum", { state: led(alone) });
    expect(full).toContain("−71 % → −75 %");
    expect(full).not.toContain("Plancher atteint");
  });

  it("sans héros, la lignée Mobilité donne les 10 % de sa fiche, à chaque niveau de Survie", () => {
    const base = player({ tier: 11, mutations: [...MOBILITY] });
    const organelles = { ...base.organelles, nucleus: 20 };
    const promised = /10[ \u00A0]% de pertes en moins au combat/u;
    expect(detail("flagellum", { state: base, families: true })).toMatch(promised);
    for (let survival = 0; survival <= BALANCE.drills.maxLevel; survival++) {
      const opened = { ...base, organelles, drills: { ...SURVIVING, survival } };
      const without = { ...opened, mutations: ["flagellum" as const] };
      const kept = (state: PlayerState): number => 100 + modifierPercent(state, "losses");
      expect(
        Math.abs(kept(opened) - kept(without) * 0.9),
        `Survie ${String(survival)}`,
      ).toBeLessThan(1);
      expect(kept(opened)).toBeGreaterThan(100 + BALANCE.modifierFloorPercent);
    }
  });

  it("un gène pris ou écarté ne parle pas du plancher", () => {
    const base = thirdRow();
    const organelles = { ...base.organelles, nucleus: 20 };
    const mutations: MutationId[] = [...base.mutations, "voracity", "swarming"];
    const taken = led({ ...base, organelles, mutations, drills: SURVIVING });
    for (const id of ["swarming", "flagellum"] as const) {
      const again = { ...taken, mutations: [...mutations, id] };
      const stat = BALANCE.mutations[id].stat;
      expect(modifierPercent(again, stat), id).toBe(BALANCE.modifierFloorPercent);
      expect(detail(id, { state: taken }), id).not.toContain("gene-floor");
    }
  });

  it("la lignée dit le chiffre du jeu, jamais écrit en dur (B-24)", () => {
    const genes: readonly (readonly [MutationId, GeneFamily])[] = [
      ["fastMetabolism", "metabolism"],
      ["digestivePouch", "predation"],
      ["swiftCilia", "mobility"],
    ];
    try {
      for (const science of [false, true]) {
        setScience(science);
        for (const lang of ["fr", "en"] as const) {
          for (const [id, family] of genes) {
            const n = formatCount(Math.abs(BALANCE.lineages[family].percent), lang);
            const html = detail(id, { lang, families: true });
            const line = html.slice(html.indexOf("family-line"));
            expect(line, `${lang} ${id}`).toMatch(new RegExp(`[^−-]${n}[ \u00A0]?%`));
            expect(line).not.toMatch(/cinquième|fifth/);
          }
        }
      }
    } finally {
      setScience(true);
    }
  });

  it("la part des espèces, quand le serveur la donne (QV-18), zéro compris", () => {
    const shares = { thickWall: 38, swiftCilia: 0 };
    expect(detail("thickWall", { shares })).toContain("38 % des espèces");
    expect(detail("swiftCilia", { shares })).toContain("0 % des espèces");
    expect(detail("fastMetabolism", { shares })).not.toContain("gene-share");
    expect(detail("thickWall")).not.toContain("gene-share");
  });
});

describe("la fenêtre de l'APEX", () => {
  it("rien tant que la dernière ligne n'est pas prise", () => {
    const store = { onEvents: () => nothing } as unknown as GameStore;
    const html = renderToStaticMarkup(
      createElement(ApexAnnounce, { store, state: player(), lang: "fr" }),
    );
    expect(html).toBe("");
  });

  it("la fenêtre montre la lignée, sa gravure et son nom, et se ferme par la croix", () => {
    const html = renderToStaticMarkup(
      createElement(ApexAnnounceSheet, {
        lang: "fr",
        lineage: "pterosaur",
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('data-testid="apex-announce"');
    expect(html).toContain('data-lineage="pterosaur"');
    expect(html).toContain("Ptérosaure");
    expect(html).toContain("fossil-figure");
    expect(html).toContain("glyph-close");
  });
});
