import { createPlayer, oceanPredators, playerCell } from "@o27/core";
import type { Hunt, PlayerState, Rival } from "@o27/core";
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LOSS_FADE_MS } from "../game/troopMarch";
import { TroopMarches } from "./TroopMarch";

/** Les cellules filles en route, dessinées sur la carte (ADR 0107, choix 10A, 11A, 13A). */
const START = 1_800_000_000_000;
const base = createPlayer(7, START, START + 20 * 86_400_000);
const T0 = base.now;
const home = playerCell(base);
const none = Object.fromEntries(TROOP_IDS.map((id) => [id, 0])) as Record<TroopId, number>;
const [predator] = oceanPredators(base.worldSeed, base.now);

function hunting(now: number, hunt: Partial<Hunt> = {}): PlayerState {
  if (predator === undefined) throw new Error("aucun prédateur");
  const leg: Hunt = {
    prey: predator.id,
    kind: "soft",
    power: 10,
    proteins: 0,
    energy: 0,
    restMs: 0,
    party: { ...none, hunter: 5, armored: 9 },
    startedAt: T0 - 1000,
    arrivesAt: T0 + 1000,
    resolveAt: T0 + 2000,
    returnsAt: T0 + 4000,
    outcome: null,
    cancelled: false,
  };
  return { ...base, now, hunt: { ...leg, ...hunt } };
}

/** La carte cadrée sur le trajet : la cellule et la proie s'y voient toutes deux. */
const camera = {
  x: ((predator?.x ?? home.x) + home.x) / 2,
  y: ((predator?.y ?? home.y) + home.y) / 2,
  span: 2 * Math.hypot((predator?.x ?? home.x) - home.x, (predator?.y ?? home.y) - home.y) + 2,
};

const drawn = (state: PlayerState): string =>
  renderToStaticMarkup(
    createElement(TroopMarches, {
      state,
      camera,
      aspect: 1,
      reachable: new Map<string, Rival>(),
    }),
  );

/** Les feuilles telles qu'elles sont écrites (le client n'a pas les types de Node). */
const disk = (
  globalThis as unknown as {
    process: {
      getBuiltinModule: (name: "node:fs") => {
        readFileSync: (path: URL, encoding: "utf8") => string;
      };
    };
  }
).process.getBuiltinModule("node:fs");
const css = disk.readFileSync(new URL("./TroopMarch.css", import.meta.url), "utf8");
const marks = disk.readFileSync(new URL("./MoveMarks.css", import.meta.url), "utf8");

describe("le groupe en route sur la carte", () => {
  it("à l'aller : ses silhouettes gravées, avec leur rang, qui nagent", () => {
    const html = drawn(hunting(T0));
    expect(html).toContain('data-testid="march-hunt"');
    expect(html).toContain("troop-march is-out");
    expect(html).toContain('data-troop-glyph="armored"');
    expect(html).toContain('data-troop-glyph="hunter"');
    expect(html).toContain("is-swim");
    expect(html).toContain('data-testid="troop-rank"');
    expect(html).toContain('aria-hidden="true"');
  });

  it("au choc, puis au retour avec ses pertes qui s'effacent et le butin", () => {
    expect(drawn(hunting(T0 + 1500))).toContain("troop-march is-fight");
    const outcome = { won: true, struck: false, losses: { ...none, armored: 9 } };
    const html = drawn(hunting(T0 + 2500, { outcome }));
    expect(html).toContain("troop-march is-back");
    expect(html).toContain('data-testid="march-lost"');
    expect(html).toContain('data-testid="march-loot"');
    // Le sucre garde le signe de son compteur, au trait (G-09, ADR 0138).
    expect(html).toContain('data-icon="sugar"');
    // Les silhouettes ont toujours la tête à droite (charte § 7) : rien ne les retourne.
    expect(html).not.toContain("is-west");
  });

  it("l'effacement d'une perte ne se recale pas quand l'écran se redessine", () => {
    const outcome = { won: true, struck: false, losses: { ...none, armored: 9 } };
    const lost = (now: number): string =>
      /<span class="troop-march-lost"[^>]*>/.exec(drawn(hunting(now, { outcome })))?.[0] ?? "";
    expect(lost(T0 + 2100)).not.toBe("");
    // Un passage plus tard, la perte est écrite à l'identique : rien ne change son effacement.
    expect(lost(T0 + 2600)).toBe(lost(T0 + 2100));
    expect(lost(T0 + 2100)).not.toContain("style");
  });

  it("rien sans groupe en route", () => {
    expect(drawn(base)).toBe("");
  });
});

describe("le dessin du groupe (charte)", () => {
  it("le camp au cerne : simple pour le joueur, double pour l'ennemi (choix 13A, G-46)", () => {
    expect(css).toMatch(
      /\.troop-march-face \{[^}]*outline: var\(--line\);[^}]*outline-color: var\(--plate-ally\);/,
    );
    expect(marks).toMatch(
      /\.move-mark\.is-foe \{[^}]*outline: var\(--line\);[^}]*outline-color: var\(--plate-enemy\);/,
    );
  });

  it("aucun lavis flouté ne bouge, seules transform et opacity sont animées (G-54)", () => {
    expect(css).toMatch(/\.troop-march \.glyph-wash \{\s*filter: none;/);
    // Ni ombre floue, ni retournement, ni rond de papier sous les silhouettes (ADR 0107).
    expect(css).not.toMatch(/box-shadow|scaleX|--plate-gamboge|--relief|background/);
    const animated = [...css.matchAll(/@keyframes[^{]+\{([\s\S]*?)\n\}/g)].flatMap((block) =>
      [...(block[1] ?? "").matchAll(/^\s+([a-z-]+):/gm)].map((property) => property[1]),
    );
    expect(new Set(animated)).toEqual(new Set(["transform", "opacity"]));
  });

  it("l'effacement des pertes dure ce que dit son jeton", () => {
    const tokens = disk.readFileSync(new URL("../theme/tokens.css", import.meta.url), "utf8");
    const loss = /--dur-loss: ([\d.]+)s;/.exec(tokens)?.[1];
    expect(Number(loss) * 1000).toBe(LOSS_FADE_MS);
  });

  it("sur l'océan, les silhouettes sont gravées pour la planche noire : trait couleur d'os", () => {
    const glyph = disk.readFileSync(new URL("./Glyph.css", import.meta.url), "utf8");
    expect(glyph).toMatch(/\.troop-march \.glyph \{\s*--glyph-paper: var\(--plate\);/);
    expect(css).toMatch(/\.troop-march \{[^}]*color: var\(--bone\);/);
  });

  it("des durées et des courbes des jetons seulement (G-50)", () => {
    const durations = [...css.matchAll(/animation: [a-z-]+ (\S+) (\S+)/g)];
    expect(durations.map((found) => found[1])).toEqual(["var(--dur-clash)", "var(--dur-loss)"]);
    expect(durations.every((found) => found[2]?.startsWith("var(--ease-"))).toBe(true);
  });
});
