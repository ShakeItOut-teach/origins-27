import { MICRO, applyOrder, createPlayer, troopForce, troopShown } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Lot } from "../game/centrosomeView";
import { troopLook } from "../game/glyphsTroops";
import { formatCount } from "../game/text";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { CentrosomePanel } from "./CentrosomePanel";
import { TroopBar } from "./TroopBar";

/**
 * Le Centrosome sans texte (ADR 0131) : chaque cellule fille sur deux lignes, en signes et en
 * chiffres ; toucher la choisit sans rien déplier ; la barre du bas la fait naître par lot ; les
 * niveaux fermés sous cadenas, avec ce qui manque, dès que leur recherche existe (F-03).
 */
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

const panel = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(CentrosomePanel, { state, lang: "fr", onOrder: nothing, onResearch: nothing }),
  );
const bar = (state: PlayerState, troop: TroopId, lot: Lot = 1): string =>
  renderToStaticMarkup(
    createElement(TroopBar, { state, lang: "fr", troop, lot, onLot: nothing, onOrder: nothing }),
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

/** La ligne d'une cellule fille, telle que le joueur la voit. */
const row = (html: string, troop: TroopId): string =>
  new RegExp(`data-testid="troop-row-${troop}"[^]*?</li>`).exec(html)?.[0] ?? "";

describe("une cellule fille sur deux lignes, sans mots (ADR 0131)", () => {
  const state = player(true);
  const shown = TROOP_IDS.filter((id) => troopShown(state, id));

  it("une ligne par cellule fille ouverte ; « Naître » n'est que dans la barre du bas", () => {
    expect(shown.length).toBeGreaterThan(2);
    const html = panel(state);
    expect(count(html, /data-testid="troop-pick-/g)).toBe(shown.length);
    expect(count(html, /data-testid="train-[a-z]+"/g)).toBe(1);
  });

  it("deux lignes : la tête (silhouette, nom, combien on en a), puis les signes et leurs chiffres", () => {
    const line = row(panel(state), "hunter");
    expect(count(line, /data-testid="troop-head-hunter"/g)).toBe(1);
    expect(count(line, /data-testid="troop-figures-hunter"/g)).toBe(1);
    expect(line).toContain('aria-label="Vous en avez\u00A0: 0"');
    expect(line).toContain(`aria-label="Attaque\u00A0: ${String(BALANCE.troops.hunter.power)}"`);
    expect(line).toMatch(/aria-label="Défense\u00A0: \d+"/);
    expect(line).toMatch(/aria-label="Naît en\u00A0: [^"]+"/);
    expect(line).toMatch(
      /role="img" aria-label="[^"]+\u00A0: [^"]+" data-testid="troop-price-hunter-sugar"/,
    );
    for (const glyph of ["stat-owned", "stat-attack", "rubric-defense", "stat-birth"]) {
      expect(line).toContain(`data-glyph="${glyph}"`);
    }
  });

  it("plus de fiche dépliée, plus de vitesse, plus de mots sur la ligne", () => {
    const html = panel(state);
    expect(html).not.toContain("troop-stats");
    expect(html).not.toContain("Vitesse");
    expect(html).not.toContain("Porte");
    // Les mots ne sont dits qu'au lecteur d'écran : le texte visible n'en a pas.
    expect(html.replace(/<[^>]*>/g, " ")).not.toContain("Attaque");
    expect(row(html, "hunter")).not.toContain("troop-strong");
  });

  it("chaque chiffre est dit au lecteur d'écran : une image nommée, jamais un nom posé sur un simple texte (F-11)", () => {
    const html = panel(state);
    for (const tag of html.match(/<(span|p)[^>]*aria-label=[^>]*>/g) ?? []) {
      expect(tag).toMatch(/role="(img|group)"/);
    }
    expect(html).not.toContain("{n}");
    expect(html).not.toContain("{d}");
  });

  it("le nombre qu'on en a s'écrit à la façon de la langue (« 1 200 »)", () => {
    const html = panel({ ...state, troops: { ...state.troops, hunter: 1200 } });
    expect(html).toContain(`Vous en avez\u00A0: ${formatCount(1200, "fr")}`);
  });

  it("du niveau 1 au niveau 5 : les lignes suivent le niveau de chaque silhouette", () => {
    const html = panel({ ...state, troopRank: 5 });
    const order = [...html.matchAll(/data-testid="troop-row-([a-z]+)"/g)].map(
      (m) => troopLook(m[1] as TroopId).rank,
    );
    expect(order.length).toBeGreaterThan(8);
    expect(order).toEqual([...order].sort((one, other) => one - other));
  });

  it("toucher une ligne la choisit : une seule est pressée, la première d'abord", () => {
    const html = panel(state);
    expect(count(html, /aria-pressed="true"[^>]*data-testid="troop-pick-/g)).toBe(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*data-testid="troop-pick-hunter"/);
  });
});

describe("rien en avance (F-03)", () => {
  it("avant les rivaux : ni défense sur les lignes, ni en tête ; ni niveau fermé", () => {
    const html = panel(player(true, 4));
    expect(html).not.toContain("Défense");
    expect(html).not.toContain('data-testid="troops-defense"');
    expect(html).not.toContain("troop-closed");
    expect(html).not.toContain("troop-locked");
  });

  it("les rivaux ouverts : la défense ; toujours pas de niveau fermé avant sa recherche", () => {
    const html = panel(player(true, 5));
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
    expect(html).toMatch(/aria-label="Entretien\u00A0: [^"]*\u00A0\/\u00A0h"/);
  });

  it("un « ? » en tête, qui ouvre l'aide des signes", () => {
    const html = panel(player(true));
    expect(html).toMatch(/aria-label="Que disent ces signes\u00A0\?"[^>]*data-testid="help-fold"/);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/<dl[^>]*id="centro-help"[^>]*hidden=""/);
  });
});

describe("l'aide « ? » ne parle que de ce qui est ouvert (F-03)", () => {
  const help = (state: PlayerState): string =>
    renderToStaticMarkup(
      createElement(CentrosomeHelp, { state, lang: "fr", id: "aide", open: true }),
    );

  it("chaque signe, avec sa phrase ; le cadenas seulement quand un niveau est fermé", () => {
    const early = help(player(true, 4));
    expect(early).toContain('data-glyph="stat-attack"');
    // L'entretien : la fourchette de la barre du bas, puis le sucre qu'il coûte (G-60).
    expect(early).toMatch(/data-icon="upkeep"[\s\S]*?data-icon="sugar"/);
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

describe("les niveaux fermés, sous cadenas (ADR 0131, F-03, G-13, G-22)", () => {
  it("au palier des niveaux, le rang 2 acquis : les niveaux 3, 4 et 5, après les ouverts", () => {
    const html = panel(player(true));
    expect([...html.matchAll(/data-testid="troop-closed-(\d)"/g)].map((m) => m[1])).toEqual([
      "3",
      "4",
      "5",
    ]);
    expect(html.indexOf("troop-closed-3")).toBeGreaterThan(html.lastIndexOf("troop-row-"));
  });

  it("une silhouette fermée : un bouton éteint, sous un cadenas gravé, avec son niveau, sans nom (G-06)", () => {
    const html = panel(player(true));
    const closed = /data-testid="troop-closed-3"[^]*?<\/li>/.exec(html)?.[0] ?? "";
    expect(count(closed, /aria-disabled="true"/g)).toBe(4);
    expect(count(closed, /data-glyph="screen-lock"/g)).toBe(4);
    expect(closed).toContain('aria-label="Cellule fille fermée, niveau 3"');
    expect(count(closed, /data-testid="troop-rank">3</g)).toBe(4);
    for (const troop of TROOP_IDS.filter((id) => troopLook(id).rank === 3)) {
      expect(closed).not.toContain(`Attaque`);
      expect(html).not.toContain(`data-testid="troop-row-${troop}"`);
    }
  });

  it("ce qui manque se lit sans rien toucher : les organites à monter, puis la recherche au Réticulum", () => {
    const closed = /data-testid="troop-closed-3"[^]*?<\/li>/.exec(panel(player(true)))?.[0] ?? "";
    expect(closed).toContain('data-testid="missing-buildings"');
    expect(closed).toMatch(
      /data-testid="rank-path-3"[^]*?Cellules filles de niveau 3\s: recherche au Réticulum/,
    );
    expect(closed).toMatch(/aria-describedby="closed-why-3"/);
    expect(closed).toContain('id="closed-why-3"');
  });

  it("tous les niveaux acquis : plus de cadenas", () => {
    expect(panel({ ...player(true), troopRank: 5 })).not.toContain("troop-closed");
  });
});

describe("la barre du bas : un lot, son prix, « Naître × n » (ADR 0131)", () => {
  it("quatre lots, +1, +10, +100, Max ; celui choisi est pressé, le bouton dit combien", () => {
    const html = bar(player(true), "hunter", 10);
    expect(count(html, /data-testid="lot-(1|10|100|max)"/g)).toBe(4);
    expect(html).toMatch(/aria-pressed="true"[^>]*data-testid="lot-10"/);
    expect(html).toMatch(/data-testid="train-hunter">Naître × 10</);
    expect(html).toMatch(/aria-label="Le plus possible\u00A0: [\d\u202F\u00A0 ]+"/);
  });

  it("le prix et l'entretien sont ceux du lot choisi", () => {
    const one = bar(player(true), "hunter", 1);
    const hundred = bar(player(true), "hunter", 100);
    const sugar = (html: string): string =>
      /data-testid="troop-cost-sugar"[^>]*>[^]*?<\/svg>([^<]+)</.exec(html)?.[1] ?? "";
    expect(Number(sugar(hundred).replace(/\D/g, ""))).toBe(
      100 * Number(sugar(one).replace(/\D/g, "")),
    );
  });

  it("trop pauvre pour le lot : « Naître » éteint, et ce qui manque dit juste dessous", () => {
    const html = bar(player(false), "hunter", 10);
    expect(html).toMatch(/disabled=""[^>]*data-testid="train-hunter"/);
    expect(html).toMatch(/data-testid="train-hunter"[^]*?data-testid="missing-brief"/);
    expect(html).toContain('data-missing=""');
  });

  it("« Max » sans rien en poche : une seule, et ce qui manque est dit", () => {
    const html = bar(player(false), "hunter", "max");
    expect(html).toMatch(/data-testid="train-hunter">Naître × 1</);
    expect(html).toContain('data-testid="missing-brief"');
  });

  it("la proie qu'elle frappe plus fort se dit dans la barre, tirée de l'équilibrage", () => {
    const times = String(BALANCE.hunt.strongMultiplier);
    expect(bar(player(true), "hunter")).toMatch(
      new RegExp(
        `data-testid="troop-strong-hunter"[^]*?×${times} contre les (amibes|proies molles)`,
      ),
    );
    expect(bar(player(true), "carrier")).not.toContain("troop-strong");
  });
});

describe("la file des naissances (ADR 0096)", () => {
  it("une naissance en cours n'éteint pas « Naître »", () => {
    const html = panel(ordered(player(true), [hunters(3)]));
    expect(html).not.toMatch(/disabled=""[^>]*data-testid="train-hunter"/);
    expect(html).toContain('data-testid="training"');
    expect(html).toContain("en cours");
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
    expect(count(html, /fin \d{2}:\d{2}/g)).toBe(3);
  });

  it("une file pleine le dit sous « Naître » ; seul le dernier lot peut encore grossir", () => {
    let state = ordered(player(true), [hunters(1)]);
    const sorts = ["swift", "armored"] as const;
    for (let index = 0; index < BALANCE.training.queueSize; index++) {
      state = ordered(state, [
        { type: "trainTroop", troop: sorts[index % 2] ?? "swift", count: 1 },
      ]);
    }
    const last = state.trainingQueue.at(-1)?.troop ?? "swift";
    expect(panel(state)).toContain('data-testid="births-full"');
    const full = bar(state, "hunter");
    expect(full).toMatch(/disabled=""[^>]*data-testid="train-hunter"/);
    expect(full).toMatch(/data-testid="train-hunter"[^]*?data-testid="troop-bar-full"/);
    expect(bar(state, last)).not.toMatch(/disabled=""[^>]*data-testid="train-/);
  });
});

describe("ce qu'un lot ajoute à l'entretien, dans la barre (ADR 0103)", () => {
  it("l'icône de l'entretien, celle du sucre et « +… / h » (G-60) ; sans famine quand la production suit", () => {
    const fed = player(true);
    const state = { ...fed, organelles: { ...fed.organelles, mitochondrion: 5 } };
    const html = bar(state, "hunter");
    expect(html).toMatch(
      /data-testid="troop-upkeep"><svg[^>]*data-icon="upkeep"[\s\S]*?<strong><svg[\s\S]*?<\/svg>\+\d+\u00A0\/\u00A0h<\/strong><\/span>/,
    );
    // Le mot est dit aux lecteurs d'écran, plus montré.
    expect(html).toMatch(
      /aria-label="Entretien\u00A0: \+\d+\u00A0\/\u00A0h" data-testid="troop-upkeep"/,
    );
    expect(html).not.toContain("troop-outruns");
  });

  it("un lot que la production ne nourrirait plus : la barre dit que la famine en tuera", () => {
    const html = bar(player(true), "hunter", 100);
    expect(html).toContain(
      '<p class="troop-bar-outruns" data-testid="troop-outruns">La production ne suivra plus\u00A0: sans récolte, la famine en tuera.</p>',
    );
  });
});
