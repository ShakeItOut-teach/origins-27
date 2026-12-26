import {
  MICRO,
  applyOrder,
  birthUpkeep,
  closedRanks,
  createPlayer,
  maxTrainable,
  troopForce,
} from "@o27/core";
import type { ClosedRank, PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { armyLines } from "../game/army";
import type { Asked } from "../game/centrosomeView";
import { AS_OFFERED } from "../game/centrosomeView";
import { birthLines } from "../game/centrosome";
import { formatCount, formatPerHour } from "../game/text";
import type { Lang } from "../game/text";
import { BirthList, BirthQueue } from "./BirthQueue";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { CentrosomePanel } from "./CentrosomePanel";
import { heldLegend } from "./legend.fixture";
import { LevelPick } from "./LevelPick";
import { TroopStage } from "./TroopStage";
import { TroopTray } from "./TroopTray";

const T0 = 1_800_000_000_000;
const nothing = (): void => undefined;

function player(rich: boolean, tier = 8): PlayerState {
  const base = createPlayer(7, T0, T0, { worldSeed: 27, slot: 4 });
  const amount = (rich ? 100_000 : 0) * MICRO;
  return {
    ...base,
    tier,
    organelles: { ...base.organelles, mitochondrion: 9, nursery: 3 },
    resources: { sugar: amount, bricks: amount, proteins: amount },
    troopRank: tier >= 8 ? 2 : 1,
  };
}

const panel = (
  state: PlayerState,
  open = false,
  notes: string | null = null,
  lang: Lang = "fr",
): string =>
  renderToStaticMarkup(
    createElement(CentrosomePanel, {
      state,
      legend: heldLegend(open),
      lang,
      onOrder: nothing,
      onResearch: nothing,
      onOpen: nothing,
      onGo: nothing,
      notes,
      children: "chantier en cours",
    }),
  );
const typed = (n: number): Asked => ({ count: n, by: "typed" });
const bar = (
  state: PlayerState,
  troop: TroopId,
  asked: Asked = typed(1),
  closed: ClosedRank | null = null,
): string =>
  renderToStaticMarkup(
    createElement(TroopTray, {
      ...{ state, troop, asked, closed },
      lang: "fr",
      fieldRef: { current: null },
      onAsked: nothing,
      onLaunch: nothing,
      onOpen: nothing,
      onGo: nothing,
      onResearch: nothing,
    }),
  );
const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

function ordered(state: PlayerState, orders: readonly Order[]): PlayerState {
  return orders.reduce((current, order) => {
    const result = applyOrder(current, order, current.now);
    if (!result.ok) throw new Error(result.error);
    return result.state;
  }, state);
}

const hunters = (n: number): Order => ({ type: "trainTroop", troop: "hunter", count: n });

const button = (html: string, id: string): string =>
  new RegExp(`<button[^>]*data-testid="${id}"[^]*?</button>`).exec(html)?.[0] ?? "";
const picks = (html: string): (string | undefined)[] =>
  [...html.matchAll(/data-testid="troop-(?:pick|role)-([a-z]+)"/g)].map((m) => m[1]);
const stage = (html: string): string =>
  /<section[^>]*data-testid="troop-stage"[^]*?<\/section>/.exec(html)?.[0] ?? "";
const withTroops = (state: PlayerState, troops: Partial<PlayerState["troops"]>): PlayerState => ({
  ...state,
  troops: { ...state.troops, ...troops },
});

describe("la grande troupe, choisie par son rôle puis son niveau (ADR 0196)", () => {
  const state = withTroops(player(true), { toxic: 12, guardian: 1200, hunter: 300 });

  it("la troupe en grand : son nom, combien on en a, son attaque, sa défense, sa proie", () => {
    const seen = stage(panel(withTroops(state, { toxic: 1212 })));
    expect(seen).toContain('data-troop-glyph="toxic"');
    expect(seen).toContain(`aria-label="Vous en avez\u00A0: ${formatCount(1212, "fr")}"`);
    expect(seen).toContain(`aria-label="Attaque\u00A0: ${String(BALANCE.troops.toxic.power)}"`);
    expect(seen).toMatch(/aria-label="Défense\u00A0: \d+"/);
    const times = String(BALANCE.hunt.strongMultiplier);
    expect(seen).toMatch(
      new RegExp(`data-testid="troop-strong-toxic"[^]*?</svg>×${times} contre `),
    );
  });

  it("les rôles, puis les niveaux du rôle choisi, chacun avec son nombre", () => {
    const html = panel(state);
    expect(picks(html)).toEqual([
      ...["frappe", "defend", "file", "porte"],
      ...["hunter", "toxic", "rotifer", "chaetognath", "eurypterid"],
    ]);
    expect(button(html, "troop-role-frappe")).toContain('aria-label="Vous en avez\u00A0: 312"');
    expect(button(html, "troop-role-frappe")).toContain(">Attaque<");
    expect(button(html, "troop-pick-hunter")).toMatch(/aria-label="Niveau 1"[^]*?>300</);
    expect(button(html, "troop-pick-toxic")).toMatch(/aria-label="Niveau 2"[^]*?>12</);
  });

  it("un nombre de cinq signes et plus s'écrit plus petit dans la case de son rôle, pour y tenir", () => {
    const long = (hunter: number): boolean =>
      button(panel(withTroops(player(true), { hunter })), "troop-role-frappe").includes(
        "data-long",
      );
    expect([9_999, 12_345, 1_234_567].map(long)).toEqual([true, true, false]);
  });

  it("une seule silhouette nage à l'écran (G-54)", () => {
    const html = panel(state);
    expect(count(html, /is-swim/g)).toBe(1);
    expect(stage(html)).toContain("is-swim");
  });

  it("les anciennes restent à un toucher, sans repli ni mot « Anciennes »", () => {
    const html = panel(state);
    expect(button(html, "troop-pick-hunter")).not.toContain("disabled");
    expect(html).not.toMatch(/Anciennes|Fermées|old-fold|closed-fold/);
  });

  it("un rôle et un niveau choisis, et une seule troupe à faire naître", () => {
    const html = panel(state);
    expect(count(html, /aria-pressed="true"/g)).toBe(2);
    expect(button(html, "troop-role-frappe")).toContain('aria-pressed="true"');
    expect(button(html, "troop-pick-toxic")).toContain('aria-pressed="true"');
    expect(count(html, /data-testid="train-/g)).toBe(1);
    expect(html).toContain('data-testid="train-toxic"');
  });

  it("une branche prise ajoute une cinquième case, et les cases se resserrent", () => {
    const paths = { ...state.paths, breath: { path: "chemosynthesis", at: T0 } } as const;
    const html = panel({ ...state, paths });
    expect(button(html, "troop-role-branche")).toContain(">Branche<");
    expect(html).toContain('data-many=""');
    expect(panel(state)).not.toMatch(/data-many|role-branche/);
  });

  it("choisir pendant qu'on tape garde le clavier ouvert", () => {
    const pressed = vi.fn();
    const [line] = armyLines(state);
    const level = line?.levels[0];
    if (level === undefined) throw new Error("aucun niveau");
    const said = "centro.voice.owned";
    const drawn = LevelPick({ lang: "fr", level, said, column: 1, picked: false, onPick: nothing });
    const { onMouseDown } = drawn.props as { onMouseDown?: (event: unknown) => void };
    const ownerDocument = { activeElement: { tagName: "INPUT" } };
    onMouseDown?.({ preventDefault: pressed, currentTarget: { ownerDocument } });
    expect(pressed).toHaveBeenCalledOnce();
  });

  it("dès le palier des cellules filles : les rôles, et les niveaux 2 à 5 sous un cadenas (ADR 0200)", () => {
    const html = panel(player(true, 4));
    expect(picks(html)).toEqual([
      ...["frappe", "defend", "file", "porte"],
      ...["hunter", "toxic", "rotifer", "chaetognath", "eurypterid"],
    ]);
    expect(stage(html)).toContain(">Phagocyte<");
    expect(button(html, "troop-pick-hunter")).not.toContain('data-icon="lock"');
    for (const troop of ["toxic", "rotifer", "chaetognath", "eurypterid"])
      expect(button(html, `troop-pick-${troop}`)).toContain('data-icon="lock"');
  });

  it("chaque signe a son nom pour le lecteur d'écran, et aucun trou ne reste", () => {
    const html = panel(ordered(state, [hunters(3)]));
    expect(html).not.toMatch(/\{[a-z]\}/);
    for (const tag of html.match(/<(span|p)[^>]*aria-label=[^>]*>/g) ?? [])
      expect(tag).toMatch(/role="(img|group)"/);
  });
});

describe("rien en avance (F-03)", () => {
  it("avant les rivaux : pas de défense, ni son mot, aide fermée ou ouverte", () => {
    const early = withTroops(player(true, 4), { hunter: 3 });
    for (const open of [false, true]) {
      expect(panel(early, open)).not.toMatch(/défense/i);
      expect(panel(early, open, null, "en")).not.toMatch(/defence/i);
    }
    expect(button(panel(early), "troop-role-defend")).toContain(">Blindage<");
    expect(button(panel(early, false, null, "en"), "troop-role-defend")).toContain(">Armour<");
  });

  it("les rivaux ouverts : la défense", () => {
    const html = panel(withTroops(player(true, 5), { hunter: 3 }));
    expect(stage(html)).toContain('aria-label="Défense');
    expect(button(html, "troop-role-defend")).toContain(">Défense<");
  });
});

describe("les totaux de l'armée, derrière le « ? » (ADR 0196)", () => {
  const state = ordered(withTroops(player(true), { hunter: 7 }), [hunters(3)]);

  it("le nombre, l'attaque, la défense et l'entretien de toutes, comptés par le moteur", () => {
    const force = troopForce(state);
    const html = panel(state, true);
    for (const said of [
      `Cellules filles\u00A0: ${formatCount(force.count, "fr")}`,
      `Attaque de toutes\u00A0: ${formatCount(force.attack, "fr")}`,
      `Défense de toutes\u00A0: ${formatCount(force.defense, "fr")}`,
      `Entretien\u00A0: −${formatPerHour(birthUpkeep(state, null, 0).perHour, "fr")}\u00A0/\u00A0h`,
    ])
      expect(html).toContain(`aria-label="${said}"`);
  });

  it("l'aide prend la place de la troupe ; le panneau du bas reste, sans second « ? »", () => {
    const html = panel(state, true);
    expect(html).toContain('data-testid="centro-help"');
    expect(html).not.toContain('data-testid="troop-stage"');
    expect(html).toContain('data-testid="troop-tray"');
    expect(html).not.toContain('data-testid="legend-open"');
  });

  it("la famine que montre le panneau est nommée dans l'aide", () => {
    const calm = withTroops(player(true), { hunter: 1 });
    expect(help(calm)).not.toContain("centro-help-short");
    expect(help(calm, { short: true })).toContain("centro-help-short");
    expect(help(withTroops(calm, { hunter: 9_000 }))).toContain("centro-help-short");
    expect(panel(player(true), true)).toContain("centro-help-short");
  });

  it("fermée, ni l'aide ni les totaux", () => {
    expect(panel(state)).not.toMatch(/centro-help|troops-summary/);
  });
});

const help = (state: PlayerState, more: { picked?: TroopId; short?: boolean } = {}) =>
  renderToStaticMarkup(
    createElement(CentrosomeHelp, {
      ...{ state, lang: "fr", legend: heldLegend(true) },
      picked: more.picked ?? null,
      drawn: "hunter",
      short: more.short ?? false,
    }),
  );

describe("l'aide « ? » ne parle que de ce qui est ouvert (F-03)", () => {
  it("chaque signe, avec sa phrase ; le cadenas seulement quand un niveau est fermé", () => {
    const early = help(player(true, 4));
    expect(early).toContain('data-glyph="stat-attack"');
    expect(early).toMatch(/data-testid="centro-help-upkeep"[^]*?data-icon="upkeep"/);
    expect(early).not.toContain("centro-help-defense");
    expect(help({ ...player(true, 4), troopRank: 5 })).not.toContain("centro-help-closed");
    const html = help(player(true));
    expect(html).toContain('data-testid="centro-help-closed"');
    expect(html).toContain("Réticulum");
    expect(html).toMatch(/data-testid="centro-help-closed"[^]*?data-icon="lock"/);
  });
});

describe("un niveau fermé (F-03, G-13, G-22)", () => {
  const level = (state: PlayerState, troop: TroopId, rank: number): string => {
    const closed = closedRanks(state).find((one) => one.rank === rank);
    const line = armyLines(state).flatMap(({ levels }) => levels);
    const seen = line.find((one) => one.troop === troop);
    if (closed === undefined || seen === undefined) throw new Error("niveau ouvert");
    return (
      renderToStaticMarkup(createElement(TroopStage, { state, lang: "fr", level: seen, closed })) +
      bar(state, troop, AS_OFFERED, closed)
    );
  };

  it("un niveau fermé touché sonne `refuse`", () => {
    const html = panel(player(true));
    const three = button(html, "troop-pick-rotifer");
    expect(three).toContain('aria-disabled="true"');
    expect(three).not.toContain('disabled=""');
    expect(button(html, "troop-pick-toxic")).not.toContain("disabled");
  });

  it("un rôle encore fermé porte un cadenas, immobile, et sonne `refuse`", () => {
    const html = panel({ ...player(true), troopRank: 1 });
    const role = button(html, "troop-role-porte");
    expect(role).toContain('data-icon="lock"');
    expect(role).toContain('aria-label="Cellule fille fermée, niveau 2"');
    expect(role).toContain(">Transport<");
    expect(role).toContain('aria-disabled="true"');
    expect(role).not.toMatch(/Vous en avez|is-calm|is-swim/);
    expect(button(html, "troop-role-frappe")).not.toMatch(/disabled|data-icon="lock"/);
  });

  it("un cadenas à la place du nombre, et un toucher pour le voir", () => {
    const three = button(panel(player(true)), "troop-pick-rotifer");
    expect(three).toContain('data-icon="lock"');
    expect(three).toContain('aria-label="Cellule fille fermée, niveau 3"');
    expect(three).not.toContain("Vous en avez");
  });

  it("choisi : sa silhouette sous un cadenas, son niveau, ce qui manque ; ni nom ni force", () => {
    const html = level(player(true), "rotifer", 3);
    expect(stage(html)).toContain('data-icon="lock"');
    expect(html).not.toContain('data-glyph="screen-lock"');
    expect(html).toContain(">Niveau 3<");
    expect(stage(html)).toMatch(/Il vous manque\u00A0: \S/);
    expect(stage(html)).toContain('aria-label="Cellule fille fermée, niveau 3"');
    expect(html).toContain('role="group" aria-label="Cellule fille fermée, niveau 3"');
    expect(html).not.toMatch(/Attaque|Rotifère|troop-cost|tray-hunger|troop-time/);
  });

  it("l'aide dit la part des réserves que le nombre proposé garde, tirée de l'équilibrage", () => {
    const kept = 100 - BALANCE.training.maxSpendPercent;
    expect(help(player(true))).toContain(`garde ${String(kept)}\u00A0% de vos réserves`);
    expect(help(player(true))).not.toMatch(/dixième|\{[a-z]\}/);
  });

  it("chaque organite qui manque est un lien vers sa fiche", () => {
    const state = player(true);
    const closed = closedRanks(state).find(({ rank }) => rank === 5);
    const [first, second] = closed?.missing ?? [];
    if (first === undefined || second === undefined) throw new Error("rien ne manque");
    const seen = stage(level(state, "eurypterid", 5));
    for (const { organelle } of [first, second])
      expect(button(seen, `need-${organelle}`)).toMatch(/^<button type="button"/);
    expect(count(seen, /data-testid="need-/g)).toBe(2);
    expect(seen).toMatch(/et (?:un autre|\d+ autres)/);
  });

  it("l'aide d'un niveau fermé ne dit rien de lui, et chaque ligne garde son dessin", () => {
    const state = player(true);
    const closed = help(state, { picked: "nautiloid" });
    expect(help(state, { picked: "carrier" })).toContain("centro-help-role");
    expect(closed).not.toMatch(/centro-help-(?:role|sheet-proteins)/);
    expect(help(state, { picked: "toxic" })).toContain("centro-help-sheet-proteins");
    expect(count(closed, /data-testid="centro-help-/g)).toBeGreaterThan(8);
    expect(closed).not.toContain("<dt></dt>");
  });

  it("le chemin vers le Réticulum prend la place du curseur ; « Naître » est éteint et dit pourquoi", () => {
    const html = level(player(true), "rotifer", 3);
    expect(html).toMatch(
      /data-testid="rank-path-3"[^]*?Cellules filles de niveau 3\s: recherche au Réticulum/,
    );
    expect(html).not.toContain("slider-range");
    const go = button(html, "train-rotifer");
    expect(go).toContain('disabled=""');
    expect(go).toContain("Naître × 1<");
  });

  it("éteint, « Naître » est décrit par le chemin et par l'organite encore fermé", () => {
    const html = level(player(true, 4), "rotifer", 3);
    for (const id of ["train-rotifer", "troop-one-rotifer"]) {
      const said = /aria-describedby="([^"]+)"/.exec(button(html, id))?.[1] ?? "";
      const [path = "absent", wait = "absent"] = said.split(" ");
      expect(html, id).toMatch(
        new RegExp(`<div[^>]* id="${path}"[^>]*>(?:(?!</div>)[^])*rank-path-3`),
      );
      expect(html, id).toMatch(
        new RegExp(`<div[^>]* id="${wait}"[^>]*><p[^>]*>Pas avant le jour 2 et une chasse gagnée`),
      );
    }
  });

  it("un organite encore fermé : sa phrase dans le panneau, jamais son nom (F-03)", () => {
    const early = level(player(true, 4), "chaetognath", 4);
    expect(early.slice(early.indexOf('data-testid="troop-tray"'))).toContain(
      ">Pas avant le jour 2 et une chasse gagnée.<",
    );
    expect(early).not.toMatch(/Paroi|Récepteurs|need-(?:wall|receptor)/);
    for (const tier of [5, 8]) {
      const html = level(player(true, tier), "chaetognath", 4);
      expect(html, String(tier)).not.toMatch(/Pas avant|Jonctions|need-junctions/);
      expect(html, String(tier)).toContain('data-testid="rank-path-');
    }
  });

  it("tous les niveaux acquis : plus de cadenas", () => {
    expect(panel({ ...player(true), troopRank: 5 })).not.toContain('data-icon="lock"');
  });
});

describe("le panneau du bas : la cellule choisie, son nombre, son prix, « Naître × n »", () => {
  it("un champ à chiffres, un curseur jusqu'au plus grand nombre, « +1 » ; ni « Max », ni +10, ni +100", () => {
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
    expect(html).not.toMatch(/Max|\+10/);
    expect(button(html, "troop-one-hunter")).toMatch(/aria-label="Naître × 1"[^>]*>\+1</);
    expect(button(html, "train-hunter")).toContain(">Naître × 37<");
  });

  it("un grand nombre s'abrège sur « Naître » et se dit en entier, la durée avec lui", () => {
    const amount = 100_000_000 * MICRO;
    const state = {
      ...player(true),
      resources: { sugar: amount, bricks: amount, proteins: amount },
    };
    const go = button(bar(state, "hunter", typed(12_345)), "train-hunter");
    expect(go).toMatch(/role="img" aria-label="Naître × 12\s345">Naître × 12,3k</u);
    expect(go).toContain('data-testid="troop-time"');
    expect(go.slice(0, go.indexOf(">"))).not.toContain("aria-label");
  });

  it("à l'ouverture, le nombre proposé est déjà le plus grand", () => {
    const state = player(true);
    const most = String(maxTrainable(state, "hunter"));
    expect(bar(state, "hunter", AS_OFFERED)).toContain(`value="${most}"`);
    expect(panel({ ...state, tier: 4, troopRank: 1 })).toContain(`value="${most}"`);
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
      /aria-label="Durée\u00A0: ([^"]+)"/.exec(bar(state, "hunter", typed(n)))?.[1] ?? "";
    expect(said(37)).not.toBe(said(1));
    expect(birthLines(ordered(state, [hunters(37)]), "fr")[0]?.holes.d).toBe(said(37));
  });

  it("derrière une file, le bouton dit la durée du lot, pas le moment où il naît", () => {
    const alone = /aria-label="Durée\u00A0: ([^"]+)"/;
    const state = player(true);
    const [before, behind] = [state, ordered(state, [hunters(60)])].map(
      (now) => alone.exec(bar(now, "hunter", typed(5)))?.[1],
    );
    expect(before).toMatch(/\d/);
    expect(behind).toBe(before);
    expect(birthLines(ordered(state, [hunters(60)]), "fr")[0]?.holes.d).not.toBe(before);
  });

  it("un nombre payable au-delà du nombre proposé n'est pas réécrit", () => {
    const price = BALANCE.troops.hunter.cost.sugar;
    const sugar = 10 * price * MICRO;
    const state = { ...player(true), resources: { ...player(true).resources, sugar } };
    const html = bar(state, "hunter", typed(10));
    expect(html).toContain(">Naître × 10<");
    expect(html).toContain('max="9"');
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
    for (const id of ["train-hunter", "troop-one-hunter"])
      expect(button(html, id), id).toContain('disabled=""');
    expect(html).toMatch(/data-testid="birth-missing"[^]*?data-testid="missing-sugar"/);
    expect(html).toContain('data-missing=""');
    expect(html).not.toContain("slider-range");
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

  it("la durée est dans le bouton, le prix et la faim ajoutée au-dessus", () => {
    const html = bar(player(true), "hunter", typed(5));
    expect(button(html, "train-hunter")).toContain('data-testid="troop-time"');
    expect(html).toMatch(
      /data-testid="troop-cost-sugar"[^]*?data-testid="tray-hunger"[^]*?\+\d+\u00A0\/\u00A0h</,
    );
    expect(html).toMatch(/data-testid="tray-hunger"[^]*?data-icon="upkeep"/);
    const all = bar(withTroops(player(true), { hunter: 9_000 }), "hunter", typed(5));
    expect(all).toMatch(/data-testid="tray-hunger"[^]*?data-icon="famine"/);
  });

  it("le rôle et l'organite ne s'expliquent que dans l'aide « ? »", () => {
    expect(bar(player(true), "carrier")).not.toContain("Porte six fois");
    expect(help(player(true), { picked: "carrier" })).toMatch(
      /data-testid="centro-help-role"[^]*?Porte six fois plus de butin/,
    );
    expect(help(player(true))).toMatch(/data-testid="centro-help-nursery"[^]*?<dd>[^<]{10,}/);
  });
});

describe("la raison du bouton de niveau éteint (ADR 0195)", () => {
  it("est sous la tête, avant la vue, qui garde le chantier ; l'aide ouverte ne la cache pas", () => {
    const html = panel(player(true), false, "la file est pleine");
    const why = html.indexOf("la file est pleine");
    expect(why).toBeGreaterThan(-1);
    expect(why).toBeLessThan(html.indexOf('data-testid="troops-view"'));
    expect(html.indexOf("chantier en cours")).toBeGreaterThan(
      html.indexOf('data-testid="troops-view"'),
    );
    expect(panel(player(true), true, "la file est pleine")).toContain("la file est pleine");
    expect(panel(player(true))).toMatch(/data-testid="troops-why"><\/div>/);
  });
});

describe("« Annuler » (propriétaire, 25/12/2026)", () => {
  it("marque juste son mot, et l'aide n'en dit rien", () => {
    const born = ordered(player(true), [hunters(3)]);
    expect(button(panel(born), "undo-training")).toMatch(/>Annuler<\/button>$/);
    expect(panel(born, true)).not.toMatch(/annuler|\brend\b/i);
  });
});

describe("la file des naissances (ADR 0096)", () => {
  const line = (state: PlayerState, open = false, lang: "fr" | "en" = "fr"): string =>
    renderToStaticMarkup(
      createElement(BirthQueue, { state, lang, open, onOpen: nothing, onOrder: nothing }),
    );
  const list = (state: PlayerState): string =>
    renderToStaticMarkup(createElement(BirthList, { state, lang: "fr" }));

  it("la troupe et son niveau disent aussitôt combien vont naître, sans les compter parmi celles qu'on a", () => {
    const html = panel(
      ordered(withTroops(player(true), { toxic: 9 }), [
        { type: "trainTroop", troop: "toxic", count: 21 },
      ]),
    );
    for (const seen of [stage(html), button(html, "troop-pick-toxic")])
      expect(seen).toMatch(
        /Vous en avez\u00A0: 9"[^]*?aria-label="Vont naître\u00A0: 21"[^]*?\+21</,
      );
    expect(button(html, "troop-pick-hunter")).not.toContain("Vont naître");
  });

  it("un grand nombre à naître s'abrège sous la troupe, se réduit à « + » à côté du niveau, et se dit en entier", () => {
    const html = panel({
      ...player(true),
      training: { troop: "toxic", remaining: 12_345, nextAt: T0 + 1000 },
    });
    expect(stage(html)).toMatch(/aria-label="Vont naître\u00A0: 12\s345"[^>]*>\+12,3k</u);
    expect(button(html, "troop-pick-toxic")).toMatch(
      /aria-label="Vont naître\u00A0: 12\s345"[^>]*>\+</u,
    );
  });

  it("une ligne : les lots, puis le temps qui reste ; dépliée, elle désigne la liste", () => {
    const state = ordered(player(true), [
      hunters(3),
      { type: "trainTroop", troop: "swift", count: 1 },
    ]);
    const later = { ...state, now: T0 + 1 };
    const closed = line({ ...later, undo: null });
    expect(closed).toContain('aria-expanded="false"');
    expect(closed).not.toContain("aria-controls");
    expect(count(closed, /aria-label="[^"]+ × \d+, /g)).toBe(2);
    const [first, last] = birthLines(later, "fr").map(({ holes }) => holes.d);
    expect(first).not.toBe(last);
    expect(closed).toMatch(new RegExp(`data-icon="time"[^]*?</svg>${String(last)}</span>`));
    expect(line(state, true)).toContain('aria-controls="births-list"');
    expect(list(state)).toContain('id="births-list"');
  });

  it("pendant qu'on peut annuler, la ligne commence par le lot qu'« Annuler » retire", () => {
    const state = ordered(player(true), [
      hunters(3),
      { type: "trainTroop", troop: "swift", count: 1 },
      { type: "trainTroop", troop: "armored", count: 2 },
    ]);
    const sorts = (html: string): (string | undefined)[] =>
      [...html.matchAll(/data-troop-glyph="([a-z]+)"/g)].map((m) => m[1]);
    expect(line(state)).toContain('data-testid="undo-training"');
    expect(sorts(line(state))).toEqual(["armored", "hunter", "swift"]);
    expect(sorts(line({ ...state, undo: null }))).toEqual(["hunter", "swift", "armored"]);
    expect(sorts(list(state))).toEqual(["hunter", "swift", "armored"]);
  });

  it("le compte d'un lot s'écrit pareil en français et en anglais", () => {
    for (const lang of ["fr", "en"] as const)
      expect(line(ordered(player(true), [hunters(3)]), false, lang)).toContain("×\u00A03</span>");
  });

  it("rien ne naît : la place de la file reste, vide", () => {
    expect(line(player(true))).toMatch(/^<div[^>]*><\/div>$/);
  });

  it("une naissance en cours n'éteint pas « Naître »", () => {
    const html = panel(ordered(player(true), [hunters(3)]));
    expect(button(html, "train-toxic")).toContain("Naître");
    expect(button(html, "train-toxic")).not.toContain("disabled");
    expect(html).toContain('data-testid="training"');
    expect(list(ordered(player(true), [hunters(3)]))).toMatch(
      /aria-current="true"[^>]*data-testid="birth-0"/,
    );
  });

  it("chaque lot a sa ligne, dans l'ordre, avec le temps qui reste et l'heure de fin", () => {
    const queued = ordered(player(true), [
      hunters(2),
      { type: "trainTroop", troop: "swift", count: 1 },
      hunters(4),
    ]);
    const html = list(queued);
    expect(count(html, /data-testid="birth-\d"/g)).toBe(3);
    expect(html).toMatch(
      /data-testid="birth-0"[^]*?× 2[^]*?data-testid="birth-1"[^]*?× 1[^]*?data-testid="birth-2"[^]*?× 4/,
    );
    expect(count(html, /· fin\u00A0\d{2}:\d{2}/g)).toBe(3);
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
    expect(button(full, "train-hunter")).toContain('disabled=""');
    expect(full).toContain('data-testid="birth-full"');
    expect(full).not.toContain("slider-range");
    expect(button(bar(state, last), `train-${last}`)).not.toContain("disabled");
  });
});
