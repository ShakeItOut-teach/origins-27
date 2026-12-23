import {
  MICRO,
  applyOrder,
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
import { formatCount } from "../game/text";
import { ArmyFolds } from "./ArmyFolds";
import { CentrosomeHelp } from "./CentrosomeHelp";
import { CentrosomePanel } from "./CentrosomePanel";
import { ClosedLevel } from "./ClosedLevel";
import { TroopBar } from "./TroopBar";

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
    createElement(CentrosomePanel, {
      state,
      lang: "fr",
      onOrder: nothing,
      onResearch: nothing,
      onOpenStore: nothing,
    }),
  );
const typed = (text: string): Asked => ({ text, by: "typed" });
const bar = (state: PlayerState, troop: TroopId, asked: Asked = typed("1")): string =>
  renderToStaticMarkup(
    createElement(TroopBar, {
      ...{ state, troop, asked },
      lang: "fr",
      fieldRef: { current: null },
      onAsked: nothing,
      onLaunch: nothing,
      onOpenStore: nothing,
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

  it("chaque case : la silhouette, combien on en a, l'attaque et la défense, dites au lecteur d'écran", () => {
    const html = panel(state);
    const one = tile(html, "guardian");
    expect(one).toContain(`Vous en avez\u00A0: ${formatCount(1200, "fr")}`);
    expect(one).toContain(`aria-label="Attaque\u00A0: ${String(BALANCE.troops.guardian.power)}"`);
    expect(one).toMatch(/aria-label="Défense\u00A0: \d+"/);
    expect(one).toMatch(/aria-label="(Macrophage|Gardienne)"/);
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
    expect(old).toContain(">Vos anciennes cellules filles<");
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
    expect(old).not.toContain('data-glyph="stat-owned"');
    expect(old).not.toMatch(/[>\s]0["<]/);
  });

  it("un repli porte son propre dessin, pas celui d'« aller » (G-04)", () => {
    const html = panel(state);
    for (const id of ["old-fold", "closed-fold"]) {
      expect(fold(html, id)).toContain('data-icon="fold"');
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
    expect(html).toContain('data-testid="legend-open"');
    expect(shownTiles(html)).toEqual(["hunter", "armored", "swift"]);
    expect(html).toMatch(/data-testid="train-hunter">Naître × 1</);
    expect(html.replace(/<[^>]*>/g, " ")).not.toMatch(/(^|\s)0(\s|$)/);
  });
});

describe("rien en avance (F-03)", () => {
  it("avant les rivaux : ni défense sur les lignes, ni en tête ; ni niveau fermé", () => {
    const html = panel(withTroops(player(true, 4), { hunter: 3 }));
    expect(html).not.toContain("Défense");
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
    expect(html).toMatch(/aria-label="Entretien\u00A0: [^"]*\/ h"/);
  });

  it("un « ? » en tête, qui ouvre l'aide des signes", () => {
    const html = panel(player(true));
    expect(html).toMatch(
      /aria-label="Que disent ces signes\u00A0\?"[^>]*aria-expanded="false"[^>]*data-testid="legend-open"/,
    );
  });

  it("fermée, l'aide n'est pas rendue", () => {
    expect(panel(player(true))).not.toContain("centro-help");
  });
});

const help = (state: PlayerState, more: { picked?: TroopId; old?: readonly TroopId[] } = {}) =>
  renderToStaticMarkup(
    createElement(CentrosomeHelp, {
      state,
      lang: "fr",
      picked: more.picked ?? null,
      old: more.old ?? [],
      legend: {
        ...{ open: true, id: "aide", button: { current: null }, panel: { current: null } },
        toggle: nothing,
      },
    }),
  );

describe("l'aide « ? » ne parle que de ce qui est ouvert (F-03)", () => {
  it("l'aide montre une ancienne, avec son niveau", () => {
    const old = /data-testid="centro-help-old"[^]*?<\/dt>/;
    const sign = old.exec(help(player(true), { old: ["hunter"] }))?.[0] ?? "";
    expect(sign).toContain('data-troop-glyph="hunter"');
    expect(sign).toContain('data-testid="troop-rank">1<');
    expect(help(player(true))).not.toMatch(old);
  });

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

describe("les niveaux fermés, rangés sous un cadenas (F-03, G-13, G-22)", () => {
  const closed = (state: PlayerState): string =>
    closedRanks(state)
      .map((level) =>
        renderToStaticMarkup(
          createElement(ClosedLevel, {
            level,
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
    expect(locked).toContain('data-glyph="screen-lock"');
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

describe("la barre du bas : le nombre qu'on tape, son prix, « Naître × n »", () => {
  it("un champ de texte à chiffres, « +1 » et « Max » ; plus de +10 ni de +100", () => {
    const state = player(true);
    const html = bar(state, "hunter", typed("37"));
    const field = /<input[^>]*data-testid="birth-count"[^>]*>/.exec(html)?.[0] ?? "";
    expect(field).toContain('inputMode="numeric"');
    expect(field).toContain('value="37"');
    expect(field).toContain('aria-label="Combien en faire naître"');
    expect(html).toMatch(/data-testid="count-one">\+1</);
    expect(html).toContain(`>Max ${formatCount(maxTrainable(state, "hunter"), "fr")}<`);
    expect(html).not.toMatch(/\+10|\+100/);
    expect(html).toMatch(/data-testid="train-hunter">Naître × 37</);
  });

  it("le prix et l'entretien sont ceux du nombre tapé", () => {
    const sugar = (html: string): string =>
      /data-testid="troop-cost-sugar"[^>]*>[^]*?<\/svg>([^<]+)</.exec(html)?.[1] ?? "";
    const [one, many] = ["1", "37"].map((text) =>
      Number(sugar(bar(player(true), "hunter", typed(text))).replace(/\D/g, "")),
    );
    expect(one).toBeGreaterThan(0);
    expect(many).toBe(37 * (one ?? 0));
  });

  it("le temps de naître est celui du nombre tapé", () => {
    const said = (html: string): string =>
      /aria-label="Naît en\u00A0: ([^"]+)"/.exec(html)?.[1] ?? "";
    const state = player(true);
    const [one, many] = ["1", "37"].map((text) => said(bar(state, "hunter", typed(text))));
    expect(one).not.toBe("");
    expect(many).not.toBe(one);
    expect(birthLines(ordered(state, [hunters(37)]), "fr")[0]?.holes.d).toBe(many);
    expect(said(bar(state, "hunter", typed("")))).toBe(one);
  });

  it("vide ou zéro : « Naître » éteint, et la barre dit quoi faire", () => {
    for (const text of ["", "0"]) {
      const html = bar(player(true), "hunter", typed(text));
      expect(html).toMatch(/disabled=""[^>]*data-testid="train-hunter">Naître</);
      expect(html).toMatch(/data-testid="count-none">Écrivez combien en faire naître\.</);
      expect(html).not.toContain("missing-hint");
    }
  });

  it("trop pauvre : « Naître » éteint, ce qui manque et comment l'avoir juste dessous ; pas de Max", () => {
    const html = bar(player(false), "hunter", typed("10"));
    expect(html).toMatch(/disabled=""[^>]*data-testid="train-hunter"/);
    expect(html).toMatch(/data-testid="train-hunter"[^]*?data-testid="missing-hint"/);
    expect(html).toContain('data-missing=""');
    expect(html).not.toContain("count-max");
  });

  it("au-delà de ce qu'on peut payer : le refus et « Max », sans promettre un plus grand nombre", () => {
    const html = bar(player(true), "hunter", typed("1000000"));
    expect(html).toMatch(/disabled=""[^>]*data-testid="train-hunter"/);
    expect(html).toContain('data-testid="missing-hint"');
    expect(html).toContain('data-testid="count-max"');
    expect(html).not.toContain("count-most");
    expect(html).not.toMatch(/Le plus possible|Au plus/);
    const most = formatCount(maxTrainable(player(true), "hunter"), "fr");
    expect(html).toContain(`aria-label="Max ${most}, en gardant une réserve si possible"`);
    expect(count(html, new RegExp(`>[^<]*${most}[^<]*<`, "g"))).toBe(1);
    expect(html).not.toContain("troop-outruns");
  });

  it("un prix plus grand que la réserve : la barre le dit et mène à la Vacuole", () => {
    const html = bar(player(true), "hunter", typed("1000000"));
    expect(html).toMatch(
      /data-testid="train-hunter"[^]*?data-testid="storage-hint"[^]*?data-testid="storage-hint-open"[^]*?data-testid="missing-hint"/,
    );
    expect(bar(player(false), "hunter", typed("1"))).not.toContain("storage-hint");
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

  it("le rôle ne s'écrit que dans l'aide « ? »", () => {
    expect(bar(player(true), "carrier")).not.toContain("Porte six fois");
    expect(help(player(true), { picked: "carrier" })).toMatch(
      /data-testid="centro-help-role"[^]*?Porte six fois plus de butin/,
    );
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

  it("une file pleine le dit sous « Naître » ; seul le dernier lot peut encore grossir", () => {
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
      /data-testid="troop-upkeep"><svg[^>]*data-icon="upkeep"[\s\S]*?<strong><svg[\s\S]*?<\/svg>\+\d+ \/ h<\/strong><\/span>/,
    );
    // Le mot est dit aux lecteurs d'écran, plus montré.
    expect(html).toMatch(/aria-label="Entretien\u00A0: \+\d+ \/ h" data-testid="troop-upkeep"/);
    expect(html).not.toContain("troop-outruns");
  });

  it("la famine se lit avant le bouton", () => {
    expect(bar(player(true), "hunter", typed("100"))).toMatch(
      /data-testid="troop-upkeep"[^]*?data-testid="troop-outruns"[^]*?data-testid="train-hunter"/,
    );
  });

  it("un lot que la production ne nourrirait plus : la barre dit que la famine en tuera", () => {
    const html = bar(player(true), "hunter", typed("100"));
    expect(html).toContain(
      'data-testid="troop-outruns">La production ne suivra plus\u00A0: sans récolte, la famine en tuera.</p>',
    );
  });
});
