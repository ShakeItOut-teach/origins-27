import {
  MICRO,
  applyOrder,
  birthUpkeep,
  closedRanks,
  createPlayer,
  maxTrainable,
  troopForce,
  troopShown,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Asked } from "../game/centrosomeView";
import { birthLines } from "../game/centrosome";
import { formatCount, formatPerHour } from "../game/text";
import { ArmyFolds } from "./ArmyFolds";
import { BirthQueue } from "./BirthQueue";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { CentrosomePanel } from "./CentrosomePanel";
import { ClosedLevel } from "./ClosedLevel";
import { heldLegend } from "./legend.fixture";
import { TroopTile } from "./TroopTile";
import { TroopTray } from "./TroopTray";
import { UpgradeLine } from "./UpgradeLine";

const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

/** Un joueur du palier donné, Centrosome bâti, riche ou pauvre ; au palier 8, le rang 2 acquis. */
function player(rich: boolean, tier = 8): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const amount = (rich ? 100_000 : 0) * MICRO;
  return {
    ...base,
    tier,
    organelles: { ...base.organelles, nursery: 3 },
    resources: { sugar: amount, bricks: amount, proteins: amount },
    troopRank: tier >= 8 ? 2 : 1,
  };
}

const panel = (state: PlayerState, open = false): string =>
  renderToStaticMarkup(
    createElement(CentrosomePanel, {
      state,
      legend: heldLegend(open),
      lang: "fr",
      onOrder: nothing,
      onResearch: nothing,
      onOpen: nothing,
      onGo: nothing,
      offer: "prix de la montée",
      children: "chantier en cours",
    }),
  );
const typed = (n: number): Asked => ({ count: n, by: "typed" });
const bar = (state: PlayerState, troop: TroopId, asked: Asked = typed(1)): string =>
  renderToStaticMarkup(
    createElement(TroopTray, {
      ...{ state, troop, asked, alive: "still" },
      lang: "fr",
      fieldRef: { current: null },
      onAsked: nothing,
      onLaunch: nothing,
      onOpen: nothing,
      onGo: nothing,
    }),
  );
const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

/** Les ordres donnés l'un après l'autre, au même instant. */
function ordered(state: PlayerState, orders: readonly Order[]): PlayerState {
  return orders.reduce((current, order) => {
    const result = applyOrder(current, order, current.now);
    if (!result.ok) throw new Error(result.error);
    return result.state;
  }, state);
}

const hunters = (n: number): Order => ({ type: "trainTroop", troop: "hunter", count: n });

const tile = (html: string, troop: TroopId): string =>
  new RegExp(`data-testid="troop-pick-${troop}"[^]*?</button>`).exec(html)?.[0] ?? "";
const shownTiles = (html: string): (string | undefined)[] =>
  [...html.matchAll(/data-testid="troop-pick-([a-z]+)"/g)].map((m) => m[1]);
const withTroops = (state: PlayerState, troops: Partial<PlayerState["troops"]>): PlayerState => ({
  ...state,
  troops: { ...state.troops, ...troops },
});

const fold = (html: string, id: string): string =>
  new RegExp(`<button[^>]*data-testid="${id}"[^]*?</button>`).exec(html)?.[0] ?? "";
const folds = (old: readonly TroopId[]): string =>
  renderToStaticMarkup(
    createElement(ArmyFolds, {
      ...{ state: player(true), old, oldOpen: true },
      lang: "fr",
      onOld: nothing,
      onResearch: nothing,
      children: createElement("ul", { id: "troops-old" }),
    }),
  );

describe("à l'ouverture : son armée d'abord", () => {
  const state = withTroops(player(true), { toxic: 12, guardian: 1200, hunter: 300 });

  it("les cellules filles qu'on a, du plus haut niveau au plus bas, la plus forte d'abord ; ni cadenas ni zéro", () => {
    const html = panel(state);
    expect(shownTiles(html)).toEqual(["toxic", "guardian", "scout", "carrier"]);
    expect(html).not.toContain("troop-locked");
    expect(html.replace(/<[^>]*>/g, " ")).not.toMatch(/(^|\s)0(\s|$)/);
  });

  it("chaque case : la silhouette, combien on en a, son nom ; l'attaque et la défense dans le panneau", () => {
    const html = panel(state);
    const one = tile(html, "guardian");
    expect(one).toContain(`Vous en avez\u00A0: ${formatCount(1200, "fr")}`);
    expect(one).toMatch(/class="troop-tile-name">(Macrophage|Gardienne)</);
    expect(one).not.toContain("Attaque");
    const tray = bar(state, "guardian");
    expect(tray).toContain(`aria-label="Attaque\u00A0: ${String(BALANCE.troops.guardian.power)}"`);
    expect(tray).toMatch(/aria-label="Défense\u00A0: \d+"/);
    expect(html).not.toContain("{n}");
    expect(html).not.toContain("{d}");
    for (const tag of html.match(/<(span|p)[^>]*aria-label=[^>]*>/g) ?? []) {
      expect(tag).toMatch(/role="(img|group)"/);
    }
  });

  it("une seule est choisie : la tête de l'armée, tant que rien n'est retenu", () => {
    const html = panel(state);
    expect(count(html, /aria-pressed="true"/g)).toBe(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*data-testid="troop-pick-toxic"/);
    expect(count(html, /data-testid="train-[a-z]+"/g)).toBe(1);
  });

  it("les anciennes rangées sous un bouton, dites au lecteur d'écran avec leurs niveaux et leur nombre", () => {
    const html = panel(state);
    const old = fold(html, "old-fold");
    expect(old).toContain('aria-expanded="false"');
    expect(old).toContain(">Anciennes<");
    expect(old).toContain('aria-label="Vous en avez\u00A0: 300"');
    expect(old).toContain('data-testid="troop-rank">1<');
    expect(old).toContain('aria-label="Niveau 1"');
    const closed = fold(html, "closed-fold");
    for (const rank of [3, 4, 5]) expect(closed).toContain(`aria-label="Niveau ${String(rank)}"`);
    for (const one of [old, closed])
      expect(/<button[^>]*>/.exec(one)?.[0]).not.toContain("aria-label");
    expect(html).not.toContain('data-testid="troop-pick-hunter"');
  });

  it("aucune ancienne vivante : ni signe « combien » ni zéro", () => {
    const old = fold(panel(player(true)), "old-fold");
    expect(old).toContain('data-testid="troop-rank">1<');
    expect(old).not.toContain("Vous en avez");
    expect(old.replace(/<[^>]*>/g, " ")).not.toMatch(/(^|\s)0(\s|$)/);
  });

  it("un repli porte son propre dessin, pas celui d'« aller » (G-04)", () => {
    const html = panel(state);
    for (const id of ["old-fold", "closed-fold"]) {
      expect(fold(html, id)).toContain('data-icon="unfold"');
      expect(fold(html, id)).not.toContain('data-icon="next"');
    }
  });

  it("un repli fermé ne désigne pas une liste absente", () => {
    const html = panel(state);
    for (const id of ["old-fold", "closed-fold"])
      expect(fold(html, id)).not.toContain("aria-controls");
    expect(fold(folds(["hunter"]), "old-fold")).toContain('aria-controls="troops-old"');
  });

  it("plus aucune ancienne : ni bouton ni liste vide", () => {
    expect(folds(["hunter"])).toContain('id="troops-old"');
    expect(folds([])).toContain("closed-fold");
    expect(folds([])).not.toContain("troops-old");
  });

  it("sans anciennes, pas de bouton", () => {
    expect(panel(player(true, 4))).not.toContain("old-fold");
  });

  it("aucune cellule fille encore : pas de tête remplie de zéros, on en fait naître tout de suite", () => {
    const html = panel(player(true, 4));
    expect(html).not.toContain('data-testid="troops-count"');
    expect(shownTiles(html)).toEqual(["hunter", "armored", "swift"]);
    expect(html).toMatch(/data-testid="train-hunter">Naître × 1</);
    expect(html.replace(/<[^>]*>/g, " ")).not.toMatch(/(^|\s)0(\s|$)/);
  });
});

describe("rien en avance (F-03)", () => {
  it("avant les rivaux : ni défense sur les lignes, ni en tête ; ni niveau fermé", () => {
    const html = panel(withTroops(player(true, 4), { hunter: 3 }));
    expect(html).not.toContain('aria-label="Défense');
    expect(html).not.toContain('data-testid="troops-defense"');
    expect(html).not.toContain("troop-closed");
    expect(html).not.toContain("troop-locked");
  });

  it("les rivaux ouverts : la défense ; toujours pas de niveau fermé avant sa recherche", () => {
    const html = panel(withTroops(player(true, 5), { hunter: 3 }));
    expect(html).toContain('data-testid="troops-defense"');
    expect(html).not.toContain("troop-closed");
  });
});

describe("la tête : toutes les cellules filles ensemble, comptées par le moteur", () => {
  it("le nombre, l'attaque et la défense de toutes, et l'entretien par heure", () => {
    const state = ordered({ ...player(true), troops: { ...player(true).troops, hunter: 7 } }, [
      hunters(3),
    ]);
    const force = troopForce(state);
    const html = panel(state);
    expect(html).toContain(`aria-label="Cellules filles\u00A0: ${formatCount(force.count, "fr")}"`);
    expect(html).toContain(
      `aria-label="Attaque de toutes\u00A0: ${formatCount(force.attack, "fr")}"`,
    );
    expect(html).toContain(
      `aria-label="Défense de toutes\u00A0: ${formatCount(force.defense, "fr")}"`,
    );
    expect(html).toMatch(/aria-label="Entretien\u00A0: [^"]*\u00A0\/\u00A0h/);
  });

  it("l'aide s'ouvre en haut de la partie qui défile, sans second « ? »", () => {
    const html = panel(player(true), true);
    const scroll = html.indexOf('data-testid="troops-scroll"');
    expect(html.indexOf('data-testid="centro-help"')).toBeGreaterThan(scroll);
    expect(html.indexOf('data-testid="centro-help"')).toBeLessThan(html.indexOf("troop-pick-"));
    expect(html).not.toContain('data-testid="legend-open"');
  });

  it("fermée, l'aide n'est pas rendue", () => {
    expect(panel(player(true))).not.toContain("centro-help");
  });
});

const help = (
  state: PlayerState,
  more: { picked?: TroopId; old?: readonly TroopId[]; short?: boolean } = {},
) =>
  renderToStaticMarkup(
    createElement(CentrosomeHelp, {
      state,
      lang: "fr",
      picked: more.picked ?? null,
      old: more.old ?? [],
      hunger:
        more.short === undefined
          ? null
          : { text: "−9\u00A0/\u00A0h", said: "−9\u00A0/\u00A0h", short: more.short },
      legend: heldLegend(true),
    }),
  );

describe("l'aide « ? » ne parle que de ce qui est ouvert (F-03)", () => {
  it("l'aide montre une ancienne, avec son niveau", () => {
    const old = /data-testid="centro-help-old"[^]*?<\/dt>/;
    const sign = old.exec(help(player(true), { old: ["hunter"] }))?.[0] ?? "";
    expect(sign).toContain('data-troop-glyph="hunter"');
    expect(sign).toContain('data-testid="troop-rank">1<');
    expect(sign).toContain('data-icon="cells"');
    expect(help(player(true))).not.toMatch(old);
  });

  it("chaque signe, avec sa phrase ; le cadenas seulement quand un niveau est fermé", () => {
    const early = help(player(true, 4));
    expect(early).toContain('data-glyph="stat-attack"');
    expect(early).toMatch(/data-testid="centro-help-upkeep"[^]*?data-icon="upkeep"/);
    expect(early).not.toContain("centro-help-defense");
    expect(early).not.toContain("centro-help-closed");
    const html = help(player(true));
    expect(html).toContain('data-testid="centro-help-closed"');
    expect(html).toContain("Réticulum");
    expect(html).toContain('data-glyph="screen-lock"');
    // Le cadenas de l'aide montre une cellule fille vraiment fermée pour ce joueur.
    const sign = /data-testid="centro-help-closed"[^]*?<\/dt>/.exec(html)?.[0] ?? "";
    expect(sign).toMatch(/data-troop-glyph="([a-z]+)"/);
    const shown = /data-troop-glyph="([a-z]+)"/.exec(sign)?.[1] as TroopId;
    expect(troopShown(player(true), shown)).toBe(false);
  });
});

describe("les niveaux fermés, rangés sous un cadenas (F-03, G-13, G-22)", () => {
  const closed = (state: PlayerState): string =>
    closedRanks(state)
      .map((level) =>
        renderToStaticMarkup(
          createElement(ClosedLevel, {
            level,
            tier: state.tier,
            now: state.now,
            lang: "fr",
            onResearch: nothing,
            asked: false,
            onAsk: nothing,
          }),
        ),
      )
      .join("");

  it("un seul bouton, son cadenas et les niveaux fermés ; rien d'autre avant qu'on le touche", () => {
    const html = panel(player(true));
    const locked = fold(html, "closed-fold");
    expect(locked).toContain('aria-expanded="false"');
    expect(locked).toContain('data-icon="lock"');
    expect(locked).toContain(">Fermées<");
    expect([...locked.matchAll(/data-testid="troop-rank">(\d)</g)].map((m) => m[1])).toEqual([
      "3",
      "4",
      "5",
    ]);
    expect(html).not.toContain("troop-closed-3");
  });

  it("une silhouette fermée : un bouton éteint, sous un cadenas gravé, avec son niveau, sans nom (G-06)", () => {
    const html = closed(player(true));
    const three = /data-testid="troop-closed-3"[^]*?<\/li>/.exec(html)?.[0] ?? "";
    expect(count(three, /aria-disabled="true"/g)).toBe(4);
    expect(count(three, /data-glyph="screen-lock"/g)).toBe(4);
    expect(three).toContain('aria-label="Cellule fille fermée, niveau 3"');
    expect(count(three, /data-testid="troop-rank">3</g)).toBe(4);
    expect(three).not.toContain("Attaque");
  });

  it("ce qui manque : les organites à monter, puis la recherche au Réticulum", () => {
    const three = /data-testid="troop-closed-3"[^]*?<\/li>/.exec(closed(player(true)))?.[0] ?? "";
    expect(three).toContain('data-testid="missing-buildings"');
    expect(three).toMatch(
      /data-testid="rank-path-3"[^]*?Cellules filles de niveau 3\s: recherche au Réticulum/,
    );
    expect(three).toMatch(/aria-describedby="closed-why-3"/);
    expect(three).toContain('id="closed-why-3"');
  });

  it("tous les niveaux acquis : plus de cadenas", () => {
    expect(panel({ ...player(true), troopRank: 5 })).not.toContain("closed-fold");
  });
});

describe("le panneau du bas : la cellule choisie, son nombre, son prix, « Naître × n »", () => {
  it("un champ à chiffres, un curseur jusqu'au maximum, et « Max » ; plus de +1, +10 ni +100", () => {
    const state = player(true);
    const most = String(maxTrainable(state, "hunter"));
    const html = bar(state, "hunter", typed(37));
    const field = /<input[^>]*data-testid="slider-field"[^>]*>/.exec(html)?.[0] ?? "";
    expect(field).toContain('inputMode="numeric"');
    expect(field).toContain('value="37"');
    expect(field).toContain('aria-label="Combien en faire naître"');
    const range = /<input[^>]*data-testid="slider-range"[^>]*>/.exec(html)?.[0] ?? "";
    expect(range).toContain(`max="${most}"`);
    expect(range).toContain('value="37"');
    expect(html).toContain(`>Max ${formatCount(Number(most), "fr")}<`);
    expect(html).toContain("en gardant une réserve si possible");
    expect(html).not.toMatch(/\+1|\+10|\+100/);
    expect(html).toMatch(/data-testid="train-hunter">Naître × 37</);
  });

  it("le prix et le temps sont ceux du nombre choisi", () => {
    const state = player(true);
    const price = (n: number): number =>
      Number(
        (
          /aria-label="Sucre\u00A0: ([^"]+)"|aria-label="ATP\u00A0: ([^"]+)"/
            .exec(bar(state, "hunter", typed(n)))
            ?.slice(1)
            .join("") ?? ""
        ).replace(/\D/g, ""),
      );
    expect(price(1)).toBeGreaterThan(0);
    expect(price(37)).toBe(37 * price(1));
    const said = (n: number): string =>
      /aria-label="Naît en\u00A0: ([^"]+)"/.exec(bar(state, "hunter", typed(n)))?.[1] ?? "";
    expect(said(37)).not.toBe(said(1));
    expect(birthLines(ordered(state, [hunters(37)]), "fr")[0]?.holes.d).toBe(said(37));
  });

  it("un nombre payable au-delà de Max n'est pas réécrit", () => {
    const price = BALANCE.troops.hunter.cost.sugar;
    const sugar = 10 * price * MICRO;
    const state = { ...player(true), resources: { ...player(true).resources, sugar } };
    const html = bar(state, "hunter", typed(10));
    expect(html).toContain(">Naître × 10<");
    expect(html).toContain(">Max 9<");
    expect(html).toContain('aria-valuetext="10"');
    expect(html).not.toContain('data-missing=""');
    expect(bar(state, "hunter", typed(999))).toContain(">Naître × 10<");
  });

  it("jamais plus que ce qui est payable : un nombre devenu trop grand y est ramené", () => {
    const most = maxTrainable(player(true), "hunter", 100);
    const html = bar(player(true), "hunter", typed(1_000_000));
    expect(html).toContain(`>Naître × ${formatCount(most, "fr")}<`);
    expect(html).not.toContain('data-missing=""');
  });

  it("trop pauvre : « Naître » éteint, et ce qui manque prend la place du curseur (G-13, G-38)", () => {
    const html = bar(player(false), "hunter", typed(10));
    expect(html).toMatch(/disabled=""[^>]*data-testid="train-hunter"[^>]*>Naître × 1</);
    expect(html).toMatch(/data-testid="birth-missing"[^]*?data-testid="missing-sugar"/);
    expect(html).toContain('data-missing=""');
    expect(html).not.toContain("slider-range");
    expect(html).not.toContain("slider-max");
    const why = /aria-describedby="([^"]+)"/.exec(html)?.[1] ?? "absent";
    expect(html).toContain(`id="${why}"`);
  });

  it("un prix plus grand que la réserve : le panneau le dit et mène à la Vacuole", () => {
    const poor = player(false);
    const small = { ...poor, organelles: { ...poor.organelles, vacuole: 0 } };
    const html = bar({ ...small, troopRank: 5, tier: 12 }, "eurypterid");
    expect(html).toContain("Ce prix dépasse");
    expect(html).toMatch(/data-testid="birth-path-store"[^>]*>Construire la Vacuole</i);
  });

  it("sa naissance en cours se lit dans le panneau : combien, et le temps qui reste", () => {
    const state = ordered(player(true), [hunters(12)]);
    const html = bar(state, "hunter");
    expect(html).toMatch(/data-testid="tray-growing">\+12<svg[^>]*data-icon="time"[^]*?<\/svg>\d/);
    expect(bar(state, "toxic")).not.toContain("tray-growing");
  });

  it("ses trois lignes sont là pour toutes, même vides : le panneau garde sa hauteur", () => {
    for (const html of [bar(player(true), "carrier"), bar(player(false), "hunter")]) {
      expect(count(html, /class="troop-tray-worth"/g)).toBe(1);
      expect(count(html, /class="troop-tray-fact"/g)).toBe(2);
      expect(count(html, /class="troop-tray-price"/g)).toBe(1);
    }
  });

  it("la proie qu'elle frappe plus fort se lit en mots, à côté de son signe (ADR 0096)", () => {
    const times = String(BALANCE.hunt.strongMultiplier);
    expect(bar(player(true), "hunter")).toMatch(
      new RegExp(
        `data-testid="troop-strong-hunter"[^]*?</svg>×${times} contre les (amibes|proies molles)<`,
      ),
    );
    expect(bar(player(true), "carrier")).not.toContain("troop-strong");
  });

  it("le rôle et l'organite ne s'expliquent que dans l'aide « ? »", () => {
    expect(bar(player(true), "carrier")).not.toContain("Porte six fois");
    expect(help(player(true), { picked: "carrier" })).toMatch(
      /data-testid="centro-help-role"[^]*?Porte six fois plus de butin/,
    );
    expect(help(player(true))).toMatch(/data-testid="centro-help-nursery"[^]*?<dd>[^<]{10,}/);
  });
});

describe("les lignes calmes, sous les cases", () => {
  const line = (nucleus: number, open = false): string => {
    const base = player(true);
    return renderToStaticMarkup(
      createElement(UpgradeLine, {
        state: { ...base, organelles: { ...base.organelles, nursery: 9, nucleus } },
        lang: "fr",
        onOpen: nothing,
        children: open ? "ouvert" : "fermé",
      }),
    );
  };

  it("anciennes, fermées, recherche, amélioration, dans cet ordre, puis le chantier", () => {
    const html = panel(withTroops(player(true, 12), { toxic: 1 }));
    const at = ["old-fold", "closed-fold", "troops-research", "upgrade-"].map((id) =>
      html.indexOf(`data-testid="${id}`),
    );
    at.push(html.indexOf("chantier en cours"), html.indexOf('data-testid="troop-tray"'));
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((one, other) => one - other));
    expect(html).toMatch(
      /data-testid="troops-research"[^>]*><span[^>]*><svg[^>]*data-glyph="organelle-reticulum"[^]*?>Recherche militaire<[^]*?data-icon="next"/,
    );
  });

  it("le chemin vers la recherche s'ouvre avec les niveaux, avant les exercices (ADR 0200, F-03)", () => {
    expect(panel(player(true, 5))).toContain('data-testid="troops-research"');
    expect(panel(player(true, 5))).toContain('data-testid="closed-fold"');
    expect(panel(player(true, 4))).not.toContain('data-testid="troops-research"');
    expect(panel(player(true, 4))).not.toContain('data-testid="closed-fold"');
    for (const tier of [5, 7]) {
      expect(panel(player(true, tier))).toContain("Niveaux des cellules filles");
      expect(panel(player(true, tier))).not.toMatch(/recherche militaire|military research/i);
    }
    expect(panel(player(true, 8))).toContain("Recherche militaire");
  });

  it("améliorer se déplie sur place ; son prix n'est pas montré avant", () => {
    const html = line(20);
    expect(html).toMatch(
      /aria-expanded="false"[^>]*data-testid="upgrade-fold"[^>]*><svg[^>]*data-icon="levelUp"/,
    );
    expect(html).toMatch(/>Améliorer (la Pouponnière|le Centrosome)</);
    expect(html).not.toContain("fermé");
  });

  it("le Noyau trop bas : un cadenas, le niveau voulu, et le chemin (F-03, G-38)", () => {
    const html = line(9);
    expect(html).toMatch(
      /data-testid="upgrade-nucleus"[^>]*><svg[^>]*data-icon="levelUp"[^]*?data-icon="lock"[^]*?>10<[^]*?data-icon="next"/,
    );
    expect(html).toContain("montez-le d’abord au niveau 10");
    expect(html).not.toContain("aria-expanded");
  });

  it("rien à améliorer : pas de ligne", () => {
    const html = renderToStaticMarkup(
      createElement(CentrosomePanel, {
        ...{ state: player(true), lang: "fr", offer: null, children: null },
        legend: heldLegend(false),
        ...{ onOrder: nothing, onResearch: nothing, onOpen: nothing, onGo: nothing },
      }),
    );
    expect(html).not.toContain("upgrade-");
  });
});

describe("la file des naissances (ADR 0096)", () => {
  it("la case dit aussitôt combien vont naître, sans les compter parmi celles qu'on a", () => {
    const state = ordered(withTroops(player(true), { toxic: 9 }), [
      { type: "trainTroop", troop: "toxic", count: 21 },
    ]);
    expect(tile(panel(state), "toxic")).toMatch(
      /Vous en avez\u00A0: 9"[^]*?aria-label="Vont naître\u00A0: 21"[^]*?\+21</,
    );
    expect(tile(panel(state), "scout")).not.toContain("Vont naître");
  });

  it("un grand nombre à naître s'abrège sur la case, et se dit en entier", () => {
    const html = renderToStaticMarkup(
      createElement(TroopTile, {
        ...{ lang: "fr", troop: "hunter", owned: 0, growing: 12_345 },
        ...{ picked: false, alive: "still", onPick: nothing },
      }),
    );
    expect(html).toMatch(/aria-label="Vont naître\u00A0: 12\s345">\+12,3k</u);
  });

  it("la case d'un lot qui attend ne porte pas la montre", () => {
    const state = ordered(player(true), [
      hunters(3),
      { type: "trainTroop", troop: "toxic", count: 21 },
    ]);
    expect(tile(panel(state), "toxic")).toContain("+21<");
    expect(tile(panel(state), "toxic")).not.toContain('data-icon="time"');
  });

  it("la file se lit juste sous les cases, avant les anciennes et les niveaux fermés", () => {
    const html = panel(ordered(withTroops(player(true), { toxic: 1 }), [hunters(3)]));
    const at = ["troop-tiles", "training", "old-fold", "closed-fold"].map((id) =>
      html.indexOf(`data-testid="${id}"`),
    );
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((one, other) => one - other));
  });

  it("le compte d'un lot reste sur une ligne, en français et en anglais", () => {
    for (const lang of ["fr", "en"] as const) {
      const html = renderToStaticMarkup(
        createElement(BirthQueue, {
          state: ordered(player(true), [hunters(3)]),
          lang,
          onOrder: nothing,
        }),
      );
      expect(html).toContain("<strong>×\u00A03</strong>");
    }
  });

  it("une naissance en cours n'éteint pas « Naître »", () => {
    const html = panel(ordered(player(true), [hunters(3)]));
    expect(html).not.toMatch(/disabled=""[^>]*data-testid="train-hunter"/);
    expect(html).toContain('data-testid="training"');
    expect(html).toMatch(/aria-current="true"[^>]*data-testid="birth-0"/);
  });

  it("chaque lot a sa ligne, dans l'ordre, avec le temps qui reste et l'heure de fin", () => {
    const queued = ordered(player(true), [
      hunters(2),
      { type: "trainTroop", troop: "swift", count: 1 },
      hunters(4),
    ]);
    const html = panel(queued);
    expect(count(html, /data-testid="birth-\d"/g)).toBe(3);
    expect(html).toMatch(
      /data-testid="birth-0"[^]*?× 2[^]*?data-testid="birth-1"[^]*?× 1[^]*?data-testid="birth-2"[^]*?× 4/,
    );
    expect(count(html, /· fin \d{2}:\d{2}/g)).toBe(3);
  });

  it("une file pleine le dit à la place du curseur ; seul le dernier lot peut encore grossir", () => {
    let state = ordered(player(true), [hunters(1)]);
    const sorts = ["swift", "armored"] as const;
    for (let index = 0; index < BALANCE.training.queueSize; index++) {
      state = ordered(state, [
        { type: "trainTroop", troop: sorts[index % 2] ?? "swift", count: 1 },
      ]);
    }
    const last = state.trainingQueue.at(-1)?.troop ?? "swift";
    const full = bar(state, "hunter");
    expect(full).toMatch(/disabled=""[^>]*data-testid="train-hunter"/);
    expect(full).toContain('data-testid="birth-full"');
    expect(full).not.toContain("slider-range");
    expect(bar(state, last)).not.toMatch(/disabled=""[^>]*data-testid="train-/);
  });
});

describe("la faim : un seul chiffre, en tête (ADR 0103)", () => {
  it("l'aide dit la famine quand la production ne suit plus, l'entretien sinon", () => {
    expect(help(player(true), { short: true })).toMatch(
      /data-testid="centro-help-short"[^]*?data-icon="famine"[^]*?la famine en tuera/,
    );
    expect(help(player(true), { short: true })).not.toContain("centro-help-upkeep");
    expect(help(player(true), { short: false })).not.toContain("centro-help-short");
  });

  it("l'entretien n'est écrit qu'une fois", () => {
    const state = withTroops(player(true), { hunter: 40 });
    const perHour = formatPerHour(birthUpkeep(state, null, 0).perHour, "fr");
    const html = panel(state);
    expect(count(html, new RegExp(`>−${perHour}\u00A0/\u00A0h<`, "g"))).toBe(1);
    expect(bar(state, "hunter", typed(5))).not.toContain("/\u00A0h");
  });
});
